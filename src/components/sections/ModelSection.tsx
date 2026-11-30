import { BookOpen, Briefcase, Cpu, Users } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import { getLang } from '@/lib/lang-server';

const ICONS = [Users, Briefcase, Cpu, BookOpen];
const IDS = ['reading-club', 'workspace-q', 'applied-projects', 'partner-use-cases'];

const COPY = {
  en: {
    title: 'The Quanta Foundry Model',
    subtitle: 'Research-driven and hype-aware, the Quanta Foundry model combines technical reading, applied experimentation, project-based collaboration, and selected partner use cases to help motivated contributors move from advanced ideas to practical understanding.',
    pillars: [
      { title: 'Reading Club', description: 'We organize bi-weekly discussions around papers, technical articles, and emerging ideas in AI, quantitative finance, neuroscience, market systems, and deep-tech methods.' },
      { title: 'Workspace Q', description: 'Workspace Q is the private project environment where selected students, researchers, and technical contributors work on structured applied projects and research challenges.' },
      { title: 'Applied Projects', description: 'Contributors explore realistic use cases, build notebooks, analyze datasets, document findings, and connect advanced concepts to practical applications.' },
      { title: 'Partner Use Cases', description: 'Companies, schools, labs, and institutions can propose relevant use cases or technical challenges that may become structured project collaborations.' },
    ],
  },
  fr: {
    title: 'Le modèle Quanta Foundry',
    subtitle: 'Guidé par la recherche et lucide face aux effets de mode, le modèle Quanta Foundry associe lecture technique, expérimentation appliquée, collaboration par projets et cas d’usage de partenaires sélectionnés, pour aider des contributeurs motivés à passer des idées avancées à une compréhension concrète.',
    pillars: [
      { title: 'Club de lecture', description: 'Nous organisons toutes les deux semaines des discussions autour d’articles scientifiques, de textes techniques et d’idées nouvelles en IA, finance quantitative, neurosciences, systèmes de marché et méthodes deep tech.' },
      { title: 'Workspace Q', description: 'Workspace Q est l’environnement de projet privé où des étudiants, chercheurs et contributeurs techniques sélectionnés travaillent sur des projets appliqués structurés et des défis de recherche.' },
      { title: 'Projets appliqués', description: 'Les contributeurs explorent des cas d’usage réalistes, construisent des notebooks, analysent des jeux de données, documentent leurs résultats et relient les concepts avancés à des applications concrètes.' },
      { title: 'Cas d’usage partenaires', description: 'Entreprises, écoles, laboratoires et institutions peuvent proposer des cas d’usage ou des défis techniques qui peuvent devenir des collaborations structurées autour de projets.' },
    ],
  },
};

export default async function ModelSection() {
  const c = COPY[await getLang()];
  return (
    <section id="our-model" className="relative py-24 bg-[#0A1929] overflow-hidden">
      {/* Subtle grid pattern */}
      <div className="absolute inset-0 opacity-[0.03]" aria-hidden="true">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <div className="relative mx-auto max-w-7xl px-6">
        <SectionHeading title={c.title} subtitle={c.subtitle} light accentColor="gold" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {c.pillars.map((pillar, i) => {
            const Icon = ICONS[i];
            return (
              <div key={IDS[i]} className="text-center group" id={`pillar-${IDS[i]}`}>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#4A90E2]/10 border border-[#4A90E2]/20 mb-5 transition-all duration-300 group-hover:bg-[#4A90E2]/20 group-hover:shadow-lg group-hover:shadow-[#4A90E2]/10">
                  <Icon className="text-[#4A90E2]" size={30} />
                </div>
                <h3 className="text-lg font-bold text-white mb-3">{pillar.title}</h3>
                <p className="text-gray-400 leading-relaxed text-sm">{pillar.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
