import { Lightbulb, UserCheck, GraduationCap } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { getLang } from '@/lib/lang-server';

const ICONS = [Lightbulb, UserCheck, GraduationCap];
const IDS = ['project-use-cases', 'contributor-collaboration', 'technical-workshops'];

const COPY = {
  en: {
    title: 'For Partners',
    subtitle: 'Companies, schools, labs, and institutions can collaborate with Quanta Foundry by proposing use cases, supporting applied projects, or contributing to technical discussions.',
    body: 'Quanta Foundry welcomes partners who want to connect research-oriented ideas with motivated students, researchers, and technical contributors. Collaborations may take the form of project use cases, reading club contributions, technical workshops, or structured Workspace Q challenges.',
    cta: 'Propose a Use Case →',
    services: [
      { title: 'Project Use Cases', description: 'Propose a technical, analytical, or research-oriented challenge that could become a structured Workspace Q project, feasibility note, or applied case study.' },
      { title: 'Contributor Collaboration', description: 'Engage with selected students, researchers, and technical contributors through project-based work, technical discussions, and applied research activities.' },
      { title: 'Technical Workshops', description: 'Organize focused sessions around AI, quantitative finance, data workflows, market systems, or emerging deep-tech methods for teams, students, or research communities.' },
    ],
  },
  fr: {
    title: 'Pour les partenaires',
    subtitle: 'Entreprises, écoles, laboratoires et institutions peuvent collaborer avec Quanta Foundry en proposant des cas d’usage, en soutenant des projets appliqués ou en contribuant aux discussions techniques.',
    body: 'Quanta Foundry accueille les partenaires qui souhaitent relier des idées issues de la recherche à des étudiants, chercheurs et contributeurs techniques motivés. Les collaborations peuvent prendre la forme de cas d’usage, de contributions au club de lecture, d’ateliers techniques ou de défis structurés dans Workspace Q.',
    cta: 'Proposer un cas d’usage →',
    services: [
      { title: 'Cas d’usage pour projets', description: 'Proposez un défi technique, analytique ou de recherche qui pourrait devenir un projet structuré dans Workspace Q, une note de faisabilité ou une étude de cas appliquée.' },
      { title: 'Collaboration avec les contributeurs', description: 'Travaillez avec des étudiants, chercheurs et contributeurs techniques sélectionnés à travers des projets, des discussions techniques et des activités de recherche appliquée.' },
      { title: 'Ateliers techniques', description: 'Organisez des sessions ciblées sur l’IA, la finance quantitative, les chaînes de traitement de données, les systèmes de marché ou les nouvelles méthodes deep tech, pour des équipes, des étudiants ou des communautés de recherche.' },
    ],
  },
};

export default async function CompaniesPreview() {
  const c = COPY[await getLang()];
  return (
    <section id="for-companies" className="py-24 bg-[#0A1929]">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left: Value Proposition */}
          <div>
            <SectionHeading title={c.title} subtitle={c.subtitle} centered={false} light />
            <p className="text-gray-400 leading-relaxed mb-8">{c.body}</p>
            <Button href="/companies" variant="secondary" id="companies-cta">
              {c.cta}
            </Button>
          </div>

          {/* Right: Service Cards */}
          <div className="space-y-6">
            {c.services.map((service, i) => {
              const Icon = ICONS[i];
              return (
                <Card key={IDS[i]} variant="dark" id={`service-${IDS[i]}`}>
                  <div className="flex items-start gap-4">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#4A90E2]/10 shrink-0 mt-1">
                      <Icon className="text-[#4A90E2]" size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-2">{service.title}</h3>
                      <p className="text-gray-400 text-sm leading-relaxed">{service.description}</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
