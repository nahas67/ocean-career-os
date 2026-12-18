import type { CvTemplateRegion, TailoredCv } from '../types/career';

interface CvPreviewProps {
  cv: TailoredCv;
  region: CvTemplateRegion;
}

function cleanLinkDisplay(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
}

export function CvPreview({ cv, region }: CvPreviewProps) {
  const isUs = region === 'US_STARTUP';
  const primaryContact = [cv.location, cv.email, cv.phone].filter(Boolean);
  const profileLinks = [
    cv.links.linkedin ? cleanLinkDisplay(cv.links.linkedin) : '',
    cv.links.github ? cleanLinkDisplay(cv.links.github) : '',
    cv.links.portfolio ? cleanLinkDisplay(cv.links.portfolio) : '',
  ].filter(Boolean);

  const isEmpty =
    !cv.fullName.trim() &&
    cv.experience.length === 0 &&
    cv.projects.length === 0 &&
    cv.skills.length === 0;

  return (
    <div
      id="cv-print-sheet"
      data-testid="cv-preview-sheet"
      data-region={region}
      className={`mx-auto w-full max-w-[794px] bg-white text-slate-900 shadow-lg border border-slate-700/40 ${
        isUs ? 'p-8 sm:p-10 text-[11px] leading-[1.42]' : 'p-9 sm:p-12 text-[11.5px] leading-[1.52]'
      }`}
      style={{ minHeight: '920px' }}
    >
      {isEmpty ? (
        <div className="flex h-[700px] flex-col items-center justify-center text-center text-slate-500">
          <p className="text-sm font-semibold text-slate-700">Live ATS-Safe CV Preview</p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Fill in your Master Profile, run AI Intake, or select a queued application to preview a clean selectable resume ready for A4 print-to-PDF.
          </p>
        </div>
      ) : (
        <div className={isUs ? 'space-y-4' : 'space-y-5'}>
          {/* Header */}
          <header
            className={
              isUs
                ? 'border-b border-slate-900 pb-2.5 text-center'
                : 'border-b-2 border-slate-800 pb-3 text-left'
            }
          >
            <h1
              className={`font-sans font-bold tracking-tight text-slate-950 ${
                isUs ? 'text-[22px] leading-tight' : 'text-[24px] leading-tight'
              }`}
            >
              {cv.fullName || 'Your Name'}
            </h1>
            {cv.headline && (
              <p
                className={`mt-0.5 font-medium text-slate-700 ${
                  isUs ? 'text-[11.5px]' : 'text-[12.5px]'
                }`}
              >
                {cv.headline}
              </p>
            )}
            {(primaryContact.length > 0 || profileLinks.length > 0) && (
              <div className={`mt-1.5 space-y-0.5 text-[10px] text-slate-600 ${isUs ? 'text-center' : 'text-left'}`}>
                {primaryContact.length > 0 && <p>{primaryContact.join('  ·  ')}</p>}
                {profileLinks.length > 0 && <p>{profileLinks.join('  ·  ')}</p>}
              </div>
            )}
          </header>

          {/* Summary */}
          {cv.summary.trim() && (
            <section>
              <h2 className="mb-1 border-b border-slate-300 pb-0.5 font-sans text-[10.5px] font-bold tracking-wider text-slate-900 uppercase">
                {isUs ? 'Summary' : 'Professional Profile'}
              </h2>
              <p className="text-slate-800">{cv.summary}</p>
            </section>
          )}

          {/* International Standard puts Core Skills higher before experience */}
          {!isUs && cv.skills.length > 0 && (
            <section>
              <h2 className="mb-1 border-b border-slate-300 pb-0.5 font-sans text-[10.5px] font-bold tracking-wider text-slate-900 uppercase">
                Core Competencies
              </h2>
              <p className="text-slate-800">{cv.skills.join(' · ')}</p>
            </section>
          )}

          {/* Experience */}
          {cv.experience.length > 0 && (
            <section>
              <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 font-sans text-[10.5px] font-bold tracking-wider text-slate-900 uppercase">
                Experience
              </h2>
              <div className={isUs ? 'space-y-3' : 'space-y-3.5'}>
                {cv.experience.map((exp, idx) => (
                  <div key={`${exp.company}-${exp.role}-${idx}`}>
                    <div className="flex items-baseline justify-between gap-4">
                      <div className="font-semibold text-slate-950">
                        <span>{exp.role}</span>
                        {exp.company && (
                          <span className="font-normal text-slate-700"> — {exp.company}</span>
                        )}
                      </div>
                      <div className="shrink-0 font-mono text-[9.5px] text-slate-600 tabular-nums">
                        {exp.startDate}
                        {exp.startDate || exp.endDate ? ' – ' : ''}
                        {exp.endDate}
                      </div>
                    </div>
                    {exp.location && (
                      <div className="text-[10px] text-slate-600">{exp.location}</div>
                    )}
                    {exp.bullets.filter((b) => b.trim()).length > 0 && (
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-800">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((bullet, bIdx) => (
                            <li key={bIdx}>{bullet}</li>
                          ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Projects */}
          {cv.projects.length > 0 && (
            <section>
              <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 font-sans text-[10.5px] font-bold tracking-wider text-slate-900 uppercase">
                Projects
              </h2>
              <div className="space-y-2">
                {cv.projects.map((proj, idx) => (
                  <div key={`${proj.name}-${idx}`}>
                    <div className="flex items-baseline justify-between gap-4">
                      <div className="font-semibold text-slate-950">
                        <span>{proj.name}</span>
                        {proj.techStack.length > 0 && (
                          <span className="font-normal text-slate-600">
                            {' '}
                            ({proj.techStack.join(', ')})
                          </span>
                        )}
                      </div>
                      {proj.url && (
                        <span className="shrink-0 text-[9.5px] text-slate-600">
                          {cleanLinkDisplay(proj.url)}
                        </span>
                      )}
                    </div>
                    {proj.bullets.filter((b) => b.trim()).length > 0 && (
                      <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-slate-800">
                        {proj.bullets
                          .filter((b) => b.trim())
                          .map((bullet, bIdx) => (
                            <li key={bIdx}>{bullet}</li>
                          ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Education */}
          {cv.education.length > 0 && (
            <section>
              <h2 className="mb-1.5 border-b border-slate-300 pb-0.5 font-sans text-[10.5px] font-bold tracking-wider text-slate-900 uppercase">
                Education
              </h2>
              <div className="space-y-1.5">
                {cv.education.map((ed, idx) => (
                  <div
                    key={`${ed.institution}-${idx}`}
                    className="flex items-baseline justify-between gap-4"
                  >
                    <div>
                      <span className="font-semibold text-slate-950">{ed.institution}</span>
                      {ed.degree && <span className="text-slate-700"> — {ed.degree}</span>}
                    </div>
                    <div className="shrink-0 font-mono text-[9.5px] text-slate-600 tabular-nums">
                      {ed.startDate}
                      {ed.startDate || ed.endDate ? ' – ' : ''}
                      {ed.endDate}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* US Startup puts compact Skills at bottom */}
          {isUs && cv.skills.length > 0 && (
            <section>
              <h2 className="mb-1 border-b border-slate-300 pb-0.5 font-sans text-[10.5px] font-bold tracking-wider text-slate-900 uppercase">
                Skills
              </h2>
              <p className="text-slate-800">{cv.skills.join(', ')}</p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
