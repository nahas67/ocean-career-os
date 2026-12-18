import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Printer,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  ApplicationRecord,
  CvTemplateRegion,
  JobRecord,
  MasterProfile,
  QaMemory,
} from '../types/career';
import { EMPTY_MASTER_PROFILE } from '../types/career';
import { formatApplicationStatus, formatRelativeTime, profileToTailoredCv } from '../lib/format';
import { CvPreview } from './CvPreview';
import { ProfileEditor } from './ProfileEditor';
import { IntakeAssistant } from './IntakeAssistant';
import { CopyButton } from './CopyButton';

interface CvStudioTabProps {
  profile: MasterProfile | null;
  qaMemory: QaMemory[];
  applications: ApplicationRecord[];
  jobs: JobRecord[];
  selectedApplicationId: string | null;
  tailoringJobId: string | null;
  actionError?: string | null;
  onSelectApplication: (id: string | null) => void;
  onSaveProfile: (profile: MasterProfile) => void;
  onLoadSampleProfile: () => void;
  onUpsertQa: (entry: { key: string; questionPattern: string; answer: string }) => void;
  onMergeQaBatch: (entries: Array<{ key: string; questionPattern: string; answer: string }>) => void;
  onDeleteQa: (id: string) => void;
  onChangeRegion: (applicationId: string, region: CvTemplateRegion) => void;
  onRetailor: (job: JobRecord, region: CvTemplateRegion) => void;
  onDeleteApplication: (applicationId: string) => void;
}

type LeftPaneMode = 'profile' | 'intake' | 'queue';

