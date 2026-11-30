import { Brain } from 'lucide-react';
import AnimatedNeuralNet from '@/components/effects/AnimatedNeuralNet';
import AnimatedStochasticCurve from '@/components/effects/AnimatedStochasticCurve';
import AnimatedBlochSphere from '@/components/effects/AnimatedBlochSphere';
import SectionHeading from '@/components/ui/SectionHeading';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { focusAreasByLang } from '@/data/focusAreas';
import { getLang } from '@/lib/lang-server';

const COPY = {
  en: {
    title: 'Our Focus Areas',
    subtitle: 'Technical domains explored through reading groups, Workspace Q projects, applied research, and selected partner use cases.',
    inDev: 'In Development',
    active: 'Active Focus Area',
    future: 'Explore Future Track',
    explore: 'Explore Focus Area',
    all: 'View All Domains →',
  },
  fr: {
    title: 'Nos domaines',
    subtitle: 'Des domaines techniques explorés à travers des groupes de lecture, des projets Workspace Q, de la recherche appliquée et des cas d’usage de partenaires sélectionnés.',
    inDev: 'En préparation',
    active: 'Domaine actif',
    future: 'Découvrir ce futur parcours',
    explore: 'Découvrir ce domaine',
    all: 'Voir tous les domaines →',
  },
};

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Brain: AnimatedNeuralNet,
  TrendingUp: AnimatedStochasticCurve,
  Atom: AnimatedBlochSphere,
};

export default async function FocusAreasPreview() {
  const lang = await getLang();
  const c = COPY[lang];
  const focusAreas = focusAreasByLang[lang];
  return (
    <section id="focus-areas-preview" className="py-24 bg-[#F5F7FA]">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading title={c.title} subtitle={c.subtitle} accentColor="electric" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {focusAreas.map((area) => {
            const Icon = iconMap[area.icon] || Brain;
            const isComingSoon = area.status === 'coming-soon';
            return (
              <Card
                key={area.id}
                variant={isComingSoon ? 'featured' : 'default'}
                className={`flex flex-col h-full ${isComingSoon ? 'opacity-90' : ''}`}
                id={`focus-area-preview-${area.id}`}
                noPadding={true}
              >
                {/* Hero Animation Header */}
                <div className="relative w-full h-56 bg-[#071321] flex items-center justify-center border-b border-white/5 group overflow-hidden">
                  <div className="absolute top-4 right-4 z-10">
                    {isComingSoon ? (
                      <Badge variant="gold">{c.inDev}</Badge>
                    ) : (
                      <Badge variant="success">{c.active}</Badge>
                    )}
                  </div>
                  {/* Subtle radial glow behind animation */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#4A90E2]/5 to-transparent pointer-events-none" />
                  <Icon className="w-full h-full max-w-[220px] max-h-[220px] transition-transform duration-700 group-hover:scale-105" />
                </div>

                {/* Card Content */}
                <div className="p-8 flex flex-col flex-1">
                  <h3 className={`text-2xl font-bold mb-4 ${isComingSoon ? 'text-white' : 'text-[#0A1929]'}`}>
                    {area.shortTitle}
                  </h3>
                  <p className={`text-[15px] leading-relaxed mb-6 flex-1 ${isComingSoon ? 'text-gray-400' : 'text-[#2C3E50]'}`}>
                    {area.description}
                  </p>
                  <div className="flex flex-wrap gap-2 mb-8">
                    {area.tags.slice(0, 4).map((tag) => (
                      <Badge key={tag} variant={isComingSoon ? 'gold' : 'info'} size="sm">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <Button
                    href={`/focus-areas#${area.id}`}
                    variant={isComingSoon ? 'gold' : 'primary'}
                    size="md"
                    className="w-full font-semibold"
                  >
                    {isComingSoon ? c.future : c.explore}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
        <div className="text-center mt-10">
          <Button href="/focus-areas" variant="ghost" className="text-[#4A90E2]">
            {c.all}
          </Button>
        </div>
      </div>
    </section>
  );
}
