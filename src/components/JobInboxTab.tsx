import { useMemo, useState } from 'react';
import { MailPlus, PhoneCall, RefreshCw, Search, X } from 'lucide-react';
import type {
  ApplicationRecord,
  ApplicationStatus,
  InboxCategory,
  InboxMessage,
  JobRecord,
} from '../types/career';
import { applyRunner } from '../lib/applyRunner';
import { formatInboxCategory, formatRelativeTime } from '../lib/format';
import { CopyButton } from './CopyButton';
import { TestEmailModal } from './TestEmailModal';

interface JobInboxTabProps {
  inbox: InboxMessage[];
  applications: ApplicationRecord[];
  jobs: JobRecord[];
  onAddClassifiedEmail: (email: {
    sender: string;
    subject: string;
    snippet: string;
    bodyPreview: string;
    category: InboxCategory;
    otpCode: string | null;
    companyGuess: string;
  }) => void;
  onMarkRead: (messageId: string, isRead: boolean) => void;
  onUpdateApplicationStatus: (applicationId: string, status: ApplicationStatus) => void;
}

type InboxSegment = 'priority' | 'all' | 'otp' | 'auto_ack' | 'rejections';

export function JobInboxTab({
  inbox,
  applications,
  jobs,
  onAddClassifiedEmail,
  onMarkRead,
  onUpdateApplicationStatus,
}: JobInboxTabProps) {
  const [segment, setSegment] = useState<InboxSegment>('priority');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [callLookup, setCallLookup] = useState('');
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [bridgeNotice, setBridgeNotice] = useState<{ text: string; offline: boolean } | null>(null);

  const counts = useMemo(
    () => ({
      priority: inbox.filter((m) => m.category === 'INTERVIEW' || m.category === 'ASSESSMENT').length,
      all: inbox.filter((m) => m.category !== 'AUTO_ACK' && m.category !== 'OTP').length,
      otp: inbox.filter((m) => m.category === 'OTP').length,
      auto_ack: inbox.filter((m) => m.category === 'AUTO_ACK').length,
      rejections: inbox.filter((m) => m.category === 'REJECTION').length,
    }),
    [inbox],
  );

  const filteredMessages = useMemo(() => {
    const list = inbox.filter((m) => {
      if (segment === 'priority') return m.category === 'INTERVIEW' || m.category === 'ASSESSMENT';
      if (segment === 'otp') return m.category === 'OTP';
      if (segment === 'auto_ack') return m.category === 'AUTO_ACK';
      if (segment === 'rejections') return m.category === 'REJECTION';
      return m.category !== 'AUTO_ACK' && m.category !== 'OTP';
    });
    return list.sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt));
  }, [inbox, segment]);

  const selectedMessage = selectedId
    ? inbox.find((m) => m.id === selectedId) ?? filteredMessages[0] ?? null
    : filteredMessages[0] ?? null;

  // Instant Call Lookup match
  const callPrepMatch = useMemo(() => {
    const q = callLookup.trim().toLowerCase();
    if (!q) return null;
    const app = applications.find(
      (a) => a.company.toLowerCase().includes(q) || a.title.toLowerCase().includes(q),
    );
    const job = jobs.find(
      (j) =>
        (app && j.id === app.jobId) ||
        j.company.toLowerCase().includes(q) ||
        j.title.toLowerCase().includes(q),
    );
    if (!app && !job) return null;
    return { app: app ?? null, job: job ?? null };
  }, [callLookup, applications, jobs]);

  async function handleSyncGmail() {
    setSyncing(true);
    setBridgeNotice(null);
    const res = await applyRunner.syncGmail();
    setSyncing(false);
    setBridgeNotice({ text: res.message, offline: res.offline });
  }

  const knownCompanies = useMemo(
    () => Array.from(new Set([...applications.map((a) => a.company), ...jobs.map((j) => j.company)])),
    [applications, jobs],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">Job Inbox</h1>
          <p className="mt-1 text-sm text-slate-400">
            Gmail-synced replies classified by Gemini, plus instant call prep linked to the exact CV you sent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTestModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0f1623] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <MailPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Test Paste Email</span>
          </button>
          <button
            type="button"
            onClick={handleSyncGmail}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{syncing ? 'Syncing...' : 'Sync Gmail Now'}</span>
          </button>
        </div>
      </div>

      {/* Instant Call Lookup Bar */}
      <section className="rounded-lg border border-slate-800/80 bg-[#0f1623] p-4 space-y-4">
        <div className="flex items-center gap-3">
          <PhoneCall className="h-4 w-4 text-cyan-400 shrink-0" aria-hidden="true" />
          <label htmlFor="instant-call-lookup" className="text-xs font-semibold text-slate-200 whitespace-nowrap">
            Instant Call Lookup
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              id="instant-call-lookup"
              type="text"
              value={callLookup}
              onChange={(e) => setCallLookup(e.target.value)}
              placeholder="Type any company name (e.g. Linear) to pull up the JD, exact sent CV, and 3 talking points..."
              className="w-full rounded-md border border-slate-700/80 bg-[#090d16] py-2 pl-9 pr-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            {callLookup && (
              <button
                type="button"
                onClick={() => setCallLookup('')}
                aria-label="Clear call lookup"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {callLookup.trim() && (
          callPrepMatch ? (
            <div
              data-testid="call-prep-card"
              className="grid grid-cols-1 gap-6 border-t border-slate-800 pt-4 lg:grid-cols-2"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-cyan-400 font-medium">
                  {callPrepMatch.app?.company ?? callPrepMatch.job?.company} — Job Description
                </div>
                <h2 className="text-sm font-semibold text-slate-50">
                  {callPrepMatch.app?.title ?? callPrepMatch.job?.title}
                </h2>
                <div className="max-h-72 overflow-y-auto rounded-md border border-slate-800 bg-[#090d16] p-3">
                  <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                    {callPrepMatch.job?.jdText || 'Original JD text not stored for this role.'}
                  </pre>
                </div>
              </div>

              <div className="space-y-4">
                {callPrepMatch.app ? (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-emerald-400">
                        3 Talking Points Emphasized on Sent CV
                      </div>
                      <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-200">
                        {callPrepMatch.app.talkingPoints.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2 border-t border-slate-800/80 pt-3">
                      <div className="text-xs font-semibold text-slate-200">
                        Exact Tailored CV Sent
                      </div>
                      <div className="max-h-56 overflow-y-auto rounded-md border border-slate-800 bg-[#090d16] p-3 space-y-2 text-xs text-slate-300">
                        <div className="font-semibold text-slate-100">
                          {callPrepMatch.app.tailoredCvJson.headline}
                        </div>
                        <p className="text-slate-400 leading-relaxed">
                          {callPrepMatch.app.tailoredCvJson.summary}
                        </p>
                        {callPrepMatch.app.tailoredCvJson.experience.map((exp, idx) => (
                          <div key={idx} className="pt-1.5 border-t border-slate-800/60">
                            <div className="font-medium text-slate-200">
                              {exp.role} — {exp.company}{' '}
                              <span className="font-mono text-[10px] text-slate-500">
                                ({exp.startDate} – {exp.endDate})
                              </span>
                            </div>
                            <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-400">
                              {exp.bullets.map((b, bi) => (
                                <li key={bi}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="rounded-md border border-slate-800 bg-[#090d16] p-4 text-xs text-slate-400">
                    Matched job found in Radar, but no tailored CV application has been generated yet.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="border-t border-slate-800 pt-3 text-xs text-slate-400">
              No matching company or role found for &ldquo;{callLookup}&rdquo;.
            </div>
          )
        )}
      </section>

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

      {/* Segmented Inbox Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div
          role="tablist"
          aria-label="Inbox segments"
          className="inline-flex flex-wrap items-center gap-1 rounded-md border border-slate-800 bg-[#0f1623] p-1"
        >
          {(
            [
              { id: 'priority', label: `Priority (${counts.priority})` },
              { id: 'all', label: `All Replies (${counts.all})` },
              { id: 'otp', label: `OTP Codes (${counts.otp})` },
              { id: 'auto_ack', label: `Auto-Ack Log (${counts.auto_ack})` },
              { id: 'rejections', label: `Rejections (${counts.rejections})` },
            ] as const
          ).map((tab) => {
            const active = segment === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSegment(tab.id);
                  setSelectedId(null);
                }}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-800 text-cyan-300'
                    : tab.id === 'auto_ack'
                      ? 'text-slate-500 hover:text-slate-300'
                      : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Split List + Reader */}
      {filteredMessages.length === 0 ? (
        <div className="rounded-lg border border-slate-800/80 bg-[#0f1623] px-6 py-12 text-center">
          <p className="text-sm text-slate-300">No messages in this folder.</p>
          <p className="mt-1 text-xs text-slate-500">
            Click <span className="text-slate-200 font-medium">Sync Gmail Now</span> with your local bridge or use <span className="text-slate-200 font-medium">Test Paste Email</span> to test Gemini classification.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 divide-y divide-slate-800/80 border-y border-slate-800/80">
            {filteredMessages.map((msg) => {
              const cat = formatInboxCategory(msg.category);
              const isSelected = selectedMessage?.id === msg.id;
              const isMuted = msg.category === 'AUTO_ACK';
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(msg.id);
                    if (!msg.isRead) onMarkRead(msg.id, true);
                  }}
                  className={`block w-full px-3 py-3.5 text-left transition-colors ${
                    isSelected ? 'bg-[#0f1623]' : 'hover:bg-[#0c1220]'
                  } ${isMuted ? 'opacity-70' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`font-medium ${cat.className}`}>
                      {cat.label}
                      {msg.companyGuess ? ` · ${msg.companyGuess}` : ''}
                    </span>
                    <span className="text-slate-500 shrink-0 tabular-nums">
                      {formatRelativeTime(msg.receivedAt)}
                    </span>
                  </div>
                  <div
                    className={`mt-1 text-xs truncate ${
                      msg.isRead ? 'text-slate-300 font-normal' : 'text-slate-50 font-semibold'
                    }`}
                  >
                    {msg.subject}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 truncate">{msg.snippet}</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 rounded-lg border border-slate-800/80 bg-[#0f1623] p-5">
            {selectedMessage ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                      <span className={`font-medium ${formatInboxCategory(selectedMessage.category).className}`}>
                        {formatInboxCategory(selectedMessage.category).label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedMessage.sender}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(selectedMessage.receivedAt)}</span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-50">
                      {selectedMessage.subject}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedMessage.companyGuess && (
                      <button
                        type="button"
                        onClick={() => setCallLookup(selectedMessage.companyGuess)}
                        className="rounded-md border border-cyan-500/40 bg-cyan-950/30 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-950/50 whitespace-nowrap"
                      >
                        Open Call Prep
                      </button>
                    )}
                    {selectedMessage.applicationId && selectedMessage.category === 'INTERVIEW' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateApplicationStatus(selectedMessage.applicationId!, 'INTERVIEW')
                        }
                        className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                      >
                        Mark Interview
                      </button>
                    )}
                  </div>
                </div>

                {selectedMessage.otpCode && (
                  <div className="flex items-center justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-950/20 px-4 py-2.5">
                    <span className="text-xs text-amber-200">
                      Extracted OTP:{' '}
                      <strong className="font-mono text-sm tracking-widest text-amber-100">
                        {selectedMessage.otpCode}
                      </strong>
                    </span>
                    <CopyButton text={selectedMessage.otpCode} label="Copy Code" />
                  </div>
                )}

                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                  {selectedMessage.bodyPreview || selectedMessage.snippet}
                </pre>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Select a message to read.</p>
            )}
          </div>
        </div>
      )}

      <TestEmailModal
        open={testModalOpen}
        knownCompanies={knownCompanies}
        onClose={() => setTestModalOpen(false)}
        onSaveEmail={onAddClassifiedEmail}
      />
    </div>
  );
}
