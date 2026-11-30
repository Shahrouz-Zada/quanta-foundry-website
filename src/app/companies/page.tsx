import type { Metadata } from 'next';
import { Lightbulb, UserCheck, GraduationCap, ArrowRight, MessageSquare, Search, Handshake, Rocket } from 'lucide-react';
import SectionHeading from '@/components/ui/SectionHeading';
import Card from '@/components/ui/Card';
import CorporateInquiryForm from '@/components/forms/CorporateInquiryForm';
import { getLang } from '@/lib/lang-server';

const PARTNER_ICONS = [Lightbulb, UserCheck, GraduationCap];
const PARTNER_IDS = ['project-use-cases', 'contributor-collaboration', 'technical-workshops-&-discussions'];
const STEP_ICONS = [MessageSquare, Search, Handshake, Rocket];

const COPY = {
  en: {
    metaTitle: 'For Partners',
    metaDescription: 'Partner with Quanta Foundry: sponsor applied projects, hire trained talent, or collaborate on deep-tech research initiatives.',
    title: 'For Partners',
    lead: 'Collaborate with Quanta Foundry by proposing use cases, supporting applied projects, contributing to reading discussions, or engaging with selected technical contributors.',
    ways: 'Ways to Collaborate',
    waysSub: 'Flexible collaboration paths for organizations, schools, labs, and industry partners interested in applied AI, quantitative finance, neuroscience and markets, or emerging deep-tech methods.',
    benefits: 'Key Benefits',
    partnerships: [
      { title: 'Project Use Cases', description: 'Propose a technical, analytical, or research-oriented challenge that could become a Workspace Q project, feasibility note, applied case study, or discussion theme.', benefits: ['Realistic project-based exploration', 'Technical notes or prototype outputs', 'Fresh perspectives from selected contributors', 'Possible continuation into deeper collaboration'] },
      { title: 'Contributor Collaboration', description: 'Engage with selected students, researchers, and technical contributors through project-based work, technical discussions, reading sessions, and applied research activities.', benefits: ['Access to motivated technical contributors', 'Project-based evaluation of skills', 'Research and discussion-driven engagement', 'Potential future collaboration or hiring pathway'] },
      { title: 'Technical Workshops & Discussions', description: 'Organize focused sessions around AI, quantitative finance, data workflows, market systems, neuroscience, or emerging deep-tech methods for teams, students, or research communities.', benefits: ['Tailored technical content', 'Practical examples and discussion formats', 'Alignment with community or organization needs', 'Clear learning and collaboration outcomes'] },
    ],
    how: 'How It Works',
    howSub: 'A simple process to explore whether an idea, use case, or discussion topic fits the Quanta Foundry ecosystem.',
    step: 'Step',
    steps: [
      { title: 'Initial Conversation', description: 'We discuss your idea, technical challenge, organization context, and potential collaboration format.' },
      { title: 'Define the Format', description: 'We define whether the idea fits a reading session, Workspace Q project, technical workshop, or partner use case.' },
      { title: 'Launch the Collaboration', description: 'We begin the agreed format, such as a reading discussion, project challenge, workshop, or exploratory collaboration.' },
      { title: 'Share Outputs & Next Steps', description: 'We share notes, findings, prototypes, discussion outcomes, or recommendations for possible next steps.' },
    ],
    contact: 'Get in Touch',
    contactSub: 'Whether you have a partnership proposal, a research idea, a general question, or just want to learn more — we would love to hear from you.',
  },
  fr: {
    metaTitle: 'Partenaires',
    metaDescription: 'Devenez partenaire de Quanta Foundry : soutenez des projets appliqués, rencontrez des talents formés ou collaborez à des initiatives de recherche deep tech.',
    title: 'Pour les partenaires',
    lead: 'Collaborez avec Quanta Foundry en proposant des cas d’usage, en soutenant des projets appliqués, en contribuant aux discussions de lecture ou en travaillant avec des contributeurs techniques sélectionnés.',
    ways: 'Comment collaborer',
    waysSub: 'Des formes de collaboration souples pour les organisations, écoles, laboratoires et partenaires industriels intéressés par l’IA appliquée, la finance quantitative, les neurosciences et les marchés, ou les nouvelles méthodes deep tech.',
    benefits: 'Bénéfices clés',
    partnerships: [
      { title: 'Cas d’usage pour projets', description: 'Proposez un défi technique, analytique ou de recherche qui pourrait devenir un projet Workspace Q, une note de faisabilité, une étude de cas appliquée ou un thème de discussion.', benefits: ['Une exploration réaliste, par projet', 'Des notes techniques ou des prototypes', 'Le regard neuf de contributeurs sélectionnés', 'La possibilité d’une collaboration plus approfondie'] },
      { title: 'Collaboration avec les contributeurs', description: 'Travaillez avec des étudiants, chercheurs et contributeurs techniques sélectionnés à travers des projets, des discussions techniques, des séances de lecture et des activités de recherche appliquée.', benefits: ['L’accès à des contributeurs techniques motivés', 'Une évaluation des compétences sur projet', 'Un engagement fondé sur la recherche et la discussion', 'Une possible collaboration future ou voie de recrutement'] },
      { title: 'Ateliers et discussions techniques', description: 'Organisez des sessions ciblées sur l’IA, la finance quantitative, les chaînes de traitement de données, les systèmes de marché, les neurosciences ou les nouvelles méthodes deep tech, pour des équipes, des étudiants ou des communautés de recherche.', benefits: ['Un contenu technique sur mesure', 'Des exemples concrets et des formats de discussion', 'Une adéquation aux besoins de votre communauté ou organisation', 'Des objectifs d’apprentissage et de collaboration clairs'] },
    ],
    how: 'Comment ça marche',
    howSub: 'Une démarche simple pour voir si une idée, un cas d’usage ou un sujet de discussion correspond à l’écosystème Quanta Foundry.',
    step: 'Étape',
    steps: [
      { title: 'Premier échange', description: 'Nous discutons de votre idée, de votre défi technique, du contexte de votre organisation et de la forme de collaboration possible.' },
      { title: 'Définir le format', description: 'Nous voyons si l’idée convient à une séance de lecture, un projet Workspace Q, un atelier technique ou un cas d’usage partenaire.' },
      { title: 'Lancer la collaboration', description: 'Nous démarrons le format convenu : discussion de lecture, défi de projet, atelier ou collaboration exploratoire.' },
      { title: 'Partager les résultats et la suite', description: 'Nous partageons notes, résultats, prototypes, conclusions des discussions ou recommandations pour la suite.' },
    ],
    contact: 'Nous contacter',
    contactSub: 'Une proposition de partenariat, une idée de recherche, une question générale ou simplement l’envie d’en savoir plus : nous serons ravis d’échanger avec vous.',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const c = COPY[await getLang()];
  return {
    title: c.metaTitle,
    description: c.metaDescription,
    alternates: { canonical: 'https://www.quantafoundry.com/companies' },
  };
}

export default async function CompaniesPage() {
  const c = COPY[await getLang()];
  const partnerships = c.partnerships.map((p, i) => ({ ...p, icon: PARTNER_ICONS[i], id: PARTNER_IDS[i] }));
  const steps = c.steps.map((s, i) => ({ ...s, icon: STEP_ICONS[i] }));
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

      {/* Partnership Models */}
      <section className="py-20 bg-[#F5F7FA]">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading title={c.ways} subtitle={c.waysSub} accentColor="electric" />
          <div className="space-y-8">
            {partnerships.map((p) => (
              <Card key={p.id} className="p-8" id={`partnership-${p.id}`}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#4A90E2]/10">
                        <p.icon className="text-[#4A90E2]" size={20} />
                      </div>
                      <h3 className="text-xl font-bold text-[#0A1929]">{p.title}</h3>
                    </div>
                    <p className="text-[#2C3E50] leading-relaxed">{p.description}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[#0A1929] uppercase tracking-wider mb-3">{c.benefits}</h4>
                    <ul className="space-y-2">
                      {p.benefits.map((b) => (
                        <li key={b} className="flex items-center gap-2 text-sm text-[#2C3E50]">
                          <ArrowRight className="text-[#4A90E2] shrink-0" size={14} />
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading title={c.how} subtitle={c.howSub} accentColor="gold" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, i) => (
              <div key={i} className="text-center" id={`step-${i + 1}`}>
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0A1929] mb-4">
                  <step.icon className="text-[#4A90E2]" size={24} />
                </div>
                <div className="text-sm font-bold text-[#4A90E2] mb-2">{c.step} {i + 1}</div>
                <h3 className="text-lg font-bold text-[#0A1929] mb-2">{step.title}</h3>
                <p className="text-sm text-[#2C3E50]">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-20 bg-[#F5F7FA]" id="contact">
        <div className="mx-auto max-w-2xl px-6">
          <SectionHeading title={c.contact} subtitle={c.contactSub} accentColor="electric" />
          <Card className="p-8">
            <CorporateInquiryForm />
          </Card>
        </div>
      </section>
    </>
  );
}
