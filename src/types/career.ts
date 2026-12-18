export type JobSource =
  | 'greenhouse'
  | 'lever'
  | 'ashby'
  | 'remotive'
  | 'arbeitnow'
  | 'monid'
  | 'manual';

export type EligibilityTag =
  | 'GLOBAL_REMOTE'
  | 'VISA_SPONSOR'
  | 'LOCAL_ONLY'
  | 'UNKNOWN';

export type JobStatus = 'NEW' | 'QUEUED' | 'SKIPPED';

export type CvTemplateRegion = 'US_STARTUP' | 'INTL_STD';

export type ApplicationStatus =
  | 'READY'
  | 'WAITING_HUMAN'
  | 'APPLIED'
  | 'INTERVIEW'
  | 'ASSESSMENT'
  | 'REJECTED';

export type InboxCategory =
  | 'INTERVIEW'
  | 'ASSESSMENT'
  | 'AUTO_ACK'
  | 'REJECTION'
  | 'OTP'
  | 'OTHER';

export interface ProfileLinks {
  linkedin: string;
  github: string;
  portfolio: string;
}

export interface ExperienceItem {
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  location: string;
  bullets: string[];
  verifiedMetrics: string[];
}

export interface ProjectItem {
  name: string;
  techStack: string[];
  url: string;
  bullets: string[];
  verifiedMetrics: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  startDate: string;
  endDate: string;
}

/** Collection 1: master_profile (doc ID: "primary") */
export interface MasterProfile {
  id: 'primary';
  fullName: string;
  email: string;
  phone: string;
  location: string;
  links: ProfileLinks;
  headline: string;
  summary: string;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  skills: string[];
  targetRoles: string[];
  targetRegions: string[];
  updatedAt?: string;
}

/** Collection 2: qa_memory (auto IDs) */
export interface QaMemory {
  id: string;
  key: string;
  questionPattern: string;
  answer: string;
  updatedAt: string;
}

/** Collection 3: jobs (doc ID = slugify(company) + "__" + slugify(title)) */
export interface JobRecord {
  id: string;
  source: JobSource;
  company: string;
  title: string;
  location: string;
  url: string;
  applyUrl: string;
  jdText: string;
  eligibilityTag: EligibilityTag;
  fitScore: number;
  fitReason: string;
  matchedSkills: string[];
  missingSkills: string[];
  status: JobStatus;
  createdAt: string;
}

export interface TailoredCvExperience {
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  location: string;
  bullets: string[];
}

export interface TailoredCvProject {
  name: string;
  techStack: string[];
  url: string;
  bullets: string[];
}

export interface TailoredCv {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  links: ProfileLinks;
  headline: string;
  summary: string;
  experience: TailoredCvExperience[];
  projects: TailoredCvProject[];
  education: EducationItem[];
  skills: string[];
}

export interface DraftedAnswer {
  question: string;
  answer: string;
}

/** Collection 4: applications (doc ID = same dedupe key as jobs) */
export interface ApplicationRecord {
  id: string;
  jobId: string;
  company: string;
  title: string;
  applyUrl: string;
  cvTemplateRegion: CvTemplateRegion;
  tailoredCvJson: TailoredCv;
  factCheckPassed: boolean;
  factCheckFlags: string[];
  draftedAnswers: DraftedAnswer[];
  talkingPoints: string[];
  status: ApplicationStatus;
  appliedAt: string | null;
  updatedAt: string;
}

/** Collection 5: inbox_messages (doc ID = gmailMessageId) */
export interface InboxMessage {
  id: string;
  applicationId: string | null;
  companyGuess: string;
  sender: string;
  subject: string;
  snippet: string;
  bodyPreview: string;
  category: InboxCategory;
  otpCode: string | null;
  receivedAt: string;
  isRead: boolean;
}

export interface CareerDatabaseSnapshot {
  master_profile: MasterProfile | null;
  qa_memory: QaMemory[];
  jobs: JobRecord[];
  applications: ApplicationRecord[];
  inbox_messages: InboxMessage[];
}

export interface RadarFilters {
  eligibility: 'ALL' | EligibilityTag;
  minFitScore: number;
  status: 'ACTIVE' | 'ALL' | JobStatus;
  search: string;
}

export type PrimaryTab = 'radar' | 'cv-studio' | 'apply-sprint' | 'inbox';

export const EMPTY_MASTER_PROFILE: MasterProfile = {
  id: 'primary',
  fullName: '',
  email: '',
  phone: '',
  location: '',
  links: { linkedin: '', github: '', portfolio: '' },
  headline: '',
  summary: '',
  experience: [],
  projects: [],
  education: [],
  skills: [],
  targetRoles: [],
  targetRegions: [],
};
