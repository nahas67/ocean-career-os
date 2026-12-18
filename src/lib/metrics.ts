import type {
  ApplicationRecord,
  InboxMessage,
  JobRecord,
  RadarFilters,
} from '../types/career';
import { slugify } from './dedupe';

const MS_24H = 24 * 60 * 60 * 1000;

export interface BriefingMetrics {
  scanned: number;
  eligible: number;
  applied: number;
  replies: number;
  interviews: number;
  totals: {
    scanned: number;
    eligible: number;
    applied: number;
    replies: number;
    interviews: number;
  };
  funnel: Array<{
    label: string;
    count: number;
    pctOfTop: number;
  }>;
}

function isWithin24h(iso: string | null | undefined, nowMs: number): boolean {
  if (!iso) return false;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return false;
  return nowMs - parsed <= MS_24H && parsed <= nowMs + 60_000;
}

export function computeBriefingMetrics(
  jobs: JobRecord[],
  applications: ApplicationRecord[],
  inbox: InboxMessage[],
  nowMs: number = Date.now(),
): BriefingMetrics {
  const isEligible = (j: JobRecord) =>
    j.eligibilityTag === 'GLOBAL_REMOTE' || j.eligibilityTag === 'VISA_SPONSOR';

  const isReply = (m: InboxMessage) =>
    m.category === 'INTERVIEW' ||
    m.category === 'ASSESSMENT' ||
    m.category === 'REJECTION' ||
    m.category === 'OTHER';

  const isInterview = (m: InboxMessage) =>
    m.category === 'INTERVIEW' || m.category === 'ASSESSMENT';

  const scanned = jobs.filter((j) => isWithin24h(j.createdAt, nowMs)).length;
  const eligible = jobs.filter((j) => isWithin24h(j.createdAt, nowMs) && isEligible(j)).length;
  const applied = applications.filter(
    (a) => a.status !== 'READY' && a.status !== 'WAITING_HUMAN' && isWithin24h(a.appliedAt ?? a.updatedAt, nowMs),
  ).length;
  const replies = inbox.filter((m) => isWithin24h(m.receivedAt, nowMs) && isReply(m)).length;
  const interviewsFromInbox = inbox.filter((m) => isWithin24h(m.receivedAt, nowMs) && isInterview(m)).length;
  const interviewsFromApps = applications.filter(
    (a) => (a.status === 'INTERVIEW' || a.status === 'ASSESSMENT') && isWithin24h(a.updatedAt, nowMs),
  ).length;
  const interviews = Math.max(interviewsFromInbox, interviewsFromApps);

  const totals = {
    scanned: jobs.length,
    eligible: jobs.filter(isEligible).length,
    applied: applications.filter((a) => a.status !== 'READY' && a.status !== 'WAITING_HUMAN').length,
    replies: inbox.filter(isReply).length,
    interviews: Math.max(
      inbox.filter(isInterview).length,
      applications.filter((a) => a.status === 'INTERVIEW' || a.status === 'ASSESSMENT').length,
    ),
  };

  const top = Math.max(scanned, 1);
  const funnel = [
    { label: 'Scanned', count: scanned, pctOfTop: scanned === 0 ? 0 : 100 },
    { label: 'Eligible', count: eligible, pctOfTop: Math.min(100, Math.round((eligible / top) * 100)) },
    { label: 'Applied', count: applied, pctOfTop: Math.min(100, Math.round((applied / top) * 100)) },
    { label: 'Replies', count: replies, pctOfTop: Math.min(100, Math.round((replies / top) * 100)) },
    { label: 'Interviews', count: interviews, pctOfTop: Math.min(100, Math.round((interviews / top) * 100)) },
  ];

  return { scanned, eligible, applied, replies, interviews, totals, funnel };
}

export function filterJobs(jobs: JobRecord[], filters: RadarFilters): JobRecord[] {
  const query = filters.search.trim().toLowerCase();

  return jobs
    .filter((job) => {
      if (filters.eligibility !== 'ALL' && job.eligibilityTag !== filters.eligibility) {
        return false;
      }
      if (job.fitScore < filters.minFitScore) {
        return false;
      }
      if (filters.status === 'ACTIVE' && job.status === 'SKIPPED') {
        return false;
      }
      if (filters.status !== 'ACTIVE' && filters.status !== 'ALL' && job.status !== filters.status) {
        return false;
      }
      if (query) {
        const haystack = `${job.company} ${job.title} ${job.location} ${job.source}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (b.fitScore !== a.fitScore) return b.fitScore - a.fitScore;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
}

export function findActiveOtp(
  inbox: InboxMessage[],
  nowMs: number = Date.now(),
): InboxMessage | null {
  const candidates = inbox
    .filter((m) => m.category === 'OTP' && Boolean(m.otpCode) && !m.isRead && isWithin24h(m.receivedAt, nowMs))
    .sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt));
  return candidates[0] ?? null;
}

function extractDomainRoot(sender: string): string {
  const emailMatch = sender.match(/@([a-z0-9.-]+)/i);
  if (!emailMatch) return '';
  const host = emailMatch[1].toLowerCase();
  const parts = host.split('.').filter(Boolean);
  if (parts.length < 2) return host;
  // Strip common third-party ATS/mail domains so we don't false-match
  const ignored = new Set([
    'greenhouse',
    'greenhouse-mail',
    'lever',
    'ashbyhq',
    'workday',
    'myworkday',
    'gmail',
    'outlook',
    'yahoo',
    'icims',
    'smartrecruiters',
  ]);
  const root = parts[parts.length - 2];
  return ignored.has(root) ? '' : root;
}

export function matchCompanyApplication(
  companyGuess: string,
  sender: string,
  applications: ApplicationRecord[],
): ApplicationRecord | null {
  const guessSlug = slugify(companyGuess);
  const domainRoot = extractDomainRoot(sender);

  for (const app of applications) {
    const appSlug = slugify(app.company);
    if (!appSlug) continue;
    if (guessSlug && (appSlug === guessSlug || appSlug.includes(guessSlug) || guessSlug.includes(appSlug))) {
      return app;
    }
    if (domainRoot && (appSlug.replace(/-/g, '') === domainRoot || appSlug.includes(domainRoot))) {
      return app;
    }
  }
  return null;
}
