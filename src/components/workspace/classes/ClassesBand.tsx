import Link from 'next/link';
import { BookOpen, FolderOpen, KeyRound, Settings } from 'lucide-react';
import type { MyClasses } from '@/lib/workspace-classes-server';
import CreateClassForm from './CreateClassForm';
import { getLang } from '@/lib/lang-server';
import { cn } from '@/lib/utils';

const COPY = {
  en: {
    title: 'Your classes',
    join: 'Join a class',
    signedOut1: 'Have a pass code from your instructor? Choose ',
    signedOut2: ', sign in with Google and enter your full name and the code.',
    none: 'You haven’t joined a class yet. Use the pass code from your instructor.',
    roles: { Instructor: 'Instructor', Observer: 'Observer', Student: 'Student' } as Record<string, string>,
    open: 'Open class',
    files: 'Files',
    manage: 'Pass code & students',
  },
  fr: {
    title: 'Vos classes',
    join: 'Rejoindre une classe',
    signedOut1: 'Vous avez un code d’accès de votre enseignant ? Choisissez ',
    signedOut2: ', connectez-vous avec Google, puis saisissez vos prénom et nom et le code.',
    none: 'Vous n’avez encore rejoint aucune classe. Utilisez le code d’accès donné par votre enseignant.',
    roles: { Instructor: 'Enseignant', Observer: 'Observateur', Student: 'Étudiant' } as Record<string, string>,
    open: 'Ouvrir la classe',
    files: 'Fichiers',
    manage: 'Code d’accès et étudiants',
  },
};

/**
 * The "Your classes" block on the Workspace Q landing page.
 * Signed out: how to join. Signed in: your classes, and a button to join
 * another. Administrators also see every class and the Create a class button.
 */
export default async function ClassesBand({
  signedIn,
  admin,
  classes,
  className,
}: MyClasses & { className?: string }) {
  const c = COPY[await getLang()];
  const pill =
    'inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-sm font-medium text-gray-100 transition hover:border-white/40 hover:bg-white/5';

  return (
    <section
      aria-labelledby="classes-title"
      className={cn(
        'mx-auto mb-12 max-w-3xl rounded-2xl border border-white/10 bg-white/5 p-6 text-left',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="classes-title" className="text-lg font-bold text-white">
          {c.title}
        </h2>
        <Link
          href="/workspace-q/join"
          className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#0A1929] transition hover:bg-[#e2bf4a]"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          {c.join}
        </Link>
      </div>

      {!signedIn && (
        <p className="mt-3 text-sm text-gray-400">
          {c.signedOut1}<strong className="text-gray-200">{c.join}</strong>{c.signedOut2}
        </p>
      )}

      {signedIn && classes.length === 0 && (
        <p className="mt-3 text-sm text-gray-400">{c.none}</p>
      )}

      {classes.length > 0 && (
        <ul className="mt-4 divide-y divide-white/10">
          {classes.map((cls) => (
            <li key={cls.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <Link href={`/workspace-q/${cls.id}`} className="font-semibold text-white hover:underline">
                  {cls.name}
                </Link>
                <p className="text-xs text-gray-400">{c.roles[cls.roleLabel] ?? cls.roleLabel}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/workspace-q/${cls.id}`} className={pill}>
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {c.open}
                </Link>
                <Link href={`/workspace-q/${cls.id}/files`} className={pill}>
                  <FolderOpen className="h-4 w-4" aria-hidden="true" />
                  {c.files}
                </Link>
                {cls.staff && (
                  <Link href={`/workspace-q/${cls.id}/manage`} className={pill}>
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    {c.manage}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {admin && (
        <div className="mt-5 border-t border-white/10 pt-5">
          <CreateClassForm copyOptions={classes.map((cls) => ({ id: cls.id, name: cls.name }))} />
        </div>
      )}
    </section>
  );
}
