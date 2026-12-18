import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import type { EligibilityTag, JobRecord, JobStatus, RadarFilters } from '../types/career';
import { filterJobs } from '../lib/metrics';
import { formatEligibility, formatRelativeTime, formatSource } from '../lib/format';
import { safeExternalUrl } from '../lib/url';
import { applyRunner } from '../lib/applyRunner';

interface RadarTabProps {
  jobs: JobRecord[];
  applicationIds: Set<string>;
  filters: RadarFilters;
  tailoringJobId: string | null;
  actionError: string | null;
  onChangeFilters: (next: RadarFilters) => void;
  onLoadSamples: () => void;
  onOpenQuickAdd: () => void;
  onQueueAndTailor: (job: JobRecord) => void;
  onOpenApplication: (applicationId: string) => void;
  onUpdateJobStatus: (jobId: string, status: JobStatus) => void;
}

const ELIGIBILITY_OPTIONS: Array<{ value: 'ALL' | EligibilityTag; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'GLOBAL_REMOTE', label: 'Global Remote' },
  { value: 'VISA_SPONSOR', label: 'Visa Sponsor' },
  { value: 'LOCAL_ONLY', label: 'Local Only' },
];

export function RadarTab({
  jobs,
  applicationIds,
  filters,
  tailoringJobId,
  actionError,
  onChangeFilters,
  onLoadSamples,
  onOpenQuickAdd,
  onQueueAndTailor,
  onOpenApplication,
  onUpdateJobStatus,
}: RadarTabProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [bridgeNotice, setBridgeNotice] = useState<{ text: string; offline: boolean } | null>(null);

  const visibleJobs = filterJobs(jobs, filters);

  async function handleSyncRadar() {
    setSyncing(true);
    setBridgeNotice(null);
    const result = await applyRunner.syncRadar();
    setSyncing(false);
    setBridgeNotice({ text: result.message, offline: result.offline });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">
            Job Discovery Radar
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Deduplicated openings scored for real remote eligibility and profile fit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSyncRadar}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0f1623] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800/80 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{syncing ? 'Syncing...' : 'Trigger Local Radar Sync'}</span>
          </button>
        </div>
      </div>

      {bridgeNotice && (
        <div
          role="status"
          className={`flex items-center justify-between gap-4 rounded-md border px-4 py-2.5 text-xs ${
            bridgeNotice.offline
              ? 'border-amber-500/30 bg-amber-950/20 text-amber-200'
              : 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
          }`}
        >
          <span>{bridgeNotice.text}</span>
          <button
            type="button"
            onClick={() => setBridgeNotice(null)}
            className="text-slate-400 hover:text-slate-100 whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-md border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200"
        >
          {actionError}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col gap-4 border-y border-slate-800/80 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <div
            role="group"
            aria-label="Filter by eligibility"
            className="inline-flex items-center gap-1 rounded-md bg-[#0f1623] p-1 border border-slate-800/80"
          >
            {ELIGIBILITY_OPTIONS.map((opt) => {
              const active = filters.eligibility === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeFilters({ ...filters, eligibility: opt.value })}
                  className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="min-fit-slider" className="text-xs text-slate-400 whitespace-nowrap">
              Min Fit
            </label>
            <input
              id="min-fit-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={filters.minFitScore}
              onChange={(e) => onChangeFilters({ ...filters, minFitScore: Number(e.target.value) })}
              className="ocean-slider w-28"
            />
            <span className="w-7 font-mono text-xs font-medium tabular-nums text-slate-200">
              {filters.minFitScore}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="status-filter" className="text-xs text-slate-400">
              Status
            </label>
            <select
              id="status-filter"
              value={filters.status}
              onChange={(e) =>
                onChangeFilters({ ...filters, status: e.target.value as RadarFilters['status'] })
              }
              className="rounded-md border border-slate-800 bg-[#0f1623] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="ACTIVE">Active (New & Queued)</option>
              <option value="NEW">New only</option>
              <option value="QUEUED">Queued only</option>
              <option value="SKIPPED">Skipped</option>
              <option value="ALL">All statuses</option>
            </select>
          </div>
        </div>

        <div className="relative w-full lg:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search jobs"
            value={filters.search}
            onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
            placeholder="Filter company or title..."
            className="w-full rounded-md border border-slate-800 bg-[#0f1623] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Empty State: No jobs at all */}
      {jobs.length === 0 ? (
        <div className="flex flex-col items-start justify-between gap-6 rounded-lg border border-slate-800/80 bg-[#0f1623] p-8 sm:flex-row sm:items-center">
          <div className="max-w-lg">
            <h2 className="text-base font-semibold text-slate-100">
              Your radar queue is empty
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Paste a job description to score eligibility with Gemini, connect your local radar sync bridge, or load 3 sample openings to test the pipeline immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onLoadSamples}
              className="rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
            >
              Load 3 Sample Jobs
            </button>
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="rounded-md border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Paste JD
            </button>
          </div>
        </div>
      ) : visibleJobs.length === 0 ? (
        <div className="rounded-lg border border-slate-800/80 bg-[#0f1623] px-6 py-10 text-center">
          <p className="text-sm text-slate-300">
            No jobs match the current filters ({jobs.length} stored).
          </p>
          <button
            type="button"
            onClick={() =>
              onChangeFilters({ eligibility: 'ALL', minFitScore: 0, status: 'ALL', search: '' })
            }
            className="mt-3 text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
            <span className="tabular-nums">
              Showing {visibleJobs.length} of {jobs.length} stored job{jobs.length === 1 ? '' : 's'}
              {visibleJobs.length < jobs.length && filters.minFitScore > 0
                ? ` · filtered by current criteria`
                : ''}
            </span>
            {visibleJobs.length < jobs.length && (
              <button
                type="button"
                onClick={() =>
                  onChangeFilters({ eligibility: 'ALL', minFitScore: 0, status: 'ALL', search: '' })
                }
                className="text-cyan-400 hover:text-cyan-300"
              >
                Show all
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80" data-testid="radar-job-list">
          {visibleJobs.map((job) => {
            const elig = formatEligibility(job.eligibilityTag);
            const hasApp = applicationIds.has(job.id);
            const isTailoring = tailoringJobId === job.id;
            const isExpanded = expandedId === job.id;
            const safeUrl = safeExternalUrl(job.applyUrl || job.url);
            const scoreColor =
              job.fitScore >= 85
                ? 'text-emerald-400'
                : job.fitScore >= 70
                  ? 'text-cyan-300'
                  : 'text-amber-400';

            return (
              <article key={job.id} className="py-5 transition-colors">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span className="font-medium text-slate-200">{job.company}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${elig.className}`}>{elig.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatSource(job.source)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-xs">{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(job.createdAt)}</span>
                      {job.status !== 'NEW' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-300">
                            {job.status === 'QUEUED' ? 'Queued' : 'Skipped'}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="text-base font-semibold text-slate-50 leading-snug">
                      {job.title}
                    </h2>

                    <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
                      {job.fitReason}
                    </p>

                    {(job.matchedSkills.length > 0 || job.missingSkills.length > 0) && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                        {job.matchedSkills.length > 0 && (
                          <span className="text-slate-400">
                            <span className="text-emerald-400 font-medium">Matched:</span>{' '}
                            {job.matchedSkills.join(', ')}
                          </span>
                        )}
                        {job.missingSkills.length > 0 && (
                          <span className="text-slate-400">
                            <span className="text-amber-400 font-medium">Missing:</span>{' '}
                            {job.missingSkills.join(', ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 lg:flex-nowrap lg:pl-6 shrink-0">
                    <div className="mr-2 text-left lg:text-right">
                      <div className={`font-mono text-xl font-semibold tabular-nums leading-none ${scoreColor}`}>
                        {job.fitScore}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">Fit score</div>
                    </div>

                    {hasApp ? (
                      <button
                        type="button"
                        onClick={() => onOpenApplication(job.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-950/30 px-3.5 py-2 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-950/50 whitespace-nowrap shrink-0"
                      >
                        Open Tailored CV
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onQueueAndTailor(job)}
                        disabled={Boolean(tailoringJobId)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        {isTailoring ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isTailoring ? 'Tailoring...' : 'Queue & Tailor CV'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : job.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-800 px-2.5 py-2 text-xs text-slate-300 transition-colors hover:bg-slate-800/80 whitespace-nowrap shrink-0"
                    >
                      <span>{isExpanded ? 'Hide JD' : 'JD'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    {job.status !== 'SKIPPED' ? (
                      <button
                        type="button"
                        onClick={() => onUpdateJobStatus(job.id, 'SKIPPED')}
                        className="rounded-md px-2.5 py-2 text-xs text-slate-500 transition-colors hover:bg-slate-800/60 hover:text-slate-300 whitespace-nowrap shrink-0"
                      >
                        Skip
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUpdateJobStatus(job.id, 'NEW')}
                        className="rounded-md px-2.5 py-2 text-xs text-slate-400 transition-colors hover:bg-slate-800/60 hover:text-slate-200 whitespace-nowrap shrink-0"
                      >
                        Restore
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 rounded-md border border-slate-800/80 bg-[#0c1220] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-mono text-[11px] text-slate-500">
                        Key: {job.id}
                      </span>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                        >
                          <span>Open original listing</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                      {job.jdText}
                    </pre>
                  </div>
                )}
              </article>
            );
          })}
          </div>
        </div>
      )}
    </div>
  );
}
