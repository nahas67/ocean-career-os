import type {
  ApplicationStatus,
  EligibilityTag,
  InboxCategory,
  JobSource,
  MasterProfile,
  TailoredCv,
} from '../types/career';

export function formatEligibility(tag: EligibilityTag): { label: string; className: string } {
  switch (tag) {
    case 'GLOBAL_REMOTE':
      return { label: 'Global Remote', className: 'text-emerald-400' };
    case 'VISA_SPONSOR':
      return { label: 'Visa Sponsor', className: 'text-cyan-400' };
    case 'LOCAL_ONLY':
      return { label: 'Local Only', className: 'text-amber-400' };
    default:
      return { label: 'Unknown', className: 'text-slate-400' };
  }
}

export function formatSource(source: JobSource): string {
  const map: Record<JobSource, string> = {
    greenhouse: 'Greenhouse',
    lever: 'Lever',
    ashby: 'Ashby',
    remotive: 'Remotive',
    arbeitnow: 'Arbeitnow',
    monid: 'Monid',
    manual: 'Manual',
  };
  return map[source] ?? source;
}

export function formatApplicationStatus(status: ApplicationStatus): { label: string; className: string } {
  switch (status) {
    case 'READY':
      return { label: 'Ready', className: 'text-cyan-400' };
    case 'WAITING_HUMAN':
      return { label: 'Waiting review', className: 'text-amber-400' };
    case 'APPLIED':
      return { label: 'Applied', className: 'text-slate-200' };
    case 'ASSESSMENT':
      return { label: 'Assessment', className: 'text-cyan-300' };
    case 'INTERVIEW':
      return { label: 'Interview', className: 'text-emerald-400' };
    case 'REJECTED':
      return { label: 'Rejected', className: 'text-rose-400' };
  }
}

export function formatInboxCategory(category: InboxCategory): { label: string; className: string } {
  switch (category) {
    case 'INTERVIEW':
      return { label: 'Interview', className: 'text-emerald-400' };
    case 'ASSESSMENT':
      return { label: 'Assessment', className: 'text-cyan-400' };
    case 'OTP':
      return { label: 'Verification code', className: 'text-amber-300' };
    case 'REJECTION':
      return { label: 'Rejection', className: 'text-rose-400' };
    case 'AUTO_ACK':
      return { label: 'Auto-ack', className: 'text-slate-500' };
    default:
      return { label: 'Reply', className: 'text-slate-300' };
  }
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '—';
  const diffMin = Math.floor((Date.now() - ts) / 60_000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function profileToTailoredCv(profile: MasterProfile): TailoredCv {
  return {
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    location: profile.location,
    links: { ...profile.links },
    headline: profile.headline,
    summary: profile.summary,
    experience: profile.experience.map((e) => ({
      company: e.company,
      role: e.role,
      startDate: e.startDate,
      endDate: e.endDate,
      location: e.location,
      bullets: [...e.bullets],
    })),
    projects: profile.projects.map((p) => ({
      name: p.name,
      techStack: [...p.techStack],
      url: p.url,
      bullets: [...p.bullets],
    })),
    education: profile.education.map((ed) => ({ ...ed })),
    skills: [...profile.skills],
  };
}
