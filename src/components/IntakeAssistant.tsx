import { useState, type FormEvent } from 'react';
import { Loader2, Send } from 'lucide-react';
import type { MasterProfile } from '../types/career';
import { runProfileIntake } from '../lib/aiClient';

interface IntakeAssistantProps {
  currentProfile: MasterProfile;
  onApplyExtracted: (
    profile: MasterProfile,
    qaEntries: Array<{ key: string; questionPattern: string; answer: string }>,
  ) => void;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export function IntakeAssistant({ currentProfile, onApplyExtracted }: IntakeAssistantProps) {
  const [mode, setMode] = useState<'paste' | 'chat'>('paste');
  const [rawText, setRawText] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Tell me about your roles, verified metrics, notice period, or work authorization and I will structure them into your Master Profile and QA memory.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<string | null>(null);

  async function handleExtractPaste() {
    setError(null);
    setLastSummary(null);
    if (!rawText.trim()) {
      setError('Paste your resume or CV text first.');
      return;
    }
    setLoading(true);
    try {
      const res = await runProfileIntake({
        mode: 'paste',
        rawText: rawText.trim(),
        currentProfile,
      });
      onApplyExtracted(res.profile, res.qaEntries);
      setLastSummary(
        `${res.assistantReply} Review every extracted field in the Master Profile tab and save.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSendChat(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!chatInput.trim() || loading) return;

    const nextMessages: ChatTurn[] = [...messages, { role: 'user', text: chatInput.trim() }];
    setMessages(nextMessages);
    setChatInput('');
    setLoading(true);

    try {
      const res = await runProfileIntake({
        mode: 'chat',
        messages: nextMessages,
        currentProfile,
      });
      onApplyExtracted(res.profile, res.qaEntries);
      setMessages([...nextMessages, { role: 'assistant', text: res.assistantReply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Intake chat failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#090d16] p-1">
        <button
          type="button"
          onClick={() => setMode('paste')}
          className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === 'paste' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Paste Resume Text
        </button>
        <button
          type="button"
          onClick={() => setMode('chat')}
          className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === 'chat' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Intake Chat
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      {lastSummary && (
        <div
          role="status"
          className="rounded-md border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-200"
        >
          {lastSummary}
        </div>
      )}

      {mode === 'paste' ? (
        <div className="space-y-3">
          <label htmlFor="raw-resume-input" className="block text-xs text-slate-400">
            Paste plain-text resume, LinkedIn export, or career notes. Gemini 2.5 Flash extracts verified facts into your editable Master Profile and QA Memory.
          </label>
          <textarea
            id="raw-resume-input"
            rows={14}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste your raw CV text here..."
            className="w-full rounded-md border border-slate-800 bg-[#090d16] p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleExtractPaste}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>{loading ? 'Extracting with Gemini...' : 'Extract into Master Profile'}</span>
          </button>
        </div>
      ) : (
        <div className="flex h-[460px] flex-col rounded-md border border-slate-800 bg-[#090d16]">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((turn, idx) => (
              <div
                key={idx}
                className={`text-xs leading-relaxed ${
                  turn.role === 'user'
                    ? 'ml-8 rounded-md bg-slate-800/80 px-3 py-2 text-slate-100'
                    : 'mr-8 text-slate-300'
                }`}
              >
                <span className="block text-[10px] text-slate-500 mb-0.5">
                  {turn.role === 'user' ? 'You' : 'Intake Assistant'}
                </span>
                {turn.text}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Updating profile draft...</span>
              </div>
            )}
          </div>
          <form onSubmit={handleSendChat} className="flex items-center gap-2 border-t border-slate-800 p-2.5">
            <input
              type="text"
              aria-label="Message intake assistant"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="e.g. My notice period is 4 weeks and I need visa sponsorship in EU..."
              className="flex-1 bg-transparent px-2 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !chatInput.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center rounded-md bg-emerald-500 p-2 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
