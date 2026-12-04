import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Award, ExternalLink, Linkedin, Star } from 'lucide-react';
import { awardLabel } from '@/lib/certificates';
import { publicProject } from '@/lib/builders-server';
import { BUILDERS_NAME, linkedInShareUrl } from '@/lib/builders';
import { getLang } from '@/lib/lang-server';
import { SITE_URL } from '@/lib/constants';
import ShareButtons from '@/components/builders/ShareButtons';
import { BUILDERS_COPY } from '../copy';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const c = BUILDERS_COPY[await getLang()];
  const p = await publicProject(slug);
  if (!p) return { title: c.notFound, robots: { index: false } };
  const url = `${SITE_URL}/builders/${p.slug}`;
  const title = `${p.project.title} · ${BUILDERS_NAME}`;
  return {
    title,
    description: p.project.pitch,
    alternates: { canonical: url },
    openGraph: { title, description: p.project.pitch, url, siteName: 'Quanta Foundry', type: 'article' },
    twitter: { card: 'summary_large_image', title, description: p.project.pitch },
  };
}

export const dynamic = 'force-dynamic';

/** One published project page. */
export default async function BuildersProjectPage({ params }: Params) {
  const { slug } = await params;
  const lang = await getLang();
  const c = BUILDERS_COPY[lang];
  const p = await publicProject(slug);
  if (!p) notFound();
  const { project } = p;
  const pageUrl = `${SITE_URL}/builders/${p.slug}`;
  const links = [
    [c.demo, project.demoUrl],
    [c.live, project.liveUrl],
    [c.code, project.repoUrl],
  ].filter(([, u]) => u);
  const published = new Date(p.publishedAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0A1929] pb-20 pt-24 text-white">
      <div className="pointer-events-none absolute right-1/4 top-0 h-96 w-96 rounded-full bg-[#4A90E2]/5 blur-[120px]" />
      <article className="relative z-10 mx-auto max-w-4xl px-6" data-testid="builders-project">
        <Link href="/builders" className="text-sm text-gray-400 hover:text-[#4A90E2]">
          {c.back}
        </Link>

        <header className="mt-6 space-y-4">
          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            <span>✦ {BUILDERS_NAME}</span>
            {p.featured && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2 py-0.5 normal-case tracking-normal" data-testid="featured-badge">
                <Star className="h-3 w-3" aria-hidden="true" />
                {c.featured}
              </span>
            )}
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{project.title}</h1>
          {p.awards.length > 0 && (
            <ul className="flex flex-wrap gap-2" data-testid="project-awards">
              {p.awards.map((k) => (
                <li key={k} className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-1 text-sm font-semibold text-[#D4AF37]">
                  <Award className="h-4 w-4" aria-hidden="true" />
                  {awardLabel(k, lang)} · {project.course} {project.year}
                </li>
              ))}
            </ul>
          )}
          <p className="text-lg leading-relaxed text-gray-300 sm:text-xl">{project.pitch}</p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <ShareButtons shareUrl={linkedInShareUrl(pageUrl)} pageUrl={pageUrl} labels={{ share: c.share, copy: c.copy, copied: c.copied }} />
          </div>
        </header>

        {project.images.length > 0 && (
          <div className={`mt-10 grid gap-4 ${project.images.length > 1 ? 'sm:grid-cols-2' : ''}`}>
            {project.images.map((img, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={img.pathname}
                src={`/api/builders/${p.slug}/image/${i + 1}`}
                alt={c.image(i + 1, project.title)}
                className={`w-full rounded-2xl border border-white/10 bg-white/5 object-contain ${i === 0 && project.images.length === 3 ? 'sm:col-span-2' : ''}`}
                data-testid="project-image"
              />
            ))}
          </div>
        )}

        <div className="mt-10 grid gap-10 md:grid-cols-[1fr_16rem]">
          <section aria-labelledby="about-title">
            <h2 id="about-title" className="mb-3 text-sm font-semibold uppercase tracking-wider text-gray-400">
              {c.about}
            </h2>
            <p className="whitespace-pre-wrap leading-relaxed text-gray-200">{project.problem}</p>
            {project.tags.length > 0 && (
              <p className="mt-6 flex flex-wrap gap-1.5">
                {project.tags.map((t) => (
                  <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-gray-300">
                    {t}
                  </span>
                ))}
              </p>
            )}
          </section>

          <aside className="space-y-6 text-sm">
            <div>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">{c.builtBy}</h2>
              <ul className="space-y-1.5" data-testid="credits">
                {p.credits.map((m) => (
                  <li key={m.name + m.linkedinUrl} className="flex items-center gap-2 text-gray-100">
                    {m.name}
                    {m.linkedinUrl && (
                      <a href={m.linkedinUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-[#4A90E2] hover:text-white" aria-label={c.linkedin(m.name)}>
                        <Linkedin className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs text-gray-500">{c.team(project.teamSize)}</p>
            </div>
            {links.length > 0 && (
              <div>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">{c.links}</h2>
                <ul className="space-y-1.5">
                  {links.map(([label, url]) => (
                    <li key={label}>
                      <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-[#4A90E2] hover:text-white">
                        {label}
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">{c.course}</h2>
              <p className="text-gray-200">{project.course}</p>
              <p className="text-xs text-gray-500">{published}</p>
            </div>
            <p className="border-t border-white/5 pt-4 text-xs text-gray-500">{c.reviewed}</p>
          </aside>
        </div>
      </article>
    </div>
  );
}
