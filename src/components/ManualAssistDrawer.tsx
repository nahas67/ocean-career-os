import { CheckCircle2, ExternalLink, X } from 'lucide-react';
import type { ApplicationRecord, MasterProfile } from '../types/career';
import { safeExternalUrl } from '../lib/url';
import { CopyButton } from './CopyButton';

interface ManualAssistDrawerProps {
  application: ApplicationRecord | null;
  profile: MasterProfile | null;
  onClose: () => void;
  onMarkApplied: (applicationId: string) => void;
}

export function ManualAssistDrawer({
  application,
  profile,
  onClose,
  onMarkApplied,
}: ManualAssistDrawerProps) {
  if (!application) return null;

  const cv = application.tailoredCvJson;
  const applyHref = safeExternalUrl(application.applyUrl);
  const quickFields = [
    { label: 'Full Name', value: cv.fullName || profile?.fullName || '' },
    { label: 'Email', value: cv.email || profile?.email || '' },
    { label: 'Phone', value: cv.phone || profile?.phone || '' },
    { label: 'Location', value: cv.location || profile?.location || '' },
    { label: 'LinkedIn', value: cv.links.linkedin || profile?.links.linkedin || '' },
    { label: 'GitHub', value: cv.links.github || profile?.links.github || '' },
    { label: 'Portfolio', value: cv.links.portfolio || profile?.links.portfolio || '' },
  ].filter((f) => f.value.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-assist-title"
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-800 bg-[#0f1623] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <div className="text-xs text-cyan-400 font-medium">{application.company}</div>
            <h2 id="manual-assist-title" className="text-base font-semibold text-slate-50 truncate">
              Manual Assist — {application.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manual assist drawer"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Quick Contact Fields */}
          {quickFields.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-200">Quick-Copy Fields</h3>
              <div className="divide-y divide-slate-800/70">
                {quickFields.map((field) => (
                  <div key={field.label} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">{field.label}</div>
                      <div className="text-xs text-slate-200 truncate">{field.value}</div>
                    </div>
                    <CopyButton text={field.value} label="Copy" ariaLabel={`Copy ${field.label}`} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tailored Summary */}
          <section className="space-y-2 border-t border-slate-800/80 pt-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-200">Tailored Summary</h3>
              <CopyButton text={cv.summary} label="Copy Summary" ariaLabel="Copy tailored summary" />
            </div>
            <p className="rounded-md border border-slate-800 bg-[#090d16] p-3 text-xs leading-relaxed text-slate-300">
              {cv.summary || 'No summary set.'}
            </p>
          </section>

          {/* Drafted Answers */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <h3 className="text-xs font-semibold text-slate-200">
              Drafted Answers ({application.draftedAnswers.length})
            </h3>
            {application.draftedAnswers.length === 0 ? (
              <p className="text-xs text-slate-500">No drafted answers stored for this application.</p>
            ) : (
              <div className="space-y-3">
                {application.draftedAnswers.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-md border border-slate-800 bg-[#090d16] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs font-medium text-slate-200">{item.question}</div>
                      <CopyButton
                        text={item.answer}
                        label="Copy"
                        ariaLabel={`Copy answer to ${item.question}`}
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-slate-400">{item.answer}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Talking Points */}
          {application.talkingPoints.length > 0 && (
            <section className="space-y-2 border-t border-slate-800/80 pt-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-200">Talking Points</h3>
                <CopyButton
                  text={application.talkingPoints.map((p) => `- ${p}`).join('\n')}
                  label="Copy All"
                  ariaLabel="Copy all talking points"
                />
              </div>
              <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {application.talkingPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0c1220] px-6 py-4">
          {applyHref ? (
            <a
              href={applyHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <span>Open Apply URL</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-xs text-slate-500">No apply URL recorded</span>
          )}

          <button
            type="button"
            onClick={() => {
              onMarkApplied(application.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark as Applied</span>
          </button>
        </div>
      </div>
    </div>
  );
}
