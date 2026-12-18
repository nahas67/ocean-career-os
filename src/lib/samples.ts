import type { JobRecord, MasterProfile, QaMemory } from '../types/career';
import { makeDedupeKey } from './dedupe';

export function buildSampleJobs(nowIso: string = new Date().toISOString()): JobRecord[] {
  const twoHoursAgo = new Date(Date.parse(nowIso) - 2 * 60 * 60 * 1000).toISOString();
  const fiveHoursAgo = new Date(Date.parse(nowIso) - 5 * 60 * 60 * 1000).toISOString();
  const eightHoursAgo = new Date(Date.parse(nowIso) - 8 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: makeDedupeKey('Linear', 'Senior Full-Stack Engineer'),
      source: 'greenhouse',
      company: 'Linear',
      title: 'Senior Full-Stack Engineer',
      location: 'Global Remote (UTC-8 to UTC+3 overlap preferred)',
      url: 'https://linear.app/careers',
      applyUrl: 'https://boards.greenhouse.io/linear',
      jdText: `We are looking for a Senior Full-Stack Engineer to build fast, reliable issue-tracking and sync engine features for engineering teams worldwide.

Requirements:
- 5+ years shipping production TypeScript, React, and Node.js applications.
- Deep experience with relational data modeling (PostgreSQL) and low-latency client state synchronization.
- Track record improving frontend rendering performance and API reliability with measurable outcomes.
- Strong product taste and ability to work asynchronously across a globally distributed team.

Location:
- Fully remote worldwide. We hire across North America, Europe, and APAC via EOR.`,
      eligibilityTag: 'GLOBAL_REMOTE',
      fitScore: 91,
      fitReason:
        'Strong overlap with TypeScript, React, Node.js, and PostgreSQL performance work; genuinely remote worldwide via EOR.',
      matchedSkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'GraphQL'],
      missingSkills: ['Sync Engine'],
      status: 'NEW',
      createdAt: twoHoursAgo,
    },
    {
      id: makeDedupeKey('Xero', 'Staff Product Engineer'),
      source: 'lever',
      company: 'Xero',
      title: 'Staff Product Engineer',
      location: 'Wellington, New Zealand (Visa Sponsorship Available)',
      url: 'https://www.xero.com/about/careers/',
      applyUrl: 'https://jobs.lever.co/xero',
      jdText: `Join Xero's Core Accounting platform team in Wellington to modernize real-time financial reconciliation workflows used by millions of small businesses.

Requirements:
- Extensive experience architecting modular React / TypeScript micro-frontends and resilient APIs.
- Experience mentoring engineers, writing RFCs, and driving design system adoption.
- Familiarity with cloud infrastructure (AWS or GCP), CI/CD, and observability.

Relocation & Visa:
- Accredited Employer Work Visa (AEWV) sponsorship and relocation assistance are provided for exceptional international candidates.`,
      eligibilityTag: 'VISA_SPONSOR',
      fitScore: 84,
      fitReason:
        'Matches architecture, React/TypeScript, and mentoring background; explicitly offers New Zealand AEWV visa sponsorship.',
      matchedSkills: ['TypeScript', 'React', 'Design Systems', 'AWS', 'CI/CD'],
      missingSkills: ['C#', 'Accounting Domain'],
      status: 'NEW',
      createdAt: fiveHoursAgo,
    },
    {
      id: makeDedupeKey('Meridian FinTech', 'Frontend Platform Engineer'),
      source: 'ashby',
      company: 'Meridian FinTech',
      title: 'Frontend Platform Engineer',
      location: 'Remote (US)',
      url: 'https://example.com/meridian-fintech/careers',
      applyUrl: 'https://jobs.ashbyhq.com/meridian-fintech',
      jdText: `Meridian FinTech is building treasury automation software for mid-market finance teams.

Requirements:
- 4+ years working on React component libraries, build tooling (Vite/Webpack), and automated testing.
- Strong command of TypeScript, CSS architecture, and web accessibility (WCAG AA).

Eligibility Notice:
- While this role is listed as Remote (US), candidates must currently reside in the United States and hold permanent US work authorization. We are unable to sponsor visas or hire outside the US at this time.`,
      eligibilityTag: 'LOCAL_ONLY',
      fitScore: 58,
      fitReason:
        'Hidden location trap: listed as Remote (US) but requires US residency and permanent US work authorization with no sponsorship.',
      matchedSkills: ['TypeScript', 'React', 'Vite', 'Playwright'],
      missingSkills: ['US Work Authorization'],
      status: 'NEW',
      createdAt: eightHoursAgo,
    },
  ];
}

