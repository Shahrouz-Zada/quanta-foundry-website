import { Send, Users, Handshake } from 'lucide-react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { getLang } from '@/lib/lang-server';

const ACTIONS = [
  { id: 'join-the-reading-club', icon: Users, href: '/reading-club', variant: 'primary' as const },
  { id: 'explore-workspace-q', icon: Send, href: '/workspace-q', variant: 'secondary' as const },
  { id: 'propose-a-use-case', icon: Handshake, href: '/companies', variant: 'secondary' as const },
];

const COPY = {
  en: {
    title: 'Join the Quanta Foundry Ecosystem',
    lead: 'Start with the Reading Club, explore Workspace Q, or propose a relevant use case as a future partner.',
    actions: [
      { title: 'Join the Reading Club', description: 'Participate in bi-weekly discussions around papers, technical articles, and ideas in AI, quantitative finance, neuroscience, and market systems.', cta: 'Join Reading Club' },
      { title: 'Explore Workspace Q', description: 'Access selected project resources, technical briefs, datasets, notebooks, and contributor opportunities through the private project workspace.', cta: 'Enter Workspace Q' },
      { title: 'Propose a Use Case', description: 'Companies, schools, labs, or institutions can propose relevant technical challenges, project ideas, or discussion topics.', cta: 'Propose a Use Case' },
    ],
  },
  fr: {
    title: 'Rejoignez l’écosystème Quanta Foundry',
    lead: 'Commencez par le club de lecture, découvrez Workspace Q ou proposez un cas d’usage en tant que futur partenaire.',
    actions: [
      { title: 'Rejoindre le club de lecture', description: 'Participez toutes les deux semaines à des discussions autour d’articles scientifiques, de textes techniques et d’idées en IA, finance quantitative, neurosciences et systèmes de marché.', cta: 'Rejoindre le club' },
      { title: 'Découvrir Workspace Q', description: 'Accédez à des ressources de projet, des notes techniques, des jeux de données, des notebooks et des opportunités de contribution dans l’espace de projet privé.', cta: 'Entrer dans Workspace Q' },
      { title: 'Proposer un cas d’usage', description: 'Entreprises, écoles, laboratoires ou institutions peuvent proposer des défis techniques, des idées de projets ou des sujets de discussion.', cta: 'Proposer un cas d’usage' },
    ],
  },
};

export default async function CTASection() {
  const c = COPY[await getLang()];
  return (
    <section id="cta" className="py-24 bg-gradient-to-br from-[#4A90E2] via-[#3A7BD0] to-[#0A1929]">
      <div className="mx-auto max-w-7xl px-6 text-center">
        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 tracking-tight">
          {c.title}
        </h2>
        <div className="h-[3px] w-16 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E0C35C] mx-auto mb-6" />
        <p className="text-lg text-white/80 max-w-2xl mx-auto mb-14 leading-relaxed">
          {c.lead}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {ACTIONS.map((action, i) => {
            const text = c.actions[i];
            return (
              <Card key={action.id} variant="dark" className="text-center bg-white/5 backdrop-blur-sm border-white/10" id={`cta-${action.id}`}>
                <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-white/10 mx-auto mb-5">
                  <action.icon className="text-white" size={26} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{text.title}</h3>
                <p className="text-white/70 text-sm leading-relaxed mb-6">{text.description}</p>
                <Button href={action.href} variant={action.variant} size="sm" className="w-full">
                  {text.cta}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
