'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Loader2 } from 'lucide-react';
import { joinClass, switchAccountTo } from '@/app/workspace-q/classes/actions';
import { useCopy } from '@/lib/i18n';

const COPY = {
  en: {
    name: 'Your full name', namePh: 'First and last name', nameNote: 'Your instructor and your classmates will see this name.',
    code: 'Class pass code',
    dataTitle: 'Your data in this class', dataShort: 'Used only for this course, deleted on a set date.',
    data1: 'Workspace Q keeps your name, your email, your team, and the files, answers and messages you add. Your instructor sees them; your team sees team work. They are used only for this course and deleted on the date your instructor sets. You can download your work or delete your account at any time from ',
    myData: 'My data', details: 'Details',
    join: 'Join class',
    signedIn: 'Signed in as', other: 'Use a different Google account',
  },
  fr: {
    name: 'Vos prénom et nom', namePh: 'Prénom et nom', nameNote: 'Votre enseignant et vos camarades verront ce nom.',
    code: 'Code d’accès de la classe',
    dataTitle: 'Vos données dans cette classe', dataShort: 'Utilisées uniquement pour ce cours, supprimées à une date fixée.',
    data1: 'Workspace Q conserve votre nom, votre e-mail, votre équipe et les fichiers, réponses et messages que vous ajoutez. Votre enseignant les voit ; votre équipe voit le travail d’équipe. Ils servent uniquement à ce cours et sont supprimés à la date fixée par votre enseignant. Vous pouvez à tout moment télécharger votre travail ou supprimer votre compte depuis ',
    myData: 'Mes données', details: 'Détails',
    join: 'Rejoindre la classe',
    signedIn: 'Connecté en tant que', other: 'Utiliser un autre compte Google',
  },
};

/** Student step 2: full name + pass code (step 1 is signing in with Google). */
export default function JoinForm({
  initialName,
  initialCode,
  email,
  returnTo,
}: {
  initialName: string;
  initialCode: string;
  email: string;
  returnTo: string;
}) {
  const router = useRouter();
  const c = useCopy(COPY);
  const [name, setName] = useState(initialName);
  const [code, setCode] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const input =
    'w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2.5 text-slate-50 placeholder:text-slate-500 ' +
    'focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40';

  return (
    <form
      className="space-y-4 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const result = await joinClass({ fullName: name, code });
          if (result.ok && result.offeringId) router.push(`/workspace-q/${result.offeringId}`);
          else if (!result.ok) setError(result.error);
        });
      }}
    >
      <div>
        <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-slate-200">
          {c.name}
        </label>
        <input
          id="fullName"
          className={input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          maxLength={80}
          placeholder={c.namePh}
          required
        />
        <p className="mt-1 text-xs text-slate-400">{c.nameNote}</p>
      </div>
      <div>
        <label htmlFor="code" className="mb-1 block text-sm font-medium text-slate-200">
          {c.code}
        </label>
        <input
          id="code"
          className={`${input} font-mono text-lg uppercase tracking-[0.2em]`}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={16}
          placeholder="ABCD-EFGH"
          required
        />
      </div>
      <details data-testid="privacy-notice" className="group rounded-md border border-slate-700 bg-slate-900/60 text-xs leading-relaxed text-slate-300">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 font-semibold text-slate-100 [&::-webkit-details-marker]:hidden">
          <span>
            {c.dataTitle}
            <span className="ml-2 font-normal text-slate-400">{c.dataShort}</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <p className="px-3 pb-2.5">
          {c.data1}<strong>{c.myData}</strong>.{' '}
          <Link href="/workspace-q/privacy" target="_blank" rel="noopener" className="underline hover:text-slate-100">
            {c.details}
          </Link>
        </p>
      </details>
      {error && (
        <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || !name.trim() || !code.trim()}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {c.join}
      </button>
      <p className="text-center text-xs text-slate-400">
        {c.signedIn} <strong className="text-slate-200">{email}</strong>.{' '}
        <button
          type="button"
          className="underline hover:text-slate-200"
          onClick={() => start(async () => { await switchAccountTo(returnTo); })}
        >
          {c.other}
        </button>
      </p>
    </form>
  );
}
