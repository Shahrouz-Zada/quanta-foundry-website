'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { useCopy } from '@/lib/i18n';

const COPY = {
  en: {
    deleted: 'Your account was deleted.',
    title: 'Sign in to Workspace Q',
    joining: 'Step 1 of 2: sign in with Google. Next you will enter your full name and the class pass code.',
    normal: 'Sign in with the Google account associated with your enrollment.',
    google: 'Continue with Google',
    note: 'Google only tells Workspace Q your name and email address, to sign you in.',
    how: 'How your data is handled',
  },
  fr: {
    deleted: 'Votre compte a été supprimé.',
    title: 'Se connecter à Workspace Q',
    joining: 'Étape 1 sur 2 : connectez-vous avec Google. Vous saisirez ensuite vos prénom et nom et le code d’accès de la classe.',
    normal: 'Connectez-vous avec le compte Google associé à votre inscription.',
    google: 'Continuer avec Google',
    note: 'Google transmet seulement votre nom et votre adresse e-mail à Workspace Q, pour vous connecter.',
    how: 'Comment vos données sont traitées',
  },
};

function SignInContent() {
  const c = useCopy(COPY);
  const searchParams = useSearchParams();
  // Fall back to the dashboard only if there's genuinely nowhere else to send them.
  const callbackUrl = searchParams.get('callbackUrl') || '/workspace-q';
  const joining = searchParams.get('join') === '1';
  const deleted = searchParams.get('deleted') === '1';

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-950 text-slate-50">
      <div className="w-full max-w-sm space-y-6 text-center">
        {deleted && (
          <p role="status" className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200">
            {c.deleted}
          </p>
        )}
        <h1 className="text-2xl font-semibold">{c.title}</h1>
        <p className="text-sm text-slate-400">
          {joining ? c.joining : c.normal}
        </p>
        <button
          type="button"
          onClick={() => signIn('google', { callbackUrl })}
          className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-white transition hover:bg-blue-700 font-medium"
        >
          {c.google}
        </button>
        <p className="text-xs text-slate-500">
          {c.note}{' '}
          <Link href="/workspace-q/privacy" className="underline hover:text-slate-300">
            {c.how}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function WorkspaceQSignInPage() {
  // useSearchParams() needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <SignInContent />
    </Suspense>
  );
}
