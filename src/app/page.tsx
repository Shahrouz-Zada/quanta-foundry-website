import type { Metadata } from 'next';
import { getLang } from '@/lib/lang-server';
import Hero from '@/components/sections/Hero';
import ProblemSection from '@/components/sections/ProblemSection';
import ModelSection from '@/components/sections/ModelSection';
import FocusAreasPreview from '@/components/sections/FocusAreasPreview';
import CompaniesPreview from '@/components/sections/CompaniesPreview';
import InsightsPreview from '@/components/sections/InsightsPreview';
import FounderSection from '@/components/sections/FounderSection';
import CTASection from '@/components/sections/CTASection';

const META = {
  en: {
    title: 'Quanta Foundry | Applied Research & Project-Based Learning',
    description:
      'Quanta Foundry is an independent applied research and project-based learning community in Paris exploring Applied AI, Quantitative Finance, Quantum Software, and Neuroscience & Markets through reading groups, Workspace Q, and project collaborations.',
    og: 'An independent applied research and project-based learning community in Paris exploring Applied AI, Quantitative Finance, Quantum Software, and Neuroscience & Markets.',
    tw: 'An independent applied research and project-based learning community exploring Applied AI, Quantitative Finance, and Quantum Software.',
    alt: 'Quanta Foundry — Applied Research & Project-Based Learning',
  },
  fr: {
    title: 'Quanta Foundry | Recherche appliquée et apprentissage par projets',
    description:
      'Quanta Foundry est une communauté indépendante de recherche appliquée et d’apprentissage par projets, à Paris, qui explore l’IA appliquée, la finance quantitative, le logiciel quantique et les neurosciences et marchés à travers des groupes de lecture, Workspace Q et des collaborations sur projets.',
    og: 'Une communauté indépendante de recherche appliquée et d’apprentissage par projets, à Paris : IA appliquée, finance quantitative, logiciel quantique, neurosciences et marchés.',
    tw: 'Une communauté indépendante de recherche appliquée et d’apprentissage par projets : IA appliquée, finance quantitative et logiciel quantique.',
    alt: 'Quanta Foundry — Recherche appliquée et apprentissage par projets',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const m = META[await getLang()];
  return {
    title: m.title,
    description: m.description,
    alternates: { canonical: 'https://www.quantafoundry.com' },
    openGraph: {
      type: 'website',
      url: 'https://www.quantafoundry.com',
      siteName: 'Quanta Foundry',
      title: m.title,
      description: m.og,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: m.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: m.title,
      description: m.tw,
      images: ['/og-image.png'],
    },
  };
}

export default function Home() {
  return (
    <>
      <Hero />
      <ProblemSection />
      <ModelSection />
      <FocusAreasPreview />
      <CompaniesPreview />
      <InsightsPreview />
      <FounderSection />
      <CTASection />
    </>
  );
}
