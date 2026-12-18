import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import type { EligibilityTag, JobRecord, JobSource, MasterProfile } from '../types/career';
import { runScoreJob } from '../lib/aiClient';
import { makeDedupeKey } from '../lib/dedupe';

interface QuickAddJobModalProps {
  open: boolean;
  profile: MasterProfile | null;
  existingJobIds: Set<string>;
  onClose: () => void;
  onSaveJob: (job: Omit<JobRecord, 'id'>) => void;
}

const SOURCES: JobSource[] = ['manual', 'greenhouse', 'lever', 'ashby', 'remotive', 'arbeitnow', 'monid'];

export function QuickAddJobModal({
  open,
  profile,
  existingJobIds,
  onClose,
  onSaveJob,
}: QuickAddJobModalProps) {
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [source, setSource] = useState<JobSource>('manual');
  const [applyUrl, setApplyUrl] = useState('');
  const [jdText, setJdText] = useState('');
  const [scoreWithAi, setScoreWithAi] = useState(true);
  const [manualEligibility, setManualEligibility] = useState<EligibilityTag>('UNKNOWN');
  const [manualFitScore, setManualFitScore] = useState(75);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function resetForm() {
    setCompany('');
    setTitle('');
    setLocation('');
    setSource('manual');
    setApplyUrl('');
    setJdText('');
    setScoreWithAi(true);
    setManualEligibility('UNKNOWN');
    setManualFitScore(75);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!company.trim() || !title.trim() || !jdText.trim()) {
      setError('Company, role title, and job description are required.');
      return;
    }

    let key: string;
    try {
      key = makeDedupeKey(company, title);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid company or title.');
      return;
    }

    if (existingJobIds.has(key)) {
      setError(`A job with dedupe key "${key}" is already tracked in Radar.`);
      return;
    }

    setSubmitting(true);
    try {
      let eligibilityTag: EligibilityTag = manualEligibility;
      let fitScore = manualFitScore;
      let fitReason = 'Added manually without AI scoring.';
      let matchedSkills: string[] = [];
      let missingSkills: string[] = [];

      if (scoreWithAi) {
        const scored = await runScoreJob({
          profile,
          company: company.trim(),
          title: title.trim(),
          location: location.trim(),
          jdText: jdText.trim(),
        });
        eligibilityTag = scored.eligibilityTag;
        fitScore = scored.fitScore;
        fitReason = scored.fitReason;
        matchedSkills = scored.matchedSkills;
        missingSkills = scored.missingSkills;
      }

      onSaveJob({
        source,
        company: company.trim(),
        title: title.trim(),
        location: location.trim() || 'Unspecified',
        url: applyUrl.trim(),
        applyUrl: applyUrl.trim(),
        jdText: jdText.trim(),
        eligibilityTag,
        fitScore,
        fitReason,
        matchedSkills,
        missingSkills,
        status: 'NEW',
        createdAt: new Date().toISOString(),
      });
      resetForm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to score job description.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-job-title"
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-800 bg-[#0f1623] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 id="quick-add-job-title" className="text-base font-semibold text-slate-50">
            Quick Add / Paste Job Description
          </h2>
          <button
            type="button"
            onClick={() => {
              setError(null);
              onClose();
            }}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[82vh] overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="qa-company" className="block text-xs font-medium text-slate-300 mb-1.5">
                Company
              </label>
              <input
                id="qa-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Linear"
                className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="qa-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                Role Title
              </label>
              <input
                id="qa-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Full-Stack Engineer"
                className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="qa-location" className="block text-xs font-medium text-slate-300 mb-1.5">
                Location
              </label>
              <input
                id="qa-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Global Remote or Remote (US)"
                className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="qa-source" className="block text-xs font-medium text-slate-300 mb-1.5">
                Source
              </label>
              <select
                id="qa-source"
                value={source}
                onChange={(e) => setSource(e.target.value as JobSource)}
                className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="qa-url" className="block text-xs font-medium text-slate-300 mb-1.5">
              Apply URL (optional)
            </label>
            <input
              id="qa-url"
              type="url"
              value={applyUrl}
              onChange={(e) => setApplyUrl(e.target.value)}
              placeholder="https://boards.greenhouse.io/..."
              className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="qa-jd" className="block text-xs font-medium text-slate-300 mb-1.5">
              Job Description
            </label>
            <textarea
              id="qa-jd"
              rows={7}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste the full job description including location and work authorization lines..."
              className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="border-t border-slate-800/80 pt-4 space-y-3">
            <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={scoreWithAi}
                onChange={(e) => setScoreWithAi(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-[#090d16] accent-cyan-400"
              />
              <span>
                Score eligibility and fit with Gemini 2.5 Flash on save (detects hidden US/local residency traps)
              </span>
            </label>

            {!scoreWithAi && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pl-6">
                <div>
                  <label htmlFor="qa-elig" className="block text-xs text-slate-400 mb-1">
                    Eligibility Tag
                  </label>
                  <select
                    id="qa-elig"
                    value={manualEligibility}
                    onChange={(e) => setManualEligibility(e.target.value as EligibilityTag)}
                    className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    <option value="GLOBAL_REMOTE">Global Remote</option>
                    <option value="VISA_SPONSOR">Visa Sponsor</option>
                    <option value="LOCAL_ONLY">Local Only</option>
                    <option value="UNKNOWN">Unknown</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="qa-score" className="block text-xs text-slate-400 mb-1">
                    Initial Fit Score: <span className="font-mono tabular-nums text-slate-200">{manualFitScore}</span>
                  </label>
                  <input
                    id="qa-score"
                    type="range"
                    min={0}
                    max={100}
                    value={manualFitScore}
                    onChange={(e) => setManualFitScore(Number(e.target.value))}
                    className="ocean-slider w-full mt-2"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Scoring JD...' : scoreWithAi ? 'Score & Save Job' : 'Save Job'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
