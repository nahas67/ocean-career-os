import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  EducationItem,
  ExperienceItem,
  MasterProfile,
  ProjectItem,
  QaMemory,
} from '../types/career';

interface ProfileEditorProps {
  draft: MasterProfile;
  qaMemory: QaMemory[];
  savedNotice: boolean;
  onChangeDraft: (next: MasterProfile) => void;
  onSaveProfile: () => void;
  onLoadSampleProfile: () => void;
  onUpsertQa: (entry: { key: string; questionPattern: string; answer: string }) => void;
  onDeleteQa: (id: string) => void;
}

const inputCls =
  'w-full rounded-md border border-slate-800 bg-[#090d16] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none';
const labelCls = 'block text-[11px] font-medium text-slate-400 mb-1';

export function ProfileEditor({
  draft,
  qaMemory,
  savedNotice,
  onChangeDraft,
  onSaveProfile,
  onLoadSampleProfile,
  onUpsertQa,
  onDeleteQa,
}: ProfileEditorProps) {
  const [qaKey, setQaKey] = useState('');
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaAnswer, setQaAnswer] = useState('');

  const isEmpty = !draft.fullName.trim() && draft.experience.length === 0;

  function updateExperience(index: number, patch: Partial<ExperienceItem>) {
    const next = draft.experience.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChangeDraft({ ...draft, experience: next });
  }

  function addExperience() {
    onChangeDraft({
      ...draft,
      experience: [
        ...draft.experience,
        { company: '', role: '', startDate: '', endDate: '', location: '', bullets: [''], verifiedMetrics: [] },
      ],
    });
  }

  function removeExperience(index: number) {
    onChangeDraft({
      ...draft,
      experience: draft.experience.filter((_, i) => i !== index),
    });
  }

  function updateProject(index: number, patch: Partial<ProjectItem>) {
    const next = draft.projects.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChangeDraft({ ...draft, projects: next });
  }

  function addProject() {
    onChangeDraft({
      ...draft,
      projects: [...draft.projects, { name: '', techStack: [], url: '', bullets: [''], verifiedMetrics: [] }],
    });
  }

  function removeProject(index: number) {
    onChangeDraft({
      ...draft,
      projects: draft.projects.filter((_, i) => i !== index),
    });
  }

  function updateEducation(index: number, patch: Partial<EducationItem>) {
    const next = draft.education.map((item, i) => (i === index ? { ...item, ...patch } : item));
    onChangeDraft({ ...draft, education: next });
  }

  function addEducation() {
    onChangeDraft({
      ...draft,
      education: [...draft.education, { institution: '', degree: '', startDate: '', endDate: '' }],
    });
  }

  function removeEducation(index: number) {
    onChangeDraft({
      ...draft,
      education: draft.education.filter((_, i) => i !== index),
    });
  }

  function handleAddQa() {
    if (!qaKey.trim() || !qaAnswer.trim()) return;
    onUpsertQa({
      key: qaKey.trim(),
      questionPattern: qaQuestion.trim() || qaKey.trim(),
      answer: qaAnswer.trim(),
    });
    setQaKey('');
    setQaQuestion('');
    setQaAnswer('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-400">
          {savedNotice ? (
            <span className="text-emerald-400 font-medium">Master profile saved</span>
          ) : (
            <span>Source of truth used by the fact-check gate</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isEmpty && (
            <button
              type="button"
              onClick={onLoadSampleProfile}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              Load Sample Profile
            </button>
          )}
          <button
            type="button"
            onClick={onSaveProfile}
            className="rounded-md bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
          >
            Save Profile
          </button>
        </div>
      </div>

      {/* Identity */}
      <section className="space-y-3 border-t border-slate-800/80 pt-4">
        <h3 className="text-xs font-semibold text-slate-200">Identity & Links</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="mp-name" className={labelCls}>Full Name</label>
            <input
              id="mp-name"
              value={draft.fullName}
              onChange={(e) => onChangeDraft({ ...draft, fullName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="mp-location" className={labelCls}>Location</label>
            <input
              id="mp-location"
              value={draft.location}
              onChange={(e) => onChangeDraft({ ...draft, location: e.target.value })}
              placeholder="City, Country"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="mp-email" className={labelCls}>Email</label>
            <input
              id="mp-email"
              type="email"
              value={draft.email}
              onChange={(e) => onChangeDraft({ ...draft, email: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="mp-phone" className={labelCls}>Phone</label>
            <input
              id="mp-phone"
              value={draft.phone}
              onChange={(e) => onChangeDraft({ ...draft, phone: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="mp-linkedin" className={labelCls}>LinkedIn URL</label>
            <input
              id="mp-linkedin"
              value={draft.links.linkedin}
              onChange={(e) =>
                onChangeDraft({ ...draft, links: { ...draft.links, linkedin: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="mp-github" className={labelCls}>GitHub URL</label>
            <input
              id="mp-github"
              value={draft.links.github}
              onChange={(e) =>
                onChangeDraft({ ...draft, links: { ...draft.links, github: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="mp-portfolio" className={labelCls}>Portfolio URL</label>
            <input
              id="mp-portfolio"
              value={draft.links.portfolio}
              onChange={(e) =>
                onChangeDraft({ ...draft, links: { ...draft.links, portfolio: e.target.value } })
              }
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* Headline & Summary */}
      <section className="space-y-3 border-t border-slate-800/80 pt-4">
        <h3 className="text-xs font-semibold text-slate-200">Positioning</h3>
        <div>
          <label htmlFor="mp-headline" className={labelCls}>Headline</label>
          <input
            id="mp-headline"
            value={draft.headline}
            onChange={(e) => onChangeDraft({ ...draft, headline: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="mp-summary" className={labelCls}>Summary</label>
          <textarea
            id="mp-summary"
            rows={3}
            value={draft.summary}
            onChange={(e) => onChangeDraft({ ...draft, summary: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="mp-skills" className={labelCls}>Skills (comma-separated)</label>
          <input
            id="mp-skills"
            value={draft.skills.join(', ')}
            onChange={(e) =>
              onChangeDraft({
                ...draft,
                skills: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="TypeScript, React, Node.js, PostgreSQL"
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="mp-roles" className={labelCls}>Target Roles (comma-separated)</label>
            <input
              id="mp-roles"
              value={draft.targetRoles.join(', ')}
              onChange={(e) =>
                onChangeDraft({
                  ...draft,
                  targetRoles: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="mp-regions" className={labelCls}>Target Regions (comma-separated)</label>
            <input
              id="mp-regions"
              value={draft.targetRegions.join(', ')}
              onChange={(e) =>
                onChangeDraft({
                  ...draft,
                  targetRegions: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                })
              }
              placeholder="Global Remote, New Zealand, EU"
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* Experience */}
      <section className="space-y-3 border-t border-slate-800/80 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-200">Experience</h3>
          <button
            type="button"
            onClick={addExperience}
            className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add role</span>
          </button>
        </div>
        <div className="divide-y divide-slate-800/70">
          {draft.experience.map((exp, idx) => (
            <div key={idx} className="space-y-2.5 py-3 first:pt-0">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Role {idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeExperience(idx)}
                  aria-label={`Remove role ${idx + 1}`}
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  aria-label={`Company ${idx + 1}`}
                  placeholder="Company"
                  value={exp.company}
                  onChange={(e) => updateExperience(idx, { company: e.target.value })}
                  className={inputCls}
                />
                <input
                  aria-label={`Role title ${idx + 1}`}
                  placeholder="Role title"
                  value={exp.role}
                  onChange={(e) => updateExperience(idx, { role: e.target.value })}
                  className={inputCls}
                />
                <input
                  aria-label={`Start date ${idx + 1}`}
                  placeholder="Start (e.g. Mar 2023)"
                  value={exp.startDate}
                  onChange={(e) => updateExperience(idx, { startDate: e.target.value })}
                  className={inputCls}
                />
                <input
                  aria-label={`End date ${idx + 1}`}
                  placeholder="End (e.g. Present)"
                  value={exp.endDate}
                  onChange={(e) => updateExperience(idx, { endDate: e.target.value })}
                  className={inputCls}
                />
              </div>
              <input
                aria-label={`Location ${idx + 1}`}
                placeholder="Location"
                value={exp.location}
                onChange={(e) => updateExperience(idx, { location: e.target.value })}
                className={inputCls}
              />
              <textarea
                aria-label={`Bullets ${idx + 1}`}
                rows={3}
                placeholder="One achievement bullet per line"
                value={exp.bullets.join('\n')}
                onChange={(e) => updateExperience(idx, { bullets: e.target.value.split('\n') })}
                className={inputCls}
              />
              <input
                aria-label={`Verified metrics ${idx + 1}`}
                placeholder="Verified metrics (comma-separated, e.g. 42%, 18,000)"
                value={exp.verifiedMetrics.join(', ')}
                onChange={(e) =>
                  updateExperience(idx, {
                    verifiedMetrics: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                className={inputCls}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section className="space-y-3 border-t border-slate-800/80 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-200">Projects</h3>
          <button
            type="button"
            onClick={addProject}
            className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add project</span>
          </button>
        </div>
        <div className="divide-y divide-slate-800/70">
          {draft.projects.map((proj, idx) => (
            <div key={idx} className="space-y-2 py-3 first:pt-0">
              <div className="flex items-center justify-between gap-2">
                <input
                  aria-label={`Project name ${idx + 1}`}
                  placeholder="Project name"
                  value={proj.name}
                  onChange={(e) => updateProject(idx, { name: e.target.value })}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => removeProject(idx)}
                  aria-label={`Remove project ${idx + 1}`}
                  className="text-slate-500 hover:text-rose-400 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  aria-label={`Project tech stack ${idx + 1}`}
                  placeholder="Tech stack (comma-separated)"
                  value={proj.techStack.join(', ')}
                  onChange={(e) =>
                    updateProject(idx, {
                      techStack: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className={inputCls}
                />
                <input
                  aria-label={`Project URL ${idx + 1}`}
                  placeholder="URL"
                  value={proj.url}
                  onChange={(e) => updateProject(idx, { url: e.target.value })}
                  className={inputCls}
                />
              </div>
              <textarea
                aria-label={`Project bullets ${idx + 1}`}
                rows={2}
                placeholder="One bullet per line"
                value={proj.bullets.join('\n')}
                onChange={(e) => updateProject(idx, { bullets: e.target.value.split('\n') })}
                className={inputCls}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Education */}
      <section className="space-y-3 border-t border-slate-800/80 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-200">Education</h3>
          <button
            type="button"
            onClick={addEducation}
            className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add education</span>
          </button>
        </div>
        <div className="space-y-2.5">
          {draft.education.map((ed, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <input
                aria-label={`Institution ${idx + 1}`}
                placeholder="Institution"
                value={ed.institution}
                onChange={(e) => updateEducation(idx, { institution: e.target.value })}
                className={`${inputCls} col-span-5`}
              />
              <input
                aria-label={`Degree ${idx + 1}`}
                placeholder="Degree"
                value={ed.degree}
                onChange={(e) => updateEducation(idx, { degree: e.target.value })}
                className={`${inputCls} col-span-4`}
              />
              <input
                aria-label={`Education end ${idx + 1}`}
                placeholder="Year"
                value={ed.endDate}
                onChange={(e) => updateEducation(idx, { endDate: e.target.value })}
                className={`${inputCls} col-span-2`}
              />
              <button
                type="button"
                onClick={() => removeEducation(idx)}
                aria-label={`Remove education ${idx + 1}`}
                className="col-span-1 flex justify-center text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* QA Memory */}
      <section className="space-y-3 border-t border-slate-800/80 pt-4">
        <h3 className="text-xs font-semibold text-slate-200">
          QA Memory ({qaMemory.length})
        </h3>
        {qaMemory.length > 0 && (
          <div className="divide-y divide-slate-800/60">
            {qaMemory.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 py-2">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-cyan-300">{item.key}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{item.answer}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteQa(item.id)}
                  aria-label={`Delete QA ${item.key}`}
                  className="text-slate-500 hover:text-rose-400 shrink-0 mt-0.5"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <input
              aria-label="QA key"
              placeholder="Key (e.g. notice_period)"
              value={qaKey}
              onChange={(e) => setQaKey(e.target.value)}
              className={inputCls}
            />
            <input
              aria-label="QA question pattern"
              placeholder="Question pattern"
              value={qaQuestion}
              onChange={(e) => setQaQuestion(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex gap-2">
            <input
              aria-label="QA answer"
              placeholder="Reusable factual answer..."
              value={qaAnswer}
              onChange={(e) => setQaAnswer(e.target.value)}
              className={inputCls}
            />
            <button
              type="button"
              onClick={handleAddQa}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Add Q&A
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
