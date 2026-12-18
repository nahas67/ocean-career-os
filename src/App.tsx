import { useEffect, useMemo, useState } from 'react';
import type {
  ApplicationStatus,
  CareerDatabaseSnapshot,
  CvTemplateRegion,
  InboxCategory,
  JobRecord,
  JobStatus,
  MasterProfile,
  PrimaryTab,
  RadarFilters,
} from './types/career';
import { careerRepo } from './lib/repository';
import { buildSampleJobs, buildSampleProfile, buildSampleQaMemory } from './lib/samples';
import { computeBriefingMetrics, matchCompanyApplication } from './lib/metrics';
import { runTailorCv } from './lib/aiClient';
import { makeDedupeKey } from './lib/dedupe';
import { TopBar } from './components/TopBar';
import { MorningBriefingStrip } from './components/MorningBriefingStrip';
import { RadarTab } from './components/RadarTab';
import { CvStudioTab } from './components/CvStudioTab';
import { ApplySprintTab } from './components/ApplySprintTab';
import { JobInboxTab } from './components/JobInboxTab';
import { QuickAddJobModal } from './components/QuickAddJobModal';

export function App() {
  const [db, setDb] = useState<CareerDatabaseSnapshot>(() => careerRepo.getSnapshot());
  const [activeTab, setActiveTab] = useState<PrimaryTab>('radar');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const [tailoringJobId, setTailoringJobId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [radarFilters, setRadarFilters] = useState<RadarFilters>({
    eligibility: 'ALL',
    minFitScore: 70,
    status: 'ACTIVE',
    search: '',
  });

  useEffect(() => {
    return careerRepo.subscribe((next) => setDb(next));
  }, []);

  const metrics = useMemo(
    () => computeBriefingMetrics(db.jobs, db.applications, db.inbox_messages),
    [db.jobs, db.applications, db.inbox_messages],
  );

  const jobIdSet = useMemo(() => new Set(db.jobs.map((j) => j.id)), [db.jobs]);
  const appIdSet = useMemo(() => new Set(db.applications.map((a) => a.id)), [db.applications]);

  function handleLoadSampleJobs() {
    setActionError(null);
    careerRepo.insertJobsIfMissing(buildSampleJobs());
  }

  function handleLoadSampleProfile() {
    const sample = buildSampleProfile();
    careerRepo.saveMasterProfile(sample);
    if (db.qa_memory.length === 0) {
      careerRepo.mergeQaMemoryBatch(
        buildSampleQaMemory().map(({ key, questionPattern, answer }) => ({
          key,
          questionPattern,
          answer,
        })),
      );
    }
  }

  function handleSaveJob(job: Omit<JobRecord, 'id'>) {
    setActionError(null);
    careerRepo.upsertJob(job);
    setActiveTab('radar');
    // If saved job has lower fit score than current slider, lower it so user immediately sees their saved job
    if (job.fitScore < radarFilters.minFitScore) {
      setRadarFilters((prev) => ({ ...prev, minFitScore: Math.max(0, job.fitScore - 5) }));
    }
  }

  async function handleTailorForJob(job: JobRecord, region: CvTemplateRegion = 'US_STARTUP') {
    setActionError(null);

    if (!db.master_profile || !db.master_profile.fullName.trim()) {
      setActionError(
        'Save your Master Profile in CV Studio first (or click "Load Sample Profile") before tailoring a CV.',
      );
      return;
    }

    const dedupeId = makeDedupeKey(job.company, job.title);
    const existing = db.applications.find((a) => a.id === dedupeId);
    if (existing && existing.status === 'APPLIED') {
      setSelectedApplicationId(existing.id);
      setActiveTab('cv-studio');
      return;
    }

    setTailoringJobId(job.id);
    try {
      const result = await runTailorCv({
        profile: db.master_profile,
        qaMemory: db.qa_memory,
        job: {
          company: job.company,
          title: job.title,
          location: job.location,
          jdText: job.jdText,
        },
        cvTemplateRegion: region,
      });

      const saved = careerRepo.saveApplication({
        id: dedupeId,
        jobId: job.id,
        company: job.company,
        title: job.title,
        applyUrl: job.applyUrl || job.url,
        cvTemplateRegion: region,
        tailoredCvJson: result.tailoredCvJson,
        factCheckPassed: result.factCheckPassed,
        factCheckFlags: result.factCheckFlags,
        draftedAnswers: result.draftedAnswers,
        talkingPoints: result.talkingPoints,
        status: result.factCheckPassed ? 'READY' : 'WAITING_HUMAN',
        appliedAt: existing?.appliedAt ?? null,
      });

      setSelectedApplicationId(saved.id);
      setActiveTab('cv-studio');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to tailor CV.');
    } finally {
      setTailoringJobId(null);
    }
  }

  function handleSaveProfile(profile: MasterProfile) {
    careerRepo.saveMasterProfile(profile);
  }

  function handleAddClassifiedEmail(email: {
    sender: string;
    subject: string;
    snippet: string;
    bodyPreview: string;
    category: InboxCategory;
    otpCode: string | null;
    companyGuess: string;
  }) {
    const matchedApp = matchCompanyApplication(
      email.companyGuess,
      email.sender,
      db.applications,
    );
    const gmailMessageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    careerRepo.upsertInboxMessage({
      id: gmailMessageId,
      applicationId: matchedApp?.id ?? null,
      companyGuess: email.companyGuess || matchedApp?.company || '',
      sender: email.sender,
      subject: email.subject,
      snippet: email.snippet,
      bodyPreview: email.bodyPreview,
      category: email.category,
      otpCode: email.otpCode,
      receivedAt: new Date().toISOString(),
      isRead: false,
    });
  }

  function handleUpdateJobStatus(jobId: string, status: JobStatus) {
    careerRepo.updateJobStatus(jobId, status);
  }

  function handleUpdateApplicationStatus(applicationId: string, status: ApplicationStatus) {
    careerRepo.updateApplicationStatus(applicationId, status);
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
      />
      <MorningBriefingStrip metrics={metrics} />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {activeTab === 'radar' && (
          <RadarTab
            jobs={db.jobs}
            applicationIds={appIdSet}
            filters={radarFilters}
            tailoringJobId={tailoringJobId}
            actionError={actionError}
            onChangeFilters={setRadarFilters}
            onLoadSamples={handleLoadSampleJobs}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            onQueueAndTailor={(job) => handleTailorForJob(job, 'US_STARTUP')}
            onOpenApplication={(id) => {
              setSelectedApplicationId(id);
              setActiveTab('cv-studio');
            }}
            onUpdateJobStatus={handleUpdateJobStatus}
          />
        )}

        {activeTab === 'cv-studio' && (
          <CvStudioTab
            profile={db.master_profile}
            qaMemory={db.qa_memory}
            applications={db.applications}
            jobs={db.jobs}
            selectedApplicationId={selectedApplicationId}
            tailoringJobId={tailoringJobId}
            actionError={actionError}
            onSelectApplication={setSelectedApplicationId}
            onSaveProfile={handleSaveProfile}
            onLoadSampleProfile={handleLoadSampleProfile}
            onUpsertQa={(entry) => careerRepo.upsertQaMemory(entry)}
            onMergeQaBatch={(entries) => careerRepo.mergeQaMemoryBatch(entries)}
            onDeleteQa={(id) => careerRepo.deleteQaMemory(id)}
            onChangeRegion={(id, region) =>
              careerRepo.updateApplicationFields(id, { cvTemplateRegion: region })
            }
            onRetailor={(job, region) => handleTailorForJob(job, region)}
            onDeleteApplication={(id) => {
              careerRepo.deleteApplication(id);
              if (selectedApplicationId === id) setSelectedApplicationId(null);
            }}
          />
        )}

        {activeTab === 'apply-sprint' && (
          <ApplySprintTab
            applications={db.applications}
            inbox={db.inbox_messages}
            profile={db.master_profile}
            onUpdateStatus={handleUpdateApplicationStatus}
            onDismissOtp={(id) => careerRepo.markInboxRead(id, true)}
            onOpenInCvStudio={(id) => {
              setSelectedApplicationId(id);
              setActiveTab('cv-studio');
            }}
          />
        )}

        {activeTab === 'inbox' && (
          <JobInboxTab
            inbox={db.inbox_messages}
            applications={db.applications}
            jobs={db.jobs}
            onAddClassifiedEmail={handleAddClassifiedEmail}
            onMarkRead={(id, isRead) => careerRepo.markInboxRead(id, isRead)}
            onUpdateApplicationStatus={handleUpdateApplicationStatus}
          />
        )}
      </main>

      <QuickAddJobModal
        open={quickAddOpen}
        profile={db.master_profile}
        existingJobIds={jobIdSet}
        onClose={() => setQuickAddOpen(false)}
        onSaveJob={handleSaveJob}
      />
    </div>
  );
}

export default App;
