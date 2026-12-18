import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODEL_FLASH, MODEL_PRO, runStructuredInteraction } from './src/server/gemini';
import {
  classifyEmailResponseSchema,
  intakeResponseSchema,
  scoreJobResponseSchema,
  tailorCvResponseSchema,
} from './src/server/schemas';
import { runFactCheckGate } from './src/lib/factCheck';
import type {
  CvTemplateRegion,
  DraftedAnswer,
  EligibilityTag,
  InboxCategory,
  MasterProfile,
  QaMemory,
  TailoredCv,
} from './src/types/career';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

function sendRouteError(res: express.Response, error: unknown): void {
  const status =
    error && typeof error === 'object' && 'statusCode' in error && typeof error.statusCode === 'number'
      ? error.statusCode
      : 500;
  const message = error instanceof Error ? error.message : 'Internal server error.';
  res.status(status).json({ error: message });
}

// 1. Master Profile Intake Assistant (gemini-2.5-flash)
app.post('/api/ai/intake', async (req, res) => {
  try {
    const mode = req.body?.mode === 'chat' ? 'chat' : 'paste';
    const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const currentProfile = (req.body?.currentProfile ?? null) as MasterProfile | null;

    if (mode === 'paste' && !rawText) {
      res.status(400).json({ error: 'Please paste resume or CV text before extracting.' });
      return;
    }
    if (mode === 'chat' && messages.length === 0) {
      res.status(400).json({ error: 'Please enter a message for the intake assistant.' });
      return;
    }

    const systemInstruction = [
      'You are the Ocean Career OS Master Profile Intake Assistant.',
      'Extract factual career information from the user input into the exact JSON schema.',
      'NEVER invent companies, job titles, dates, degrees, skills, or metrics that the user did not provide.',
      'Leave unknown string fields as empty strings "" and unknown arrays as [].',
      'Preserve exact numeric metrics inside each experience/project bullet and also list them in verifiedMetrics.',
      'When existing currentProfile is supplied, merge new factual details into it without deleting previously confirmed facts unless the user corrects them.',
      'Also extract reusable application Q&A pairs into qaEntries when the user mentions notice period, work authorization, visa status, salary expectations, or relocation readiness.',
      'In chat mode, include one concise, helpful follow-up question in assistantReply if critical details are still missing.',
    ].join(' ');

    const inputPayload =
      mode === 'paste'
        ? `MODE: PASTE_RESUME\n\nCURRENT_PROFILE:\n${JSON.stringify(currentProfile ?? {}, null, 2)}\n\nRAW_RESUME_TEXT:\n${rawText}`
        : `MODE: INTERACTIVE_CHAT\n\nCURRENT_PROFILE:\n${JSON.stringify(currentProfile ?? {}, null, 2)}\n\nCONVERSATION:\n${messages
            .map((m: { role?: string; text?: string }) => `${String(m.role ?? 'user').toUpperCase()}: ${String(m.text ?? '')}`)
            .join('\n')}`;

    const result = await runStructuredInteraction<{
      assistantReply: string;
      profile: Omit<MasterProfile, 'id'>;
      qaEntries: Array<{ key: string; questionPattern: string; answer: string }>;
    }>({
      model: MODEL_FLASH,
      systemInstruction,
      input: inputPayload,
      schema: intakeResponseSchema,
    });

    res.json({
      assistantReply: result.assistantReply,
      profile: { ...result.profile, id: 'primary' },
      qaEntries: result.qaEntries ?? [],
    });
  } catch (error) {
    sendRouteError(res, error);
  }
});

