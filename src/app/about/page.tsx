import type { Metadata } from 'next';
import { Award } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { founderByLang } from '@/data/team';
import { getLang } from '@/lib/lang-server';
import Image from 'next/image';

const COPY = {
  en: {
    metaTitle: 'About',
    metaDescription: "Learn about Quanta Foundry's mission to bridge academia and industry through applied AI, quantitative finance, and project-based learning.",
    title: 'About Quanta Foundry',
    lead: 'An independent applied research and project-based learning community exploring AI, quantitative finance, neuroscience and markets, and emerging deep-tech methods.',
    mission: 'Our Mission',
    quote: 'To build an applied research and learning community that connects rigorous reading, project-based collaboration, and shared technical curiosity.',
    missionBody: 'Quanta Foundry was created for people who want to go beyond passive learning. It brings together motivated students, researchers, professionals, and technical contributors to read, discuss, test, and apply complex ideas in a structured and collaborative environment.',
    path: 'Our Path',
    pathBody: 'Quanta Foundry begins with rigorous reading and technical discussion, then moves toward notebooks, simulations, project briefs, and selected applied collaborations. Our goal is to create a complementary environment where motivated students, researchers, and professionals can connect advanced ideas to practical experimentation.',
    steps: [
      { title: 'Read', desc: 'Research papers, technical articles, and serious source material.' },
      { title: 'Discuss', desc: 'Bi-weekly reading sessions and structured technical conversations.' },
      { title: 'Experiment', desc: 'Notebooks, simulations, datasets, and prototype workflows.' },
      { title: 'Document', desc: 'Technical notes, project briefs, research summaries, and shared outputs.' },
    ],
    founder: 'Founder',
    photoSoon: 'Photo coming soon',
    vision: 'Our Vision',
    visionSub: 'Building a research-to-practice ecosystem.',
    visionBody: 'Quanta Foundry is designed to grow gradually. It begins as a reading club, applied research community, and Workspace Q project environment. Over time, it can evolve into a broader collaboration platform connecting technical contributors, research ideas, partner use cases, and AI-assisted learning tools.',
    workspace: 'Explore Workspace Q',
    club: 'Join Reading Club',
  },
  fr: {
    metaTitle: 'À propos',
    metaDescription: 'Découvrez la mission de Quanta Foundry : relier le monde académique et l’industrie par l’IA appliquée, la finance quantitative et l’apprentissage par projets.',
    title: 'À propos de Quanta Foundry',
    lead: 'Une communauté indépendante de recherche appliquée et d’apprentissage par projets, qui explore l’IA, la finance quantitative, les neurosciences et les marchés, et les nouvelles méthodes deep tech.',
    mission: 'Notre mission',
    quote: 'Construire une communauté de recherche appliquée et d’apprentissage qui relie lecture exigeante, collaboration par projets et curiosité technique partagée.',
    missionBody: 'Quanta Foundry a été créée pour celles et ceux qui veulent aller au-delà de l’apprentissage passif. Elle réunit des étudiants, chercheurs, professionnels et contributeurs techniques motivés pour lire, discuter, tester et appliquer des idées complexes dans un cadre structuré et collaboratif.',
    path: 'Notre démarche',
    pathBody: 'Quanta Foundry part d’une lecture exigeante et de discussions techniques, puis avance vers des notebooks, des simulations, des notes de projet et des collaborations appliquées sélectionnées. Notre objectif : offrir un environnement complémentaire où étudiants, chercheurs et professionnels motivés relient les idées avancées à l’expérimentation concrète.',
    steps: [
      { title: 'Lire', desc: 'Articles de recherche, textes techniques et sources de référence.' },
      { title: 'Discuter', desc: 'Séances de lecture toutes les deux semaines et échanges techniques structurés.' },
      { title: 'Expérimenter', desc: 'Notebooks, simulations, jeux de données et prototypes.' },
      { title: 'Documenter', desc: 'Notes techniques, notes de projet, synthèses de recherche et productions partagées.' },
    ],
    founder: 'Fondateur',
    photoSoon: 'Photo bientôt disponible',
    vision: 'Notre vision',
    visionSub: 'Construire un écosystème qui va de la recherche à la pratique.',
    visionBody: 'Quanta Foundry est pensée pour grandir progressivement. Elle commence comme club de lecture, communauté de recherche appliquée et environnement de projets Workspace Q. Avec le temps, elle pourra devenir une plateforme de collaboration plus large, reliant contributeurs techniques, idées de recherche, cas d’usage de partenaires et outils d’apprentissage assistés par l’IA.',
    workspace: 'Découvrir Workspace Q',
    club: 'Rejoindre le club de lecture',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const c = COPY[await getLang()];
  return {
    title: c.metaTitle,
    description: c.metaDescription,
    alternates: { canonical: 'https://www.quantafoundry.com/about' },
  };
}

export default async function AboutPage() {
  const lang = await getLang();
  const c = COPY[lang];
  const founder = founderByLang[lang];
  return (
    <>
      {/* Hero */}
      <section className="pt-32 pb-16 bg-[#0A1929]">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 tracking-tight">
            {c.title}
          </h1>
          <div className="h-[3px] w-16 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E0C35C] mx-auto mb-6" />
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            {c.lead}
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 bg-[#F5F7FA]">
        <div className="mx-auto max-w-4xl px-6">
          <SectionHeading title={c.mission} accentColor="electric" />
          <div className="text-center">
            <blockquote className="text-xl sm:text-2xl font-medium text-[#0A1929] leading-relaxed mb-8 italic">
              {lang === 'fr' ? '« ' : '\u201C'}{c.quote}{lang === 'fr' ? ' »' : '\u201D'}
            </blockquote>
            <p className="text-[#2C3E50] leading-relaxed max-w-3xl mx-auto">
              {c.missionBody}
            </p>
          </div>
        </div>
      </section>

      {/* Our Path */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading title={c.path} />
          <div className="max-w-3xl mx-auto text-center mb-12">
            <p className="text-[#2C3E50] leading-relaxed">
              {c.pathBody}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {c.steps.map((s, i) => ({ ...s, num: String(i + 1) })).map((step) => (
              <div key={step.num} className="bg-[#F5F7FA] p-6 rounded-xl border border-gray-100">
                <div className="text-[#4A90E2] font-bold text-xl mb-2">{step.num}. {step.title}</div>
                <p className="text-sm text-[#2C3E50]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Founder */}
      <section className="py-20 bg-gradient-to-b from-[#0A1929] to-[#0D2137]">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading title={c.founder} light accentColor="gold" />
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 items-start">
            <div className="lg:col-span-2 flex justify-center">
              {founder.imageUrl ? (
                <div className="relative w-64 h-64 rounded-2xl overflow-hidden border border-white/10 shadow-xl group">
                  <Image
                    src={founder.imageUrl}
                    alt={founder.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 256px, 256px"
                    priority
                  />
                </div>
              ) : (
                <div className="w-64 h-64 rounded-2xl bg-gradient-to-br from-[#4A90E2]/20 to-[#D4AF37]/10 border border-white/10 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-20 h-20 rounded-full bg-[#4A90E2]/20 border border-[#4A90E2]/30 flex items-center justify-center mx-auto mb-3">
                      <span className="text-3xl font-bold text-[#4A90E2]">
                        {founder.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">{c.photoSoon}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="lg:col-span-3">
              <h3 className="text-2xl font-bold text-white mb-1">{founder.name}</h3>
              <p className="text-[#4A90E2] font-medium mb-5">{founder.role}</p>
              <p className="text-gray-400 leading-relaxed mb-6">{founder.bio}</p>
              <div className="flex flex-wrap gap-2">
                {founder.credentials.map((cred) => (
                  <Badge key={cred} variant="gold" size="sm">
                    <Award size={12} className="mr-1" />
                    {cred}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <SectionHeading title={c.vision} subtitle={c.visionSub} accentColor="gold" />
          <p className="text-[#2C3E50] leading-relaxed mb-8">
            {c.visionBody}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button href="/workspace-q" id="about-workspace-cta">{c.workspace}</Button>
            <Button href="/reading-club" variant="secondary" id="about-partner-cta">{c.club}</Button>
          </div>
        </div>
      </section>
    </>
  );
}
