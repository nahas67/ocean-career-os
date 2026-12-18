import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  Loader2,
  Play,
} from 'lucide-react';
import type {
  ApplicationRecord,
  ApplicationStatus,
  InboxMessage,
  MasterProfile,
} from '../types/career';
import { applyRunner } from '../lib/applyRunner';
import { findActiveOtp } from '../lib/metrics';
import { formatApplicationStatus, formatRelativeTime } from '../lib/format';
import { CopyButton } from './CopyButton';
import { ManualAssistDrawer } from './ManualAssistDrawer';

interface ApplySprintTabProps {
  applications: ApplicationRecord[];
  inbox: InboxMessage[];
  profile: MasterProfile | null;
  onUpdateStatus: (applicationId: string, status: ApplicationStatus) => void;
  onDismissOtp: (messageId: string) => void;
  onOpenInCvStudio: (applicationId: string) => void;
}

const ALL_STATUSES: ApplicationStatus[] = [
  'READY',
  'WAITING_HUMAN',
  'APPLIED',
  'ASSESSMENT',
  'INTERVIEW',
  'REJECTED',
];

export function ApplySprintTab({
  applications,
  inbox,
  profile,
  onUpdateStatus,
  onDismissOtp,
  onOpenInCvStudio,
}: ApplySprintTabProps) {
  const [drawerAppId, setDrawerAppId] = useState<string | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [bridgeNotice, setBridgeNotice] = useState<{ text: string; offline: boolean } | null>(null);
  const [showSubmitted, setShowSubmitted] = useState(false);

  const activeOtp = findActiveOtp(inbox);
  const drawerApp = drawerAppId
    ? applications.find((a) => a.id === drawerAppId) ?? null
    : null;

  const sprintQueue = applications
    .filter((a) => a.status === 'READY' || a.status === 'WAITING_HUMAN')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  const submittedApps = applications
    .filter((a) => a.status !== 'READY' && a.status !== 'WAITING_HUMAN')
    .sort((a, b) => Date.parse(b.appliedAt ?? b.updatedAt) - Date.parse(a.appliedAt ?? a.updatedAt));

  async function handleRunBridge(applicationId: string) {
    setRunningId(applicationId);
    setBridgeNotice(null);
    const result = await applyRunner.run(applicationId);
    setRunningId(null);
    setBridgeNotice({ text: result.message, offline: result.offline });
    if (result.ok) {
      onUpdateStatus(applicationId, 'WAITING_HUMAN');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">Apply Sprint</h1>
          <p className="mt-1 text-sm text-slate-400">
            Supervised queue of tailored applications ready for the local bridge or one-click manual assist.
          </p>
        </div>

        <div
          role="group"
          aria-label="Sprint queue view"
          className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0f1623] p-1 self-start sm:self-auto"
        >
          <button
            type="button"
            aria-pressed={!showSubmitted}
            onClick={() => setShowSubmitted(false)}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              !showSubmitted ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sprint Queue ({sprintQueue.length})
          </button>
          <button
            type="button"
            aria-pressed={showSubmitted}
            onClick={() => setShowSubmitted(true)}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              showSubmitted ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Submitted ({submittedApps.length})
          </button>
        </div>
      </div>

      {/* Active OTP Banner */}
      {activeOtp && activeOtp.otpCode && (
        <div
          role="status"
          data-testid="active-otp-banner"
          className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-amber-500/40 bg-amber-950/25 px-5 py-3.5"
        >
          <div className="flex items-center gap-3">
            <KeyRound className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
            <div className="text-xs text-amber-100">
              <span className="font-semibold">Active verification code</span>
              {activeOtp.companyGuess && (
                <span className="text-amber-200/80"> · {activeOtp.companyGuess}</span>
              )}
              <span className="text-amber-200/60"> · {formatRelativeTime(activeOtp.receivedAt)}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-lg font-semibold tracking-widest text-amber-200 tabular-nums">
              {activeOtp.otpCode}
            </span>
            <CopyButton text={activeOtp.otpCode} label="Copy Code" ariaLabel="Copy verification code" />
            <button
              type="button"
              onClick={() => onDismissOtp(activeOtp.id)}
              className="text-xs text-amber-200/70 hover:text-amber-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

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
            className="text-slate-400 hover:text-slate-100 whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {(!showSubmitted ? sprintQueue : submittedApps).length === 0 ? (
        <div className="rounded-lg border border-slate-800/80 bg-[#0f1623] px-6 py-12 text-center">
          <p className="text-sm text-slate-300">
            {showSubmitted
              ? 'No submitted applications recorded yet.'
              : 'No applications are waiting in your sprint queue.'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {showSubmitted
              ? 'Mark any role as Applied from the Manual Assist drawer or status dropdown.'
              : 'Queue and tailor a CV from Radar to populate this sprint list.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
          {(!showSubmitted ? sprintQueue : submittedApps).map((app) => {
            const statusInfo = formatApplicationStatus(app.status);
            const isRunning = runningId === app.id;

            return (
              <div
                key={app.id}
                className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                    <span className="font-medium text-slate-200">{app.company}</span>
                    <span aria-hidden="true">·</span>
                    <span className={statusInfo.className}>{statusInfo.label}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {app.cvTemplateRegion === 'US_STARTUP'
                        ? 'US Startup 1-Page'
                        : 'International Standard'}
                    </span>
                    <span aria-hidden="true">·</span>
                    {app.factCheckPassed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-400">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {app.factCheckFlags.length} flags
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      {app.appliedAt
                        ? `Applied ${formatRelativeTime(app.appliedAt)}`
                        : `Updated ${formatRelativeTime(app.updatedAt)}`}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold text-slate-50 truncate">{app.title}</h2>
                  <p className="text-xs text-slate-400 line-clamp-1 max-w-2xl">
                    {app.talkingPoints[0] || app.tailoredCvJson.headline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    aria-label={`Status for ${app.company} ${app.title}`}
                    value={app.status}
                    onChange={(e) => onUpdateStatus(app.id, e.target.value as ApplicationStatus)}
                    className="rounded-md border border-slate-800 bg-[#0f1623] px-2.5 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {formatApplicationStatus(st).label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => onOpenInCvStudio(app.id)}
                    className="rounded-md border border-slate-800 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800/80 whitespace-nowrap"
                  >
                    View CV
                  </button>

                  {!showSubmitted && (
                    <button
                      type="button"
                      onClick={() => handleRunBridge(app.id)}
                      disabled={Boolean(runningId)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-950/30 px-3.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-950/50 disabled:opacity-60 whitespace-nowrap"
                    >
                      {isRunning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isRunning ? 'Running...' : 'Run Local Bridge'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDrawerAppId(app.id)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                  >
                    <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Manual Assist</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ManualAssistDrawer
        application={drawerApp}
        profile={profile}
        onClose={() => setDrawerAppId(null)}
        onMarkApplied={(id) => onUpdateStatus(id, 'APPLIED')}
      />
    </div>
  );
}
