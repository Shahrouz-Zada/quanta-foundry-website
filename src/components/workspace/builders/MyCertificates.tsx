'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Download, Link2, Linkedin } from 'lucide-react';
import { setCertificateLink } from '@/app/workspace-q/classes/certificates-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { addToLinkedInUrl, awardLabel, formatIssued } from '@/lib/certificates';
import type { CertificateView } from '@/lib/certificates-server';
import { Button, ErrorText, useAction } from '@/components/workspace/files/ui';

/** "My data": the student's certificates, with the PDF, LinkedIn, and the public verification page. */
export default function MyCertificates({ certificates, siteUrl }: { certificates: CertificateView[]; siteUrl: string }) {
  return (
    <ul className="space-y-2">
      {certificates.map((c) => (
        <CertificateRow key={c.id} cert={c} siteUrl={siteUrl} />
      ))}
    </ul>
  );
}

function CertificateRow({ cert: c, siteUrl }: { cert: CertificateView; siteUrl: string }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const router = useRouter();
  const act = useAction();
  const [copied, setCopied] = useState(false);
  const verifyUrl = `${siteUrl}/certificates/${c.code}`;
  const button = 'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium';
  return (
    <li className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4" data-testid="my-certificate" data-kind={c.kind}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">
          {c.kind === 'course' ? tx('Course certificate') : tx('Project certificate')}
        </p>
        <p className="font-semibold text-slate-100">{c.kind === 'course' ? c.courseName : c.projectTitle}</p>
        <p className="text-xs text-slate-400">
          {c.kind === 'project' && `${c.courseName} · `}
          {tx('Issued on {date}', { date: formatIssued(new Date(c.issuedAt), lang) })} · {c.code}
        </p>
        {c.awards.length > 0 && <p className="text-sm text-amber-300">{c.awards.map((k) => awardLabel(k, lang)).join(' · ')}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`/api/certificates/${c.id}/pdf`} className={`${button} bg-blue-600 text-white hover:bg-blue-700`} data-testid="cert-pdf">
          <Download className="h-4 w-4" aria-hidden="true" />
          {tx('Download the PDF')}
        </a>
        <a
          href={addToLinkedInUrl({ ...c, issuedAt: new Date(c.issuedAt) }, verifyUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${button} bg-[#0A66C2] text-white hover:bg-[#004182]`}
          data-testid="cert-linkedin"
        >
          <Linkedin className="h-4 w-4" aria-hidden="true" />
          {tx('Add to my LinkedIn profile')}
        </a>
        {c.publicLink && (
          <button
            type="button"
            className={`${button} border border-slate-700 text-slate-200 hover:border-slate-500`}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(verifyUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                window.prompt(tx('Copy the verification link'), verifyUrl);
              }
            }}
            data-testid="cert-copy"
          >
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Link2 className="h-4 w-4" aria-hidden="true" />}
            {copied ? tx('Link copied') : tx('Copy the verification link')}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <span data-testid="cert-link-state">
          {c.publicLink
            ? tx('Public verification page: on. Anyone with the link can check your name, the course and the date.')
            : tx('Public verification page: off. The link shows nothing; LinkedIn and employers can’t check it.')}
        </span>
        <Button size="sm" pending={act.pending} onClick={() => act.run(() => setCertificateLink({ certificateId: c.id, on: !c.publicLink }), () => router.refresh())} data-testid="cert-link-toggle">
          {c.publicLink ? tx('Turn off') : tx('Turn on')}
        </Button>
      </div>
      <ErrorText>{act.error}</ErrorText>
    </li>
  );
}
