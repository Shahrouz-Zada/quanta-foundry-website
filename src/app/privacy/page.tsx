import type { Metadata } from 'next';
import { getLang } from '@/lib/lang-server';
import PrivacyEn from '@/content/legal/privacy-en';
import PrivacyFr from '@/content/legal/privacy-fr';

const COPY = {
  en: {
    title: 'Privacy Policy',
    description: 'Quanta Foundry privacy policy. How we collect, use, and protect your personal data in compliance with GDPR.',
    updated: 'Last updated: June 24, 2026',
  },
  fr: {
    title: 'Politique de confidentialité',
    description: 'Politique de confidentialité de Quanta Foundry : comment nous collectons, utilisons et protégeons vos données personnelles, conformément au RGPD.',
    updated: 'Dernière mise à jour : 24 juin 2026',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const c = COPY[await getLang()];
  return { title: c.title, description: c.description, alternates: { canonical: 'https://www.quantafoundry.com/privacy' } };
}

export default async function PrivacyPage() {
  const lang = await getLang();
  const c = COPY[lang];
  return (
    <>
      <section className="pt-32 pb-16 bg-[#0A1929]">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 tracking-tight">
            {c.title}
          </h1>
          <div className="h-[3px] w-16 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#E0C35C] mx-auto mb-6" />
          <p className="text-sm text-gray-400">{c.updated}</p>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="mx-auto max-w-3xl px-6 prose prose-slate prose-headings:text-[#0A1929] prose-a:text-[#4A90E2]">

          {lang === 'fr' ? <PrivacyFr /> : <PrivacyEn />}
        </div>
      </section>
    </>
  );
}
