import type { Metadata } from 'next';
import WorkspaceDashboard from '@/components/sections/WorkspaceDashboard';
import ClassesBand from '@/components/workspace/classes/ClassesBand';
import { loadMyClasses } from '@/lib/workspace-classes-server';
import { loadActiveAnnouncementCard } from '@/lib/community-server';
import { getLang } from '@/lib/lang-server';

export async function generateMetadata(): Promise<Metadata> {
  const fr = (await getLang()) === 'fr';
  return {
    title: 'Workspace Q',
    description: fr
      ? 'Votre point de départ pour les projets : sujets, modèles de code, jeux de données et outils d’apprentissage deep tech proposés par Quanta Foundry.'
      : 'Your project launchpad. Access project briefs, code templates, datasets, and advanced deep-tech learning tools sponsored by Quanta Foundry.',
    alternates: { canonical: 'https://www.quantafoundry.com/workspace-q' },
  };
}

// Shows who is signed in (their classes), so this page is rendered per request.
export const dynamic = 'force-dynamic';

export default async function WorkspaceQPage() {
  const [mine, communityCard] = await Promise.all([
    loadMyClasses(),
    loadActiveAnnouncementCard(),
  ]);
  // Someone who belongs to a class has already given their name through the class; skip the general sign-up form.
  return (
    <WorkspaceDashboard
      classesSlot={
        <ClassesBand
          {...mine}
          className={communityCard ? 'mx-0 mb-0 w-full flex-1' : undefined}
        />
      }
      communityCard={communityCard}
      inClass={mine.classes.length > 0}
    />
  );
}
