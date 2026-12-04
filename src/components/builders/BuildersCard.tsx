import Link from 'next/link';
import { Award } from 'lucide-react';
import { awardLabel } from '@/lib/certificates';
import type { PublicProject } from '@/lib/builders-server';
import { BUILDERS_COPY } from '@/app/builders/copy';

/** A published Q Builders project as a card (Q Builders page and Projects page). */
export default function BuildersCard({ p, lang, big = false }: { p: PublicProject; lang: 'en' | 'fr'; big?: boolean }) {
  const c = BUILDERS_COPY[lang];
  const img = p.project.images.length > 0 ? `/api/builders/${p.slug}/image/1` : null;
  return (
    <li data-testid="builders-card" data-featured={p.featured ? 'yes' : 'no'}>
      <Link
        href={`/builders/${p.slug}`}
        className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-white/[0.03] transition-all duration-300 hover:bg-white/[0.06] ${
          p.featured ? 'border-[#D4AF37]/30 hover:border-[#D4AF37]/60' : 'border-white/[0.07] hover:border-[#4A90E2]/30'
        }`}
      >
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt="" className={`w-full object-cover ${big ? 'h-56' : 'h-40'}`} loading="lazy" />
        )}
        <div className="flex flex-1 flex-col p-6">
          {p.awards.length > 0 && (
            <p className="mb-2 flex flex-wrap gap-1.5" data-testid="card-awards">
              {p.awards.map((k) => (
                <span key={k} className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 text-xs font-semibold text-[#D4AF37]">
                  <Award className="h-3 w-3" aria-hidden="true" />
                  {awardLabel(k, lang)}
                </span>
              ))}
            </p>
          )}
          <h3 className={`font-bold text-white group-hover:text-[#4A90E2] ${big ? 'text-2xl' : 'text-lg'}`}>{p.project.title}</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-400">{p.project.pitch}</p>
          {p.project.tags.length > 0 && (
            <p className="mt-4 flex flex-wrap gap-1.5">
              {p.project.tags.slice(0, 5).map((t) => (
                <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-gray-300">
                  {t}
                </span>
              ))}
            </p>
          )}
          <p className="mt-4 text-xs text-gray-500">
            {p.credits.length > 0 ? p.credits.map((x) => x.name).join(', ') : c.team(p.project.teamSize)} · {p.project.course} · {p.project.year}
          </p>
        </div>
      </Link>
    </li>
  );
}
