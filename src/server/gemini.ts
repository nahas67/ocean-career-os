import { GoogleGenAI } from '@google/genai';

export const MODEL_FLASH = 'gemini-2.5-flash';
export const MODEL_PRO = 'gemini-2.5-pro';

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

function getErrorStatus(error: unknown): number {
  if (!error || typeof error !== 'object') return 500;
  const candidate = error as { status?: number; statusCode?: number; code?: number };
  return candidate.statusCode ?? candidate.status ?? (typeof candidate.code === 'number' ? candidate.code : 500);
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const status = getErrorStatus(error);
  const rawMessage = error instanceof Error ? error.message : 'Unexpected Gemini API error.';

  if (status === 400 && /API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 400,
      message: 'The configured Gemini API key is invalid. Please check it in Settings > Secrets.',
    };
  }
  if (status === 403 || /PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message: 'Gemini API permission denied. Please verify your API key in Settings > Secrets.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Wait a moment and retry, or check your key in Settings > Secrets.',
    };
  }
  if (status === 503) {
    return { status: 503, message: rawMessage };
  }
  return { status: status >= 400 && status < 600 ? status : 502, message: rawMessage };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runStructuredInteraction<T>(params: {
  model: string;
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  maxRetries?: number;
}): Promise<T> {
  const ai = getGeminiClient();
  const maxRetries = params.maxRetries ?? 2;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: params.model,
        system_instruction: params.systemInstruction,
        input: params.input,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty response.');
      }

      const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      return JSON.parse(cleaned) as T;
    } catch (error) {
      lastError = error;
      const status = getErrorStatus(error);
      const isTransient = status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
      if (!isTransient || attempt === maxRetries) {
        break;
      }
      await sleep(500 * Math.pow(2, attempt));
    }
  }

  const formatted = formatGeminiError(lastError);
  const wrapped = new Error(formatted.message) as Error & { statusCode?: number };
  wrapped.statusCode = formatted.status;
  throw wrapped;
}
