'use client';

import type { ReactNode } from 'react';
import { Award, BadgeCheck, Linkedin, MapPin, CalendarClock } from 'lucide-react';
import { useTranslation, useTx } from '@/lib/i18n';
import { awardLabel } from '@/lib/certificates';
import type { TalentView } from '@/lib/partners-server';
import { usePartnerLabels } from './labels';

/** A student open to opportunities, as partners see them (also the student's preview). */
export default function TalentCard({ t, children }: { t: TalentView; children?: ReactNode }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const labels = usePartnerLabels();
  return (
    <article id={`student-${t.userId}`} className="flex h-full flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5" data-testid="talent-card" data-name={t.name}>
      <div>
        <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-50">
          {t.name}
          {t.linkedinUrl && (
            <a href={t.linkedinUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-[#4A90E2] hover:text-white" aria-label={tx('{name} on LinkedIn', { name: t.name })}>
              <Linkedin className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </h3>
        {t.headline && <p className="text-sm text-slate-300">{t.headline}</p>}
      </div>
      {t.lookingFor.length > 0 && (
        <p className="flex flex-wrap gap-1.5" data-testid="looking-for">
          {t.lookingFor.map((k) => (
            <span key={k} className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-200">
              {labels.lookingFor[k] ?? k}
            </span>
          ))}
        </p>
      )}
      {(t.availability || t.location || t.workMode) && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
          {t.availability && (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              {t.availability}
            </span>
          )}
          {(t.location || t.workMode) && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {[t.location, labels.workMode[t.workMode]].filter(Boolean).join(' · ')}
            </span>
          )}
        </p>
      )}
      {t.skills.length > 0 && (
        <p className="flex flex-wrap gap-1.5">
          {t.skills.map((s) => (
            <span key={s} className="rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-300">
              {s}
            </span>
          ))}
        </p>
      )}
      {t.projects.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{tx('Projects')}</p>
          <ul className="mt-1 space-y-1 text-sm">
            {t.projects.map((p) => (
              <li key={p.slug}>
                <a href={`/builders/${p.slug}`} target="_blank" rel="noopener noreferrer" className="font-medium text-slate-100 underline-offset-2 hover:underline">
                  {p.title}
                </a>
                <span className="text-xs text-slate-500">
                  {' '}
                  · {p.course} {p.year}
                </span>
                {p.awards.map((k) => (
                  <span key={k} className="ml-1.5 inline-flex items-center gap-0.5 text-xs font-semibold text-amber-300">
                    <Award className="h-3 w-3" aria-hidden="true" />
                    {awardLabel(k, lang)}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      )}
      {t.certificates.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{tx('Verified certificates')}</p>
          <ul className="mt-1 space-y-1 text-sm">
            {t.certificates.map((c) => (
              <li key={c.code}>
                <a href={`/certificates/${c.code}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-emerald-300 hover:underline">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {c.kind === 'course' ? c.courseName : c.projectTitle}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {children && <div className="mt-auto pt-2">{children}</div>}
    </article>
  );
}
