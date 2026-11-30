import { Cpu, Zap, Target } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import Card from '@/components/ui/Card';
import { getLang } from '@/lib/lang-server';

const ICONS = [Target, Zap, Cpu];
const IDS = ['the-theory-to-practice-gap', 'accelerating-technical-complexity', 'the-need-for-applied-communities'];

const COPY = {
  en: {
    title: 'The Challenge',
    subtitle: 'Advanced technologies are evolving quickly, but many students, researchers, and professionals still lack structured spaces to connect theory, research, and real-world application.',
    items: [
      { title: 'The Theory-to-Practice Gap', description: 'Many learners encounter advanced AI, quantitative finance, and research concepts in theory, but rarely get structured opportunities to apply them through realistic projects and technical collaboration.' },
      { title: 'Accelerating Technical Complexity', description: 'AI, quantitative finance, neuroscience, and emerging deep-tech methods are evolving faster than many traditional learning environments can adapt.' },
      { title: 'The Need for Applied Communities', description: 'Strong technical judgment is built through reading, discussion, experimentation, real datasets, and project-based collaboration, not only lectures or generic tutorials.' },
    ],
  },
  fr: {
    title: 'Le défi',
    subtitle: 'Les technologies avancées évoluent vite, mais beaucoup d’étudiants, de chercheurs et de professionnels manquent encore d’espaces structurés pour relier la théorie, la recherche et les applications concrètes.',
    items: [
      { title: 'L’écart entre théorie et pratique', description: 'Beaucoup d’apprenants découvrent l’IA avancée, la finance quantitative et les concepts de recherche en théorie, mais ont rarement l’occasion structurée de les appliquer à des projets réalistes et à une collaboration technique.' },
      { title: 'Une complexité technique qui s’accélère', description: 'L’IA, la finance quantitative, les neurosciences et les nouvelles méthodes deep tech évoluent plus vite que ce que beaucoup d’environnements d’apprentissage traditionnels peuvent suivre.' },
      { title: 'Le besoin de communautés appliquées', description: 'Un bon jugement technique se construit par la lecture, la discussion, l’expérimentation, les données réelles et la collaboration par projets, pas seulement par des cours magistraux ou des tutoriels génériques.' },
    ],
  },
};

export default async function ProblemSection() {
  const c = COPY[await getLang()];
  return (
    <section id="the-challenge" className="py-24 bg-[#F5F7FA]">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading title={c.title} subtitle={c.subtitle} />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {c.items.map((problem, i) => {
            const Icon = ICONS[i];
            return (
              <Card key={IDS[i]} id={`problem-${IDS[i]}`}>
                <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-[#4A90E2]/10 mb-5">
                  <Icon className="text-[#4A90E2]" size={28} />
                </div>
                <h3 className="text-xl font-bold text-[#0A1929] mb-3">{problem.title}</h3>
                <p className="text-[#2C3E50] leading-relaxed">{problem.description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
