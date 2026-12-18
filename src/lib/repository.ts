import type {
  ApplicationRecord,
  ApplicationStatus,
  CareerDatabaseSnapshot,
  InboxMessage,
  JobRecord,
  JobStatus,
  MasterProfile,
  QaMemory,
} from '../types/career';
import { makeDedupeKey } from './dedupe';

const STORAGE_KEY = 'ocean_career_os_firestore_v1';

type Listener = (snapshot: CareerDatabaseSnapshot) => void;

const EMPTY_DB: CareerDatabaseSnapshot = {
  master_profile: null,
  qa_memory: [],
  jobs: [],
  applications: [],
  inbox_messages: [],
};

function readStorage(): CareerDatabaseSnapshot {
  if (typeof window === 'undefined') return structuredClone(EMPTY_DB);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(EMPTY_DB);
    const parsed = JSON.parse(raw) as Partial<CareerDatabaseSnapshot>;
    return {
      master_profile: parsed.master_profile ?? null,
      qa_memory: Array.isArray(parsed.qa_memory) ? parsed.qa_memory : [],
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      inbox_messages: Array.isArray(parsed.inbox_messages) ? parsed.inbox_messages : [],
    };
  } catch {
    return structuredClone(EMPTY_DB);
  }
}

function writeStorage(snapshot: CareerDatabaseSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota issues silently while keeping in-memory state consistent
  }
}

/**
 * 5-collection repository matching the exact Ocean Career OS Firestore schema:
 * - master_profile (doc ID: "primary")
 * - qa_memory (auto IDs)
 * - jobs (doc ID: slugify(company) + "__" + slugify(title))
 * - applications (doc ID: same dedupe key as jobs)
 * - inbox_messages (doc ID: gmailMessageId)
 */
class LocalCareerRepository {
  private state: CareerDatabaseSnapshot = readStorage();
  private listeners = new Set<Listener>();