// 2. Tier 1: Eligibility & Fit Scorer (gemini-2.5-flash)
app.post('/api/ai/score-job', async (req, res) => {
  try {
    const company = typeof req.body?.company === 'string' ? req.body.company.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const location = typeof req.body?.location === 'string' ? req.body.location.trim() : '';
    const jdText = typeof req.body?.jdText === 'string' ? req.body.jdText.trim() : '';
    const profile = (req.body?.profile ?? null) as MasterProfile | null;

    if (!company || !title || !jdText) {
      res.status(400).json({ error: 'Company, title, and job description text are required.' });
      return;
    }

    const systemInstruction = [
      'You are Tier 1 Eligibility & Fit Scorer for Ocean Career OS.',
      'Evaluate a candidate profile against a job description and return strict JSON.',
      'CRITICAL ELIGIBILITY RULE: Detect hidden location traps.',
      '- If a job says "Remote (US)", "US Remote", "Remote - UK", etc. and requires local residency or existing local work authorization without sponsorship, you MUST tag it LOCAL_ONLY (NOT GLOBAL_REMOTE).',
      '- Use GLOBAL_REMOTE only when the role is genuinely open to remote hires worldwide or across broad international regions (e.g., via EOR/contractor) without single-country residency restriction.',
      '- Use VISA_SPONSOR when the posting explicitly offers visa sponsorship / relocation support.',
      '- Use UNKNOWN when eligibility/location restrictions are genuinely ambiguous.',
      'Score fitScore from 0 to 100 based on role alignment, real skills from master_profile, seniority, and eligibility fit. Penalize LOCAL_ONLY if outside candidate targetRegions/location.',
      'If master_profile is empty, still evaluate eligibilityTag accurately from the JD and score fitScore conservatively (50-75) noting missing profile details.',
    ].join(' ');

    const input = `CANDIDATE_MASTER_PROFILE:\n${JSON.stringify(profile ?? {}, null, 2)}\n\nJOB:\nCompany: ${company}\nTitle: ${title}\nLocation: ${location}\n\nJOB_DESCRIPTION:\n${jdText}`;

    const result = await runStructuredInteraction<{
      eligibilityTag: EligibilityTag;
      fitScore: number;
      fitReason: string;
      matchedSkills: string[];
      missingSkills: string[];
    }>({
      model: MODEL_FLASH,
      systemInstruction,
      input,
      schema: scoreJobResponseSchema,
    });

    res.json({
      ...result,
      fitScore: Math.max(0, Math.min(100, Math.round(Number(result.fitScore) || 0))),
    });
  } catch (error) {
    sendRouteError(res, error);
  }
});

// 3. Tier 2: Grounded CV Tailor + Automated Fact-Check Gate (gemini-2.5-pro)
app.post('/api/ai/tailor-cv', async (req, res) => {
  try {
    const profile = req.body?.profile as MasterProfile | undefined;
    const qaMemory = (Array.isArray(req.body?.qaMemory) ? req.body.qaMemory : []) as QaMemory[];
    const job = req.body?.job as { company?: string; title?: string; location?: string; jdText?: string } | undefined;
    const cvTemplateRegion: CvTemplateRegion =
      req.body?.cvTemplateRegion === 'INTL_STD' ? 'INTL_STD' : 'US_STARTUP';

    if (!profile || !profile.fullName?.trim()) {
      res.status(400).json({ error: 'Please complete and save your Master Profile in CV Studio before tailoring a CV.' });
      return;
    }
    if (!job?.company?.trim() || !job?.title?.trim() || !job?.jdText?.trim()) {
      res.status(400).json({ error: 'Job company, title, and description are required to tailor a CV.' });
      return;
    }

    const regionGuide =
      cvTemplateRegion === 'US_STARTUP'
        ? 'US_STARTUP: Tight, punchy 1-page format. Lead with quantified experience impact, concise 2-sentence summary, prioritize 3-4 highest-signal bullets per role, omit fluff.'
        : 'INTL_STD: Clear international standard format. Balanced 3-sentence summary noting location/remote readiness, crisp experience bullets with context + outcome, clear skills grouping.';

    const systemInstruction = [
      'You are Tier 2 Grounded CV Tailor for Ocean Career OS.',
      'STRICT GROUNDING RULES — ZERO HALLUCINATION:',
      '1. ONLY reorder, emphasize, and rephrase real facts already present in MASTER_PROFILE.',
      '2. NEVER invent, alter, or extrapolate skills, companies, institutions, job titles, startDate, endDate, or numeric metrics.',
      '3. Copy every company name, institution name, startDate, and endDate EXACTLY as written in MASTER_PROFILE.',
      '4. Every single numeric figure, percentage, dollar amount, or count you output MUST appear verbatim in MASTER_PROFILE.',
      '5. NEVER use AI clichés: "spearheaded", "leveraged", "delve", "delved", "synergistic", "synergy".',
      '6. Provide exactly 3 concise talkingPoints explaining what this specific tailored CV emphasized for quick phone-screen call prep.',
      '7. Draft 3-4 high-utility application question answers in draftedAnswers using MASTER_PROFILE and QA_MEMORY (e.g. why this role, relevant project, work authorization/notice period if in QA_MEMORY).',
      `TEMPLATE STYLE: ${regionGuide}`,
    ].join(' ');

    const input = `MASTER_PROFILE:\n${JSON.stringify(profile, null, 2)}\n\nQA_MEMORY:\n${JSON.stringify(qaMemory, null, 2)}\n\nTARGET_JOB:\nCompany: ${job.company}\nTitle: ${job.title}\nLocation: ${job.location ?? ''}\n\nJOB_DESCRIPTION:\n${job.jdText}`;

    const result = await runStructuredInteraction<{
      tailoredCvJson: TailoredCv;
      talkingPoints: string[];
      draftedAnswers: DraftedAnswer[];
    }>({
      model: MODEL_PRO,
      systemInstruction,
      input,
      schema: tailorCvResponseSchema,
    });

    const factCheck = runFactCheckGate(result.tailoredCvJson, profile);

    res.json({
      tailoredCvJson: result.tailoredCvJson,
      talkingPoints: (result.talkingPoints ?? []).slice(0, 3),
      draftedAnswers: result.draftedAnswers ?? [],
      factCheckPassed: factCheck.passed,
      factCheckFlags: factCheck.flags,
    });
  } catch (error) {
    sendRouteError(res, error);
  }
});

