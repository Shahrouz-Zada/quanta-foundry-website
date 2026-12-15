import type { Metadata } from 'next';
import CommunityLaunchView from '@/components/community/CommunityLaunchView';
import { loadPublicCommunityPage } from '@/lib/community-server';
import { getLang } from '@/lib/lang-server';

const META = {
  en: {
    title: 'Quanta Community — Beyond Graduation',
    description:
      'An interdisciplinary community at Quanta Foundry connecting curious students, graduates, and researchers across science, AI, finance, business, and innovation.',
  },
  fr: {
    title: 'Communauté Quanta — Beyond Graduation',
    description:
      'Une communauté interdisciplinaire chez Quanta Foundry réunissant étudiants, diplômés et chercheurs autour des sciences, de l’IA, de la finance, du business et de l’innovation.',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const m = META[await getLang()];
  return {
    title: m.title,
    description: m.description,
    alternates: { canonical: 'https://www.quantafoundry.com/community' },
    openGraph: {
      type: 'website',
      url: 'https://www.quantafoundry.com/community',
      siteName: 'Quanta Foundry',
      title: `${m.title} | Quanta Foundry`,
      description: m.description,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${m.title} | Quanta Foundry`,
      description: m.description,
    },
  };
}

// Rendered dynamically so Workspace Q users receive instant prefill and poll/admin updates appear immediately.
export const dynamic = 'force-dynamic';

export default async function CommunityPage() {
  const data = await loadPublicCommunityPage();
  return <CommunityLaunchView data={data} />;
}