export function CvStudioTab({
  profile,
  qaMemory,
  applications,
  jobs,
  selectedApplicationId,
  tailoringJobId,
  actionError,
  onSelectApplication,
  onSaveProfile,
  onLoadSampleProfile,
  onUpsertQa,
  onMergeQaBatch,
  onDeleteQa,
  onChangeRegion,
  onRetailor,
  onDeleteApplication,
}: CvStudioTabProps) {
  const [leftMode, setLeftMode] = useState<LeftPaneMode>(
    selectedApplicationId ? 'queue' : 'profile',
  );
  const [draft, setDraft] = useState<MasterProfile>(profile ?? EMPTY_MASTER_PROFILE);
  const [savedNotice, setSavedNotice] = useState(false);
  const [previewRegion, setPreviewRegion] = useState<CvTemplateRegion>('US_STARTUP');
  const [showFlags, setShowFlags] = useState(true);

  useEffect(() => {
    setDraft(profile ?? EMPTY_MASTER_PROFILE);
  }, [profile]);

  useEffect(() => {
    if (selectedApplicationId) {
      setLeftMode('queue');
      const app = applications.find((a) => a.id === selectedApplicationId);
      if (app) setPreviewRegion(app.cvTemplateRegion);
    }
  }, [selectedApplicationId, applications]);

  const selectedApp = selectedApplicationId
    ? applications.find((a) => a.id === selectedApplicationId) ?? null
    : null;
  const linkedJob = selectedApp ? jobs.find((j) => j.id === selectedApp.jobId) ?? null : null;

  const activeRegion = selectedApp ? selectedApp.cvTemplateRegion : previewRegion;
  const activeCv = selectedApp ? selectedApp.tailoredCvJson : profileToTailoredCv(draft);

  function handleSave() {
    onSaveProfile({
      ...draft,
      experience: draft.experience.map((e) => ({
        ...e,
        bullets: e.bullets.map((b) => b.trim()).filter(Boolean),
      })),
      projects: draft.projects.map((p) => ({
        ...p,
        bullets: p.bullets.map((b) => b.trim()).filter(Boolean),
      })),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  }

  function handleRegionSwitch(next: CvTemplateRegion) {
    setPreviewRegion(next);
    if (selectedApp) {
      onChangeRegion(selectedApp.id, next);
    }
  }

  const sortedApps = [...applications].sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">CV Studio</h1>
        <p className="mt-1 text-sm text-slate-400">
          Maintain your verified Master Profile, run Gemini intake, and inspect fact-checked tailored CVs before exporting A4 PDFs.
        </p>
        {actionError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200"
          >
            {actionError}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
        {/* Left Column */}
        <div className="print:hidden xl:col-span-5 rounded-lg border border-slate-800/80 bg-[#0f1623] p-5 space-y-5">
          <div
            role="tablist"
            aria-label="CV Studio editor views"
            className="grid grid-cols-3 gap-1 rounded-md border border-slate-800 bg-[#090d16] p-1"
          >
            {(
              [
                { id: 'profile', label: 'Master Profile' },
                { id: 'intake', label: 'AI Intake' },
                { id: 'queue', label: `Queued (${applications.length})` },
              ] as const
            ).map((tab) => {
              const active = leftMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setLeftMode(tab.id);
                    if (tab.id === 'profile') onSelectApplication(null);
                  }}
                  className={`rounded px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    active ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {leftMode === 'profile' && (
            <ProfileEditor
              draft={draft}
              qaMemory={qaMemory}
              savedNotice={savedNotice}
              onChangeDraft={setDraft}
              onSaveProfile={handleSave}
              onLoadSampleProfile={onLoadSampleProfile}
              onUpsertQa={onUpsertQa}
              onDeleteQa={onDeleteQa}
            />
          )}

          {leftMode === 'intake' && (
            <IntakeAssistant
              currentProfile={draft}
              onApplyExtracted={(extracted, qaEntries) => {
                setDraft(extracted);
                onMergeQaBatch(qaEntries);
                onSelectApplication(null);
              }}
            />
          )}

          {leftMode === 'queue' && (
            <div className="space-y-3">
              {sortedApps.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No tailored applications yet. Click <span className="text-slate-200 font-medium">Queue &amp; Tailor CV</span> on any role in Radar.
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {sortedApps.map((app) => {
                    const isSelected = app.id === selectedApplicationId;
                    const statusInfo = formatApplicationStatus(app.status);
                    return (
                      <div
                        key={app.id}
                        className={`py-3 transition-colors ${isSelected ? 'bg-slate-800/40 -mx-3 px-3 rounded-md' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => onSelectApplication(app.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-400">
                              <span className="font-medium text-slate-200">{app.company}</span>
                              <span aria-hidden="true">·</span>
                              <span className={statusInfo.className}>{statusInfo.label}</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatRelativeTime(app.updatedAt)}</span>
                            </div>
                            <div className="mt-0.5 text-sm font-medium text-slate-100 truncate">
                              {app.title}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-[11px]">
                              {app.factCheckPassed ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400">
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  Fact-Check Verified
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-400">
                                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                  {app.factCheckFlags.length} fact-check flag
                                  {app.factCheckFlags.length === 1 ? '' : 's'}
                                </span>
                              )}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteApplication(app.id)}
                            aria-label={`Delete application for ${app.company}`}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Live ATS-Safe CV Preview */}
        <div className="xl:col-span-7 space-y-4">
          <div className="print:hidden flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-[#0f1623] px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="CV template region"
                className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#090d16] p-1"
              >
                <button
                  type="button"
                  aria-pressed={activeRegion === 'US_STARTUP'}
                  onClick={() => handleRegionSwitch('US_STARTUP')}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeRegion === 'US_STARTUP'
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  US Startup 1-Page
                </button>
                <button
                  type="button"
                  aria-pressed={activeRegion === 'INTL_STD'}
                  onClick={() => handleRegionSwitch('INTL_STD')}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeRegion === 'INTL_STD'
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  International Standard
                </button>
              </div>

              {selectedApp && (
                selectedApp.factCheckPassed ? (
                  <span
                    data-testid="fact-check-badge"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Fact-Check Verified</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid="fact-check-badge"
                    onClick={() => setShowFlags((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:text-rose-300 whitespace-nowrap"
                  >
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {selectedApp.factCheckFlags.length} Fact-Check Warning
                      {selectedApp.factCheckFlags.length === 1 ? '' : 's'}
                    </span>
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              {selectedApp && linkedJob && (
                <button
                  type="button"
                  disabled={Boolean(tailoringJobId)}
                  onClick={() => onRetailor(linkedJob, activeRegion)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  {tailoringJobId === linkedJob.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Re-tailor</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download / Print Clean PDF</span>
              </button>
            </div>
          </div>

          {selectedApp && !selectedApp.factCheckPassed && showFlags && (
            <div
              role="alert"
              className="print:hidden rounded-md border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200 space-y-1.5"
            >
              <div className="font-semibold text-rose-300">
                Fact-Check Diff Gate detected unverified entries
              </div>
              <ul className="list-disc pl-4 space-y-0.5">
                {selectedApp.factCheckFlags.map((flag, i) => (
                  <li key={i}>{flag}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="overflow-x-auto pb-2">
            <CvPreview cv={activeCv} region={activeRegion} />
          </div>

          {selectedApp && (
            <div className="print:hidden grid grid-cols-1 gap-6 rounded-lg border border-slate-800/80 bg-[#0f1623] p-5 lg:grid-cols-2">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-200">
                  3 Call-Prep Talking Points
                </h3>
                <ul className="list-disc space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
                  {selectedApp.talkingPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-200">
                  Drafted Application Answers
                </h3>
                {selectedApp.draftedAnswers.length === 0 ? (
                  <p className="text-xs text-slate-500">No drafted answers generated.</p>
                ) : (
                  <div className="divide-y divide-slate-800/70">
                    {selectedApp.draftedAnswers.map((item, i) => (
                      <div key={i} className="py-2.5 first:pt-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-medium text-slate-200">
                            {item.question}
                          </span>
                          <CopyButton
                            text={item.answer}
                            label="Copy"
                            ariaLabel={`Copy answer for ${item.question}`}
                          />
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">{item.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
