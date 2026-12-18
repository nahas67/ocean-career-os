import type {
  CvTemplateRegion,
  DraftedAnswer,
  EligibilityTag,
  InboxCategory,
  MasterProfile,
  QaMemory,
  TailoredCv,
} from '../types/career';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error
        : `Request failed with HTTP ${res.status}.`;
    throw new Error(message);
  }
  return payload as T;
}

export interface IntakeResponse {
  profile: MasterProfile;
  qaEntries: Array<{ key: string; questionPattern: string; answer: string }>;
  assistantReply: string;
}

export async function runProfileIntake(params: {
  mode: 'paste' | 'chat';
  rawText?: string;
  messages?: Array<{ role: 'user' | 'assistant'; text: string }>;
  currentProfile?: MasterProfile | null;
}): Promise<IntakeResponse> {
  return postJson<IntakeResponse>('/api/ai/intake', params);
}

export interface ScoreJobResponse {
  eligibilityTag: EligibilityTag;
  fitScore: number;
  fitReason: string;
  matchedSkills: string[];
  missingSkills: string[];
}

export async function runScoreJob(params: {
  profile: MasterProfile | null;
  company: string;
  title: string;
  location: string;
  jdText: string;
}): Promise<ScoreJobResponse> {
  return postJson<ScoreJobResponse>('/api/ai/score-job', params);
}

export interface TailorCvResponse {
  tailoredCvJson: TailoredCv;
  talkingPoints: string[];
  draftedAnswers: DraftedAnswer[];
  factCheckPassed: boolean;
  factCheckFlags: string[];
}

export async function runTailorCv(params: {
  profile: MasterProfile;
  qaMemory: QaMemory[];
  job: { company: string; title: string; location: string; jdText: string };
  cvTemplateRegion: CvTemplateRegion;
}): Promise<TailorCvResponse> {
  return postJson<TailorCvResponse>('/api/ai/tailor-cv', params);
}

export interface ClassifyEmailResponse {
  category: InboxCategory;
  otpCode: string | null;
  companyGuess: string;
  confidenceReason: string;
}

export async function runClassifyEmail(params: {
  sender: string;
  subject: string;
  snippet: string;
  bodyPreview?: string;
  knownCompanies: string[];
}): Promise<ClassifyEmailResponse> {
  return postJson<ClassifyEmailResponse>('/api/ai/classify-email', params);
}