  getSnapshot(): CareerDatabaseSnapshot {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private commit(next: CareerDatabaseSnapshot): void {
    this.state = next;
    writeStorage(next);
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  // 1. master_profile (doc ID: "primary")
  saveMasterProfile(profile: MasterProfile): MasterProfile {
    const record: MasterProfile = {
      ...profile,
      id: 'primary',
      updatedAt: new Date().toISOString(),
    };
    this.commit({ ...this.state, master_profile: record });
    return record;
  }

  // 2. qa_memory
  upsertQaMemory(entry: Omit<QaMemory, 'id' | 'updatedAt'> & { id?: string }): QaMemory {
    const now = new Date().toISOString();
    const existingById = entry.id ? this.state.qa_memory.find((q) => q.id === entry.id) : undefined;
    const existingByKey = this.state.qa_memory.find(
      (q) => q.key.toLowerCase() === entry.key.trim().toLowerCase(),
    );
    const id = existingById?.id ?? existingByKey?.id ?? `qa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const record: QaMemory = {
      id,
      key: entry.key.trim(),
      questionPattern: entry.questionPattern.trim(),
      answer: entry.answer.trim(),
      updatedAt: now,
    };

    const next = [
      ...this.state.qa_memory.filter((q) => q.id !== id),
      record,
    ];
    this.commit({ ...this.state, qa_memory: next });
    return record;
  }

  mergeQaMemoryBatch(entries: Array<Omit<QaMemory, 'id' | 'updatedAt'>>): void {
    if (entries.length === 0) return;
    const now = new Date().toISOString();
    const byKey = new Map<string, QaMemory>();
    for (const item of this.state.qa_memory) {
      byKey.set(item.key.toLowerCase(), item);
    }
    for (const entry of entries) {
      const cleanKey = entry.key.trim();
      if (!cleanKey || !entry.answer.trim()) continue;
      const prev = byKey.get(cleanKey.toLowerCase());
      byKey.set(cleanKey.toLowerCase(), {
        id: prev?.id ?? `qa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        key: cleanKey,
        questionPattern: entry.questionPattern.trim() || prev?.questionPattern || cleanKey,
        answer: entry.answer.trim(),
        updatedAt: now,
      });
    }
    this.commit({ ...this.state, qa_memory: Array.from(byKey.values()) });
  }

  deleteQaMemory(id: string): void {
    this.commit({
      ...this.state,
      qa_memory: this.state.qa_memory.filter((q) => q.id !== id),
    });
  }

  // 3. jobs (deterministic dedupe key)
  upsertJob(job: Omit<JobRecord, 'id'> & { id?: string }): { job: JobRecord; existed: boolean } {
    const id = makeDedupeKey(job.company, job.title);
    const existing = this.state.jobs.find((j) => j.id === id);
    const record: JobRecord = {
      ...job,
      id,
      createdAt: existing?.createdAt ?? job.createdAt ?? new Date().toISOString(),
    };
    const next = [...this.state.jobs.filter((j) => j.id !== id), record];
    this.commit({ ...this.state, jobs: next });
    return { job: record, existed: Boolean(existing) };
  }

  insertJobsIfMissing(jobs: JobRecord[]): number {
    const existingIds = new Set(this.state.jobs.map((j) => j.id));
    const toAdd: JobRecord[] = [];
    for (const job of jobs) {
      const id = makeDedupeKey(job.company, job.title);
      if (!existingIds.has(id)) {
        existingIds.add(id);
        toAdd.push({ ...job, id });
      }
    }
    if (toAdd.length === 0) return 0;
    this.commit({ ...this.state, jobs: [...this.state.jobs, ...toAdd] });
    return toAdd.length;
  }

  updateJobStatus(jobId: string, status: JobStatus): void {
    this.commit({
      ...this.state,
      jobs: this.state.jobs.map((j) => (j.id === jobId ? { ...j, status } : j)),
    });
  }

  deleteJob(jobId: string): void {
    this.commit({
      ...this.state,
      jobs: this.state.jobs.filter((j) => j.id !== jobId),
    });
  }

  // 4. applications (same dedupe key as jobs — prevents double applying)
  saveApplication(app: Omit<ApplicationRecord, 'id' | 'updatedAt'> & { id?: string }): ApplicationRecord {
    const id = makeDedupeKey(app.company, app.title);
    const existing = this.state.applications.find((a) => a.id === id);
    const now = new Date().toISOString();
    const record: ApplicationRecord = {
      ...app,
      id,
      jobId: id,
      appliedAt: app.appliedAt ?? existing?.appliedAt ?? null,
      updatedAt: now,
    };
    const nextApps = [...this.state.applications.filter((a) => a.id !== id), record];
    const nextJobs = this.state.jobs.map((j) =>
      j.id === id && j.status === 'NEW' ? { ...j, status: 'QUEUED' as const } : j,
    );
    this.commit({ ...this.state, applications: nextApps, jobs: nextJobs });
    return record;
  }

  updateApplicationStatus(applicationId: string, status: ApplicationStatus): void {
    const now = new Date().toISOString();
    this.commit({
      ...this.state,
      applications: this.state.applications.map((a) => {
        if (a.id !== applicationId) return a;
        const appliedAt =
          status === 'APPLIED' && !a.appliedAt ? now : a.appliedAt;
        return { ...a, status, appliedAt, updatedAt: now };
      }),
    });
  }

  updateApplicationFields(
    applicationId: string,
    patch: Partial<Pick<ApplicationRecord, 'cvTemplateRegion' | 'draftedAnswers' | 'talkingPoints' | 'tailoredCvJson' | 'factCheckPassed' | 'factCheckFlags'>>,
  ): void {
    const now = new Date().toISOString();
    this.commit({
      ...this.state,
      applications: this.state.applications.map((a) =>
        a.id === applicationId ? { ...a, ...patch, updatedAt: now } : a,
      ),
    });
  }

  deleteApplication(applicationId: string): void {
    this.commit({
      ...this.state,
      applications: this.state.applications.filter((a) => a.id !== applicationId),
    });
  }

  // 5. inbox_messages (doc ID = gmailMessageId)
  upsertInboxMessage(msg: InboxMessage): InboxMessage {
    const next = [...this.state.inbox_messages.filter((m) => m.id !== msg.id), msg];
    this.commit({ ...this.state, inbox_messages: next });
    return msg;
  }

  markInboxRead(messageId: string, isRead: boolean): void {
    this.commit({
      ...this.state,
      inbox_messages: this.state.inbox_messages.map((m) =>
        m.id === messageId ? { ...m, isRead } : m,
      ),
    });
  }

  linkInboxToApplication(messageId: string, applicationId: string | null): void {
    this.commit({
      ...this.state,
      inbox_messages: this.state.inbox_messages.map((m) =>
        m.id === messageId ? { ...m, applicationId } : m,
      ),
    });
  }

  clearAll(): void {
    this.commit(structuredClone(EMPTY_DB));
  }
}

export const careerRepo = new LocalCareerRepository();
