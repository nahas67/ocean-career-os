import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDedupeKey, slugify } from './dedupe';
import { runFactCheckGate } from './factCheck';
import {
  computeBriefingMetrics,
  filterJobs,
  findActiveOtp,
  matchCompanyApplication,
} from './metrics';
import { safeExternalUrl } from './url';
import type { ApplicationRecord, InboxMessage, JobRecord, MasterProfile, TailoredCv } from '../types/career';

const sampleMaster: MasterProfile = {
  id: 'primary',
  fullName: 'Daniel Okafor',
  email: 'daniel@example.com',
  phone: '+64 21 555 0194',
  location: 'Auckland, NZ',
  links: { linkedin: '', github: '', portfolio: '' },
  headline: 'Senior Full-Stack Engineer',
  summary: 'Engineer with 6 years shipping React and Node.js systems.',
  experience: [
    {
      company: 'Harbourline Cloud',
      role: 'Senior Full-Stack Engineer',
      startDate: 'Mar 2023',
      endDate: 'Present',
      location: 'Remote',
      bullets: [
        'Cut dashboard load time by 42% across 18,000 weekly active accounts.',
        'Reduced regressions by 31% using Playwright.',
      ],
      verifiedMetrics: ['42%', '18,000', '31%'],
    },
  ],
  projects: [
    {
      name: 'Tidemark',
      techStack: ['TypeScript', 'PostgreSQL'],
      url: 'https://github.com/example/tidemark',
      bullets: ['Used by 1,400+ monthly repositories.'],
      verifiedMetrics: ['1,400+'],
    },
  ],
  education: [
    {
      institution: 'University of Auckland',
      degree: 'B.E. Software Engineering',
      startDate: '2017',
      endDate: '2020',
    },
  ],
  skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
  targetRoles: ['Senior Full-Stack Engineer'],
  targetRegions: ['Global Remote'],
};

const cleanTailored: TailoredCv = {
  fullName: 'Daniel Okafor',
  email: 'daniel@example.com',
  phone: '+64 21 555 0194',
  location: 'Auckland, NZ',
  links: { linkedin: '', github: '', portfolio: '' },
  headline: 'Senior Full-Stack Engineer',
  summary: 'Built React and Node.js platforms over 6 years.',
  experience: [
    {
      company: 'Harbourline Cloud',
      role: 'Senior Full-Stack Engineer',
      startDate: 'Mar 2023',
      endDate: 'Present',
      location: 'Remote',
      bullets: ['Lowered dashboard load time by 42% for 18,000 active accounts.'],
    },
  ],
  projects: [
    {
      name: 'Tidemark',
      techStack: ['TypeScript', 'PostgreSQL'],
      url: 'https://github.com/example/tidemark',
      bullets: ['Adopted by 1,400+ monthly repositories.'],
    },
  ],
  education: [
    {
      institution: 'University of Auckland',
      degree: 'B.E. Software Engineering',
      startDate: '2017',
      endDate: '2020',
    },
  ],
  skills: ['TypeScript', 'React', 'Node.js'],
};

test('slugify and makeDedupeKey produce deterministic IDs', () => {
  assert.equal(slugify('  Linear, Inc. '), 'linear-inc');
  assert.equal(
    makeDedupeKey('Linear', 'Senior Full-Stack Engineer (React/Node)'),
    'linear__senior-full-stack-engineer-react-node',
  );
  assert.equal(
    makeDedupeKey('LINEAR', 'senior  full-stack engineer (react/node)!'),
    makeDedupeKey('Linear', 'Senior Full-Stack Engineer (React/Node)'),
  );
  assert.throws(() => makeDedupeKey('', 'Engineer'));
});

test('runFactCheckGate passes for strictly grounded tailored CV', () => {
  const result = runFactCheckGate(cleanTailored, sampleMaster);
  assert.equal(result.passed, true);
  assert.deepEqual(result.flags, []);
});

test('runFactCheckGate flags invented company, altered date, invented metric, and banned cliché', () => {
  const bad: TailoredCv = {
    ...cleanTailored,
    experience: [
      {
        company: 'Stripe',
        role: 'Staff Engineer',
        startDate: 'Jan 2022',
        endDate: 'Present',
        location: 'Remote',
        bullets: ['Spearheaded billing migration saving $4M and 85% latency.'],
      },
    ],
  };
  const result = runFactCheckGate(bad, sampleMaster);
  assert.equal(result.passed, false);
  assert.ok(result.flags.some((f) => f.includes('Stripe')));
  assert.ok(result.flags.some((f) => f.includes('Jan 2022')));
  assert.ok(result.flags.some((f) => f.includes('$4m')));
  assert.ok(result.flags.some((f) => f.includes('85%')));
  assert.ok(result.flags.some((f) => f.toLowerCase().includes('spearheaded')));
});

