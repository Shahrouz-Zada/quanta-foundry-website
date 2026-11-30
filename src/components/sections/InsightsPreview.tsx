import SectionHeading from '@/components/ui/SectionHeading';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { insights } from '@/data/insights';
import { formatDate } from '@/lib/utils';
import { categoryLabel } from '@/lib/constants';
import { getLang } from '@/lib/lang-server';
import EnglishOnly from '@/components/ui/EnglishOnly';

const COPY = {
  en: {
    title: 'Research & Insights',
    subtitle: 'Technical essays, reading notes, and field observations on AI, quantitative finance, neuroscience, market systems, and emerging deep-tech methods.',
    all: 'View All Insights',
  },
  fr: {
    title: 'Recherche et analyses',
    subtitle: 'Essais techniques, notes de lecture et observations de terrain sur l’IA, la finance quantitative, les neurosciences, les systèmes de marché et les nouvelles méthodes deep tech.',
    all: 'Voir toutes les analyses',
  },
};
import { Clock, ArrowRight } from 'lucide-react';

export default async function InsightsPreview() {
  const lang = await getLang();
  const c = COPY[lang];
  const featured = insights.filter((i) => i.featured).slice(0, 3);

  return (
    <section id="insights-preview" className="py-24 bg-white">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading title={c.title} subtitle={c.subtitle} accentColor="electric" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featured.map((insight) => (
            <Card key={insight.id} id={`insight-${insight.id}`}>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <Badge variant="info">{categoryLabel(insight.category, lang)}</Badge>
                <EnglishOnly lang={lang} />
              </div>
              <h3 className="text-lg font-bold text-[#0A1929] mb-3 leading-snug">
                {insight.title}
              </h3>
              <p className="text-sm text-[#2C3E50] leading-relaxed mb-5 line-clamp-3">
                {insight.excerpt}
              </p>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>{formatDate(insight.date, lang)}</span>
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  {insight.readTime}
                </span>
              </div>
            </Card>
          ))}
        </div>
        <div className="text-center mt-10">
          <Button href="/insights" variant="ghost" className="text-[#4A90E2]">
            {c.all} <ArrowRight size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}
