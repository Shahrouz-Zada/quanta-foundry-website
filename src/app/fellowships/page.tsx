import type { Metadata } from 'next';
import StudentApplicationForm from '@/components/forms/StudentApplicationForm';
import SectionHeading from '@/components/ui/SectionHeading';
import { getLang } from '@/lib/lang-server';

const COPY = {
  en: {
    metaTitle: 'Quanta Fellowships',
    metaDescription: 'Apply for the highly selective Quanta Fellowship program.',
    title: 'Quanta Fellowships',
    subtitle: 'Our highly selective talent pipeline designed to bridge the gap between academic theory and industrial R&D.',
    heading: 'Elite Training for the Next Generation of Quants and Engineers',
    p1: 'The Quanta Fellowship is an intensive, part-time training pipeline for top-tier talent. We don’t teach introductory syntax—we immerse you in real-world, highly complex problems in Applied AI, Quantitative Finance, and Quantum Software.',
    p2: 'Fellows collaborate with our core R&D teams, master proprietary workflows, and build systems that meet enterprise-grade constraints. Top performers are frequently integrated into our specialized engineering squads for active industrial deployments.',
    apply: 'Apply to the Fellowship',
  },
  fr: {
    metaTitle: 'Quanta Fellowships',
    metaDescription: 'Candidatez au programme très sélectif Quanta Fellowship.',
    title: 'Quanta Fellowships',
    subtitle: 'Notre programme de talents très sélectif, conçu pour combler l’écart entre la théorie académique et la R&D industrielle.',
    heading: 'Une formation d’excellence pour la prochaine génération de quants et d’ingénieurs',
    p1: 'Le Quanta Fellowship est un programme de formation intensif, à temps partiel, pour des profils de très haut niveau. Nous n’enseignons pas les bases de la syntaxe : nous vous plongeons dans des problèmes réels et très complexes en IA appliquée, finance quantitative et logiciel quantique.',
    p2: 'Les fellows collaborent avec nos équipes de R&D, maîtrisent des méthodes de travail propres à nos projets et construisent des systèmes qui répondent aux exigences des entreprises. Les meilleurs profils rejoignent souvent nos équipes d’ingénierie spécialisées sur des projets industriels en cours.',
    apply: 'Candidater au Fellowship',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const c = COPY[await getLang()];
  return { title: c.metaTitle, description: c.metaDescription, robots: { index: false, follow: true } };
}

export default async function FellowshipsPage() {
  const c = COPY[await getLang()];
  return (
    <main className="min-h-screen pt-24 pb-24 bg-[#F5F7FA]">
      <div className="mx-auto max-w-4xl px-6">
        <SectionHeading title={c.title} subtitle={c.subtitle} />

        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 md:p-12 mb-12">
          <div className="prose prose-lg text-[#2C3E50] max-w-none mb-10">
            <h3 className="text-xl font-bold text-[#0A1929] mb-4">{c.heading}</h3>
            <p className="mb-4">{c.p1}</p>
            <p>{c.p2}</p>
          </div>

          <div className="border-t border-gray-100 pt-10 mt-10">
            <h3 className="text-2xl font-bold text-[#0A1929] mb-6 text-center">{c.apply}</h3>
            <StudentApplicationForm />
          </div>
        </div>
      </div>
    </main>
  );
}