test('computeBriefingMetrics counts only last 24h accurately', () => {
  const now = Date.parse('2026-12-18T12:00:00Z');
  const recent = new Date(now - 3 * 3600_000).toISOString();
  const old = new Date(now - 48 * 3600_000).toISOString();

  const jobs: JobRecord[] = [
    {
      id: 'a__1', source: 'greenhouse', company: 'A', title: '1', location: 'Remote',
      url: '', applyUrl: '', jdText: '', eligibilityTag: 'GLOBAL_REMOTE',
      fitScore: 90, fitReason: '', matchedSkills: [], missingSkills: [], status: 'NEW', createdAt: recent,
    },
    {
      id: 'b__2', source: 'lever', company: 'B', title: '2', location: 'US',
      url: '', applyUrl: '', jdText: '', eligibilityTag: 'LOCAL_ONLY',
      fitScore: 50, fitReason: '', matchedSkills: [], missingSkills: [], status: 'NEW', createdAt: recent,
    },
    {
      id: 'c__3', source: 'ashby', company: 'C', title: '3', location: 'NZ',
      url: '', applyUrl: '', jdText: '', eligibilityTag: 'VISA_SPONSOR',
      fitScore: 85, fitReason: '', matchedSkills: [], missingSkills: [], status: 'QUEUED', createdAt: old,
    },
  ];

  const apps: ApplicationRecord[] = [
    {
      id: 'a__1', jobId: 'a__1', company: 'A', title: '1', applyUrl: '', cvTemplateRegion: 'US_STARTUP',
      tailoredCvJson: cleanTailored, factCheckPassed: true, factCheckFlags: [], draftedAnswers: [],
      talkingPoints: [], status: 'APPLIED', appliedAt: recent, updatedAt: recent,
    },
  ];

  const inbox: InboxMessage[] = [
    {
      id: 'm1', applicationId: 'a__1', companyGuess: 'A', sender: 'recruiter@a.io',
      subject: 'Interview invite', snippet: '', bodyPreview: '', category: 'INTERVIEW',
      otpCode: null, receivedAt: recent, isRead: false,
    },
    {
      id: 'm2', applicationId: 'a__1', companyGuess: 'A', sender: 'no-reply@a.io',
      subject: 'Thanks for applying', snippet: '', bodyPreview: '', category: 'AUTO_ACK',
      otpCode: null, receivedAt: recent, isRead: true,
    },
  ];

  const metrics = computeBriefingMetrics(jobs, apps, inbox, now);
  assert.equal(metrics.scanned, 2);
  assert.equal(metrics.eligible, 1);
  assert.equal(metrics.applied, 1);
  assert.equal(metrics.replies, 1);
  assert.equal(metrics.interviews, 1);
  assert.equal(metrics.totals.scanned, 3);
  assert.equal(metrics.totals.eligible, 2);
});

test('filterJobs filters by eligibility, fit score, and status and sorts descending', () => {
  const base: Omit<JobRecord, 'id' | 'company' | 'fitScore' | 'eligibilityTag' | 'status'> = {
    source: 'greenhouse', title: 'Eng', location: 'Remote', url: '', applyUrl: '', jdText: '',
    fitReason: '', matchedSkills: [], missingSkills: [], createdAt: '2026-12-18T10:00:00Z',
  };
  const jobs: JobRecord[] = [
    { ...base, id: '1', company: 'Alpha', fitScore: 72, eligibilityTag: 'GLOBAL_REMOTE', status: 'NEW' },
    { ...base, id: '2', company: 'Beta', fitScore: 95, eligibilityTag: 'GLOBAL_REMOTE', status: 'NEW' },
    { ...base, id: '3', company: 'Gamma', fitScore: 60, eligibilityTag: 'GLOBAL_REMOTE', status: 'NEW' },
    { ...base, id: '4', company: 'Delta', fitScore: 88, eligibilityTag: 'LOCAL_ONLY', status: 'NEW' },
    { ...base, id: '5', company: 'Echo', fitScore: 92, eligibilityTag: 'GLOBAL_REMOTE', status: 'SKIPPED' },
  ];

  const filtered = filterJobs(jobs, { eligibility: 'GLOBAL_REMOTE', minFitScore: 70, status: 'ACTIVE', search: '' });
  assert.deepEqual(filtered.map((j) => j.company), ['Beta', 'Alpha']);
});

test('findActiveOtp returns newest unread OTP and ignores read ones', () => {
  const now = Date.parse('2026-12-18T12:00:00Z');
  const inbox: InboxMessage[] = [
    {
      id: '1', applicationId: null, companyGuess: 'Linear', sender: 'auth@linear.app',
      subject: 'Code', snippet: '111111', bodyPreview: '', category: 'OTP',
      otpCode: '111111', receivedAt: new Date(now - 600_000).toISOString(), isRead: false,
    },
    {
      id: '2', applicationId: null, companyGuess: 'Linear', sender: 'auth@linear.app',
      subject: 'Code', snippet: '222222', bodyPreview: '', category: 'OTP',
      otpCode: '222222', receivedAt: new Date(now - 60_000).toISOString(), isRead: true,
    },
  ];
  assert.equal(findActiveOtp(inbox, now)?.otpCode, '111111');
});

test('matchCompanyApplication matches by name and domain while ignoring ATS hosts', () => {
  const apps: ApplicationRecord[] = [
    {
      id: 'linear__eng', jobId: 'linear__eng', company: 'Linear', title: 'Eng',
      applyUrl: '', cvTemplateRegion: 'US_STARTUP', tailoredCvJson: cleanTailored,
      factCheckPassed: true, factCheckFlags: [], draftedAnswers: [], talkingPoints: [],
      status: 'APPLIED', appliedAt: null, updatedAt: '',
    },
  ];
  assert.equal(matchCompanyApplication('Linear', 'no-reply@greenhouse.io', apps)?.id, 'linear__eng');
  assert.equal(matchCompanyApplication('', 'hiring@linear.app', apps)?.id, 'linear__eng');
  assert.equal(matchCompanyApplication('', 'no-reply@greenhouse.io', apps), null);
});

test('safeExternalUrl accepts http/https and rejects javascript/data', () => {
  assert.equal(safeExternalUrl('https://linear.app/careers'), 'https://linear.app/careers');
  assert.equal(safeExternalUrl('linear.app'), 'https://linear.app/');
  assert.equal(safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(safeExternalUrl('data:text/html,hi'), null);
});