export function buildSampleProfile(): MasterProfile {
  return {
    id: 'primary',
    fullName: 'Daniel Okafor',
    email: 'daniel.okafor@example.com',
    phone: '+64 21 555 0194',
    location: 'Auckland, New Zealand',
    links: {
      linkedin: 'https://linkedin.com/in/danielokafor',
      github: 'https://github.com/dokafor-dev',
      portfolio: 'https://danielokafor.dev',
    },
    headline: 'Senior Full-Stack Engineer — TypeScript, React, Node.js & PostgreSQL',
    summary:
      'Full-stack software engineer with 6 years of experience building low-latency web applications, developer tools, and shared component systems for B2B SaaS products. Focused on measurable performance improvements, clean data modeling, and autonomous async collaboration.',
    experience: [
      {
        company: 'Harbourline Cloud',
        role: 'Senior Full-Stack Engineer',
        startDate: 'Mar 2023',
        endDate: 'Present',
        location: 'Remote',
        bullets: [
          'Re-architected the analytics query cache in Node.js and PostgreSQL, cutting median dashboard load time by 42% across 18,000 weekly active accounts.',
          'Built a virtualized React and TypeScript data grid handling 50,000 rows without frame drops, replacing three legacy table wrappers.',
          'Mentored 4 engineers through technical RFC reviews and introduced Playwright end-to-end checks that reduced production regressions by 31%.',
        ],
        verifiedMetrics: ['42%', '18,000', '50,000', '4 engineers', '31%'],
      },
      {
        company: 'Kauri Payments',
        role: 'Software Engineer',
        startDate: 'Jan 2021',
        endDate: 'Feb 2023',
        location: 'Auckland, New Zealand',
        bullets: [
          'Shipped a self-serve merchant onboarding flow in React, TypeScript, and GraphQL that lifted activation completion from 61% to 78%.',
          'Standardized 28 accessible UI primitives into a shared design system adopted by 5 product squads.',
          'Automated AWS deployment pipelines and structured logging, shrinking mean recovery time from 45 minutes to 14 minutes.',
        ],
        verifiedMetrics: ['61%', '78%', '28', '5 product squads', '45 minutes', '14 minutes'],
      },
    ],
    projects: [
      {
        name: 'Tidemark SQL Diff',
        techStack: ['TypeScript', 'PostgreSQL', 'Node.js', 'Vite'],
        url: 'https://github.com/dokafor-dev/tidemark',
        bullets: [
          'Open-source schema migration inspector that checks PostgreSQL diffs for locking hazards in CI, used by 1,400+ monthly repositories.',
        ],
        verifiedMetrics: ['1,400+'],
      },
    ],
    education: [
      {
        institution: 'University of Auckland',
        degree: 'B.E. (Hons) Software Engineering',
        startDate: '2017',
        endDate: '2020',
      },
    ],
    skills: [
      'TypeScript',
      'React',
      'Node.js',
      'PostgreSQL',
      'GraphQL',
      'Vite',
      'Tailwind CSS',
      'AWS',
      'Docker',
      'Playwright',
      'CI/CD',
      'Design Systems',
    ],
    targetRoles: [
      'Senior Full-Stack Engineer',
      'Staff Product Engineer',
      'Senior Frontend Engineer',
    ],
    targetRegions: ['Global Remote', 'New Zealand', 'Australia', 'EU Remote'],
    updatedAt: new Date().toISOString(),
  };
}

export function buildSampleQaMemory(nowIso: string = new Date().toISOString()): QaMemory[] {
  return [
    {
      id: 'qa_notice_period',
      key: 'notice_period',
      questionPattern: 'What is your notice period or earliest start date?',
      answer: '4 weeks standard notice; available earlier by mutual agreement.',
      updatedAt: nowIso,
    },
    {
      id: 'qa_work_auth',
      key: 'work_authorization',
      questionPattern: 'Where are you authorized to work without sponsorship?',
      answer:
        'Authorized to work in New Zealand. Open to global remote roles via EOR or visa-sponsored relocation in the EU, UK, or Australia.',
      updatedAt: nowIso,
    },
    {
      id: 'qa_salary',
      key: 'salary_expectation',
      questionPattern: 'What are your compensation expectations?',
      answer: 'Targeting USD $135,000–$160,000 (or NZD $165,000–$190,000) base plus equity depending on total package.',
      updatedAt: nowIso,
    },
  ];
}
