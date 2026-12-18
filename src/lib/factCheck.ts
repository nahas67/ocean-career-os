import type { MasterProfile, TailoredCv } from '../types/career';

export interface FactCheckResult {
  passed: boolean;
  flags: string[];
}

const BANNED_CLICHES = [
  'spearheaded',
  'leveraged',
  'delve',
  'delved',
  'synergistic',
  'synergy',
];

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function normalizeDateToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(january|jan)\b/g, '01')
    .replace(/\b(february|feb)\b/g, '02')
    .replace(/\b(march|mar)\b/g, '03')
    .replace(/\b(april|apr)\b/g, '04')
    .replace(/\bmay\b/g, '05')
    .replace(/\b(june|jun)\b/g, '06')
    .replace(/\b(july|jul)\b/g, '07')
    .replace(/\b(august|aug)\b/g, '08')
    .replace(/\b(september|sept|sep)\b/g, '09')
    .replace(/\b(october|oct)\b/g, '10')
    .replace(/\b(november|nov)\b/g, '11')
    .replace(/\b(december|dec)\b/g, '12')
    .replace(/\b(current|now|ongoing)\b/g, 'present')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeNumericToken(token: string): string {
  return token.replace(/,/g, '').replace(/^\+/, '').toLowerCase().trim();
}

/**
 * Extracts quantitative metric tokens (e.g. 42%, $1.2M, 3x, 10k+, 250ms, 99.95%, 14).
 * Ignores bare 4-digit calendar years (1990-2039) since dates are checked explicitly.
 */
export function extractNumericMetrics(text: string): string[] {
  const regex =
    /(?:\$|€|£)?\+?\d[\d,]*(?:\.\d+)?(?:\s?(?:%|x|×|k|m|b|k\+|m\+|ms|s|s\+|hrs?|hours?|days?|weeks?|months?|years?|yrs?|tb|gb|mb|kb|rps|qps))?\+?/gi;
  const matches = text.match(regex) ?? [];
  const results: string[] = [];

  for (const raw of matches) {
    const cleaned = raw.replace(/\s+/g, '');
    const normalized = normalizeNumericToken(cleaned);
    // Ignore bare 4-digit years like 2021, 2024
    if (/^(19\d{2}|20[0-3]\d)$/.test(normalized)) {
      continue;
    }
    if (normalized.length > 0) {
      results.push(normalized);
    }
  }
  return results;
}

function buildMasterNumericCorpus(master: MasterProfile): Set<string> {
  const parts: string[] = [
    master.headline,
    master.summary,
    ...master.skills,
    ...master.experience.flatMap((e) => [
      e.role,
      e.startDate,
      e.endDate,
      ...e.bullets,
      ...e.verifiedMetrics,
    ]),
    ...master.projects.flatMap((p) => [
      p.name,
      ...p.techStack,
      ...p.bullets,
      ...p.verifiedMetrics,
    ]),
    ...master.education.flatMap((ed) => [ed.degree, ed.startDate, ed.endDate]),
  ];

  const corpus = new Set<string>();
  for (const part of parts) {
    for (const metric of extractNumericMetrics(part)) {
      corpus.add(metric);
      // Also store bare digits without prefix/suffix to allow phrasing like "40%" -> "40"
      const bare = metric.replace(/^[$€£]/, '').replace(/(%|x|×|k|m|b|\+)$/i, '');
      if (bare) corpus.add(bare);
    }
  }
  return corpus;
}

/**
 * Automated Fact-Check Diff Gate.
 * Verifies every company, startDate, endDate, and numeric metric in tailoredCvJson
 * appears in master_profile, and flags banned AI cliches.
 */
export function runFactCheckGate(
  tailored: TailoredCv,
  master: MasterProfile,
): FactCheckResult {
  const flags: string[] = [];

  const masterCompanies = new Set(
    master.experience.map((e) => normalizeText(e.company)).filter(Boolean),
  );
  const masterDates = new Set(
    [
      ...master.experience.flatMap((e) => [e.startDate, e.endDate]),
      ...master.education.flatMap((ed) => [ed.startDate, ed.endDate]),
    ]
      .map(normalizeDateToken)
      .filter(Boolean),
  );
  const masterInstitutions = new Set(
    master.education.map((ed) => normalizeText(ed.institution)).filter(Boolean),
  );

  // 1. Check companies & dates in experience
  for (const exp of tailored.experience ?? []) {
    const normCompany = normalizeText(exp.company);
    if (normCompany && !masterCompanies.has(normCompany)) {
      flags.push(`Unverified company: "${exp.company}"`);
    }

    const normStart = normalizeDateToken(exp.startDate);
    if (normStart && !masterDates.has(normStart)) {
      flags.push(`Unverified start date for ${exp.company || 'role'}: "${exp.startDate}"`);
    }

    const normEnd = normalizeDateToken(exp.endDate);
    if (normEnd && !masterDates.has(normEnd)) {
      flags.push(`Unverified end date for ${exp.company || 'role'}: "${exp.endDate}"`);
    }
  }

  // 2. Check education institutions & dates
  for (const ed of tailored.education ?? []) {
    const normInst = normalizeText(ed.institution);
    if (normInst && !masterInstitutions.has(normInst)) {
      flags.push(`Unverified institution: "${ed.institution}"`);
    }
    const normStart = normalizeDateToken(ed.startDate);
    if (normStart && !masterDates.has(normStart)) {
      flags.push(`Unverified education start date: "${ed.startDate}"`);
    }
    const normEnd = normalizeDateToken(ed.endDate);
    if (normEnd && !masterDates.has(normEnd)) {
      flags.push(`Unverified education end date: "${ed.endDate}"`);
    }
  }

  // 3. Check numeric metrics across summary, experience bullets, and project bullets
  const masterMetrics = buildMasterNumericCorpus(master);
  const tailoredTextBlocks: string[] = [
    tailored.headline ?? '',
    tailored.summary ?? '',
    ...(tailored.experience ?? []).flatMap((e) => e.bullets ?? []),
    ...(tailored.projects ?? []).flatMap((p) => p.bullets ?? []),
  ];

  const flaggedMetrics = new Set<string>();
  for (const block of tailoredTextBlocks) {
    for (const metric of extractNumericMetrics(block)) {
      if (!masterMetrics.has(metric) && !flaggedMetrics.has(metric)) {
        flaggedMetrics.add(metric);
        flags.push(`Unverified numeric metric: "${metric}"`);
      }
    }
  }

  // 4. Check for banned AI cliches
  const combinedLower = tailoredTextBlocks.join(' ').toLowerCase();
  for (const cliche of BANNED_CLICHES) {
    const wordRegex = new RegExp(`\\b${cliche}\\b`, 'i');
    if (wordRegex.test(combinedLower)) {
      flags.push(`Banned cliché detected: "${cliche}"`);
    }
  }

  return {
    passed: flags.length === 0,
    flags,
  };
}
