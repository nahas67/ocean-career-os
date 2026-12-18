import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import type { InboxCategory } from '../types/career';
import { runClassifyEmail } from '../lib/aiClient';

interface TestEmailModalProps {
  open: boolean;
  knownCompanies: string[];
  onClose: () => void;
  onSaveEmail: (email: {
    sender: string;
    subject: string;
    snippet: string;
    bodyPreview: string;
    category: InboxCategory;
    otpCode: string | null;
    companyGuess: string;
  }) => void;
}

export function TestEmailModal({
  open,
  knownCompanies,
  onClose,
  onSaveEmail,
}: TestEmailModalProps) {
  const [sender, setSender] = useState('');
  const [subject, setSubject] = useState('');
  const [snippet, setSnippet] = useState('');
  const [bodyPreview, setBodyPreview] = useState('');
  const [classifyWithAi, setClassifyWithAi] = useState(true);
  const [manualCategory, setManualCategory] = useState<InboxCategory>('INTERVIEW');
  const [manualOtp, setManualOtp] = useState('');
  const [manualCompany, setManualCompany] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!sender.trim() || !subject.trim()) {
      setError('Sender email and subject are required.');
      return;
    }

    setSubmitting(true);
    try {
      let category: InboxCategory = manualCategory;
      let otpCode: string | null = manualOtp.trim() || null;
      let companyGuess = manualCompany.trim();

      if (classifyWithAi) {
        const res = await runClassifyEmail({
          sender: sender.trim(),
          subject: subject.trim(),
          snippet: snippet.trim(),
          bodyPreview: bodyPreview.trim(),
          knownCompanies,
        });
        category = res.category;
        otpCode = res.otpCode;
        companyGuess = res.companyGuess;
      }

      onSaveEmail({
        sender: sender.trim(),
        subject: subject.trim(),
        snippet: snippet.trim() || bodyPreview.trim().slice(0, 140),
        bodyPreview: bodyPreview.trim() || snippet.trim(),
        category,
        otpCode,
        companyGuess,
      });

      setSender('');
      setSubject('');
      setSnippet('');
      setBodyPreview('');
      setManualOtp('');
      setManualCompany('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email classification failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-email-title"
    >
      <div className="w-full max-w-xl rounded-lg border border-slate-800 bg-[#0f1623] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 id="test-email-title" className="text-base font-semibold text-slate-50">
            Test Paste Email
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close test email modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="te-sender" className="block text-xs font-medium text-slate-300 mb-1">
              Sender
            </label>
            <input
              id="te-sender"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="e.g. talent@linear.app"
              className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="te-subject" className="block text-xs font-medium text-slate-300 mb-1">
              Subject
            </label>
            <input
              id="te-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Next steps: Intro call for Senior Full-Stack Engineer"
              className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="te-snippet" className="block text-xs font-medium text-slate-300 mb-1">
              Snippet
            </label>
            <input
              id="te-snippet"
              value={snippet}
              onChange={(e) => setSnippet(e.target.value)}
              placeholder="Short preview line..."
              className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="te-body" className="block text-xs font-medium text-slate-300 mb-1">
              Body Preview (optional)
            </label>
            <textarea
              id="te-body"
              rows={5}
              value={bodyPreview}
              onChange={(e) => setBodyPreview(e.target.value)}
              placeholder="Paste email body or OTP code text..."
              className="w-full rounded-md border border-slate-700/80 bg-[#090d16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-3">
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={classifyWithAi}
                onChange={(e) => setClassifyWithAi(e.target.checked)}
                className="h-4 w-4 rounded accent-cyan-400"
              />
              <span>Classify category, extract OTP, and match company with Gemini 2.5 Flash</span>
            </label>

            {!classifyWithAi && (
              <div className="grid grid-cols-3 gap-2.5 pl-6">
                <select
                  aria-label="Manual category"
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value as InboxCategory)}
                  className="rounded-md border border-slate-700 bg-[#090d16] px-2 py-1.5 text-xs text-slate-100"
                >
                  <option value="INTERVIEW">Interview</option>
                  <option value="ASSESSMENT">Assessment</option>
                  <option value="OTP">OTP Code</option>
                  <option value="AUTO_ACK">Auto-Ack</option>
                  <option value="REJECTION">Rejection</option>
                  <option value="OTHER">Other</option>
                </select>
                <input
                  aria-label="Manual company guess"
                  placeholder="Company"
                  value={manualCompany}
                  onChange={(e) => setManualCompany(e.target.value)}
                  className="rounded-md border border-slate-700 bg-[#090d16] px-2.5 py-1.5 text-xs text-slate-100"
                />
                <input
                  aria-label="Manual OTP code"
                  placeholder="OTP (optional)"
                  value={manualOtp}
                  onChange={(e) => setManualOtp(e.target.value)}
                  className="rounded-md border border-slate-700 bg-[#090d16] px-2.5 py-1.5 text-xs font-mono text-slate-100"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-2 text-xs text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Classifying...' : classifyWithAi ? 'Classify & Save' : 'Save Email'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
