import type { Metadata } from 'next';
import { Star } from 'lucide-react';
import BuildersCard from '@/components/builders/BuildersCard';
import { publicProjects } from '@/lib/builders-server';
import { getLang } from '@/lib/lang-server';
import { SITE_URL } from '@/lib/constants';
import { BUILDERS_COPY } from './copy';

export async function generateMetadata(): Promise<Metadata> {
  const c = BUILDERS_COPY[await getLang()];
  return {
    title: c.metaTitle,
    description: c.metaDescription,
    alternates: { canonical: `${SITE_URL}/builders` },
    openGraph: { title: c.metaTitle, description: c.metaDescription, url: `${SITE_URL}/builders`, siteName: 'Quanta Foundry', type: 'website' },
  };
}

// Pages change when staff publish, and a member can take their name off at any time.
export const dynamic = 'force-dynamic';

/** The public Q Builders page: published projects, Featured first. */
export default async function BuildersPage() {
  const lang = await getLang();
  const c = BUILDERS_COPY[lang];
  const projects = await publicProjects();
  const featured = projects.filter((p) => p.featured);
  const rest = projects.filter((p) => !p.featured);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0A1929] pb-20 pt-24 text-white">
      <div className="pointer-events-none absolute left-1/4 top-0 h-96 w-96 rounded-full bg-[#4A90E2]/5 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-[#D4AF37]/5 blur-[120px]" />
      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <header className="mb-14 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            ✦ {c.kicker}
          </div>
          <h1 className="mb-4 text-4xl font-bold tracking-tight sm:text-5xl">
            <span className="bg-gradient-to-r from-[#4A90E2] to-[#D4AF37] bg-clip-text text-transparent">{c.title}</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg leading-relaxed text-gray-400">{c.lead}</p>
        </header>

        {projects.length === 0 && (
          <div className="py-20 text-center" data-testid="builders-empty">
            <h2 className="mb-3 text-xl font-bold">{c.emptyTitle}</h2>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-gray-400">{c.emptyBody}</p>
          </div>
        )}

        {featured.length > 0 && (
          <section aria-labelledby="featured-title" className="mb-14">
            <h2 id="featured-title" className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#D4AF37]">
              <Star className="h-4 w-4" aria-hidden="true" />
              {c.featured}
            </h2>
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {featured.map((p) => (
                <BuildersCard key={p.slug} p={p} lang={lang} big />
              ))}
            </ul>
          </section>
        )}

        {rest.length > 0 && (
          <section aria-labelledby="all-title">
            {featured.length > 0 && (
              <h2 id="all-title" className="mb-5 text-sm font-semibold uppercase tracking-wider text-gray-400">
                {c.all}
              </h2>
            )}
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <BuildersCard key={p.slug} p={p} lang={lang} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