// 4. Email Classifier (gemini-2.5-flash)
app.post('/api/ai/classify-email', async (req, res) => {
  try {
    const sender = typeof req.body?.sender === 'string' ? req.body.sender.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const snippet = typeof req.body?.snippet === 'string' ? req.body.snippet.trim() : '';
    const bodyPreview = typeof req.body?.bodyPreview === 'string' ? req.body.bodyPreview.trim() : '';
    const knownCompanies = Array.isArray(req.body?.knownCompanies)
      ? req.body.knownCompanies.filter((c: unknown): c is string => typeof c === 'string')
      : [];

    if (!sender && !subject && !snippet) {
      res.status(400).json({ error: 'Provide at least a sender, subject, or snippet to classify.' });
      return;
    }

    const systemInstruction = [
      'You are the Ocean Career OS Email Classifier.',
      'Classify the incoming job-search email into exactly one of: INTERVIEW, ASSESSMENT, AUTO_ACK, REJECTION, OTP, OTHER.',
      '- INTERVIEW: recruiter outreach, scheduling links, phone screen, or interview invites.',
      '- ASSESSMENT: coding challenge, take-home assignment, HackerRank/Codility/CodeSignal.',
      '- AUTO_ACK: automated "thank you for applying / application received" confirmation.',
      '- REJECTION: declined / moving forward with other candidates.',
      '- OTP: one-time verification code or login PIN for a job portal (e.g. Workday, Greenhouse, Lever). Extract the exact code into otpCode.',
      '- OTHER: anything else.',
      'Prefer matching companyGuess to one of KNOWN_COMPANIES when clearly related.',
    ].join(' ');

    const input = `KNOWN_COMPANIES: ${JSON.stringify(knownCompanies)}\n\nSENDER: ${sender}\nSUBJECT: ${subject}\nSNIPPET: ${snippet}\nBODY_PREVIEW:\n${bodyPreview}`;

    const result = await runStructuredInteraction<{
      category: InboxCategory;
      otpCode: string;
      companyGuess: string;
      confidenceReason: string;
    }>({
      model: MODEL_FLASH,
      systemInstruction,
      input,
      schema: classifyEmailResponseSchema,
    });

    res.json({
      category: result.category,
      otpCode: result.otpCode?.trim() ? result.otpCode.trim() : null,
      companyGuess: result.companyGuess?.trim() || '',
      confidenceReason: result.confidenceReason?.trim() || '',
    });
  } catch (error) {
    sendRouteError(res, error);
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Ocean Career OS listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
