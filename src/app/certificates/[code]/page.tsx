import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BadgeCheck, CircleSlash } from 'lucide-react';
import { verifyCertificate, type CertificateView } from '@/lib/certificates-server';
import { certificateWords, normalizeCode } from '@/lib/certificates';
import { getLang } from '@/lib/lang-server';

const COPY = {
  en: {
    meta: 'Certificate check · Quanta Foundry',
    verified: 'Verified certificate',
    verifiedNote: 'This certificate was issued by Quanta Foundry and is valid.',
    withdrawn: 'This certificate is no longer valid',
    withdrawnNote: 'Quanta Foundry withdrew it. For questions, write to contact@quantafoundry.com.',
    code: 'Certificate code',
  },
  fr: {
    meta: 'Vérification de certificat · Quanta Foundry',
    verified: 'Certificat vérifié',
    verifiedNote: 'Ce certificat a été délivré par Quanta Foundry et il est valide.',
    withdrawn: 'Ce certificat n’est plus valide',
    withdrawnNote: 'Quanta Foundry l’a retiré. Pour toute question : contact@quantafoundry.com.',
    code: 'Code du certificat',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  // Shared only by its holder: not listed by search engines.
  return { title: COPY[await getLang()].meta, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

/** The public check of a certificate: what it says, if its holder left the page on. */
export default async function CertificateCheckPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalizeCode(decodeURIComponent(raw));
  if (!code) notFound();
  const result = await verifyCertificate(code);
  if (!result) notFound();
  const lang = await getLang();
  const c = COPY[lang];

  return (
    <div className="flex min-h-screen items-start justify-center bg-[#0A1929] px-4 pb-20 pt-28 text-white sm:px-6">
      {result.state === 'withdrawn' ? (
        <div className="w-full max-w-xl space-y-3 rounded-2xl border border-red-400/30 bg-red-500/5 p-8 text-center" data-testid="cert-withdrawn">
          <CircleSlash className="mx-auto h-10 w-10 text-red-300" aria-hidden="true" />
          <h1 className="text-2xl font-bold">{c.withdrawn}</h1>
          <p className="text-sm text-gray-400">{c.withdrawnNote}</p>
          <p className="font-mono text-xs text-gray-500">{code}</p>
        </div>
      ) : (
        <Valid certificate={result.certificate} lang={lang} />
      )}
    </div>
  );
}

function Valid({ certificate: cert, lang }: { certificate: CertificateView; lang: 'en' | 'fr' }) {
  const c = COPY[lang];
  const w = certificateWords({ ...cert, issuedAt: new Date(cert.issuedAt) }, lang);
  return (
    <article className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-white/[0.03]" data-testid="cert-valid">
      <p className="flex items-center gap-2 bg-emerald-500/10 px-6 py-3 text-sm font-semibold text-emerald-300">
        <BadgeCheck className="h-5 w-5" aria-hidden="true" />
        {c.verified}
      </p>
      <div className="space-y-4 px-6 py-8 text-center sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">Quanta Foundry{w.subtitle ? ` · ${w.subtitle}` : ''}</p>
        <h1 className="text-2xl font-bold sm:text-3xl">{w.title}</h1>
        <p className="text-sm text-gray-400">{w.intro}</p>
        <p className="font-serif text-3xl italic text-white sm:text-4xl" data-testid="cert-name">
          {cert.name}
        </p>
        <p className="text-gray-200">{w.body}</p>
        {w.awards && <p className="font-semibold text-[#D4AF37]">{w.awards}</p>}
        <p className="text-sm text-gray-400">
          {w.issued}
          {w.issuer && <> · {w.issuer}</>}
        </p>
      </div>
      <div className="border-t border-white/5 px-6 py-4 text-center text-xs text-gray-500">
        {c.verifiedNote} {c.code}: <span className="font-mono">{cert.code}</span>
      </div>
    </article>
  );
}
