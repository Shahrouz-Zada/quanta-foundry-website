'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, FileBadge } from 'lucide-react';
import { issueCourseCertificates, issueProjectCertificates, withdrawCertificate } from '@/app/workspace-q/classes/certificates-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { awardLabel, formatIssued } from '@/lib/certificates';
import type { CertificateView } from '@/lib/certificates-server';
import { Button, ErrorText, useAction } from '@/components/workspace/files/ui';

/** Staff: issue course certificates to chosen students and project certificates to named members; withdraw one. */
export default function CertificatesPanel({
  offeringId,
  students,
  certificates,
  projectToIssue,
}: {
  offeringId: string;
  students: { id: string; name: string }[];
  certificates: CertificateView[];
  projectToIssue: number;
}) {
  const tx = useTx();
  const { lang } = useTranslation();
  const router = useRouter();
  const issue = useAction();
  const [picked, setPicked] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const courseOf = new Map(certificates.filter((c) => c.kind === 'course').map((c) => [c.userId, c]));
  const projectCerts = certificates.filter((c) => c.kind === 'project');
  const notIssued = students.filter((s) => !courseOf.get(s.id) || courseOf.get(s.id)!.revokedAt);
  const allPicked = notIssued.length > 0 && notIssued.every((s) => picked.includes(s.id));

  const after = (n: number | undefined) => {
    setPicked([]);
    setDone(n === 1 ? tx('1 certificate issued.') : tx('{n} certificates issued.', { n: n ?? 0 }));
    router.refresh();
  };

  return (
    <section className="space-y-5 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5" data-testid="certificates-panel">
      <div className="flex items-start gap-3">
        <FileBadge className="mt-0.5 h-5 w-5 shrink-0 text-[var(--wq-accent)]" aria-hidden="true" />
        <div>
          <h2 className="font-semibold text-[var(--wq-text)]">{tx('Certificates')}</h2>
          <p className="mt-1 text-sm text-[var(--wq-text-muted)]">
            {tx('Students find their certificates under My data: a PDF to download, a button to add it to their LinkedIn profile, and a public page where an employer can check it.')}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-[var(--wq-text)]">{tx('Course certificates')}</h3>
        <p className="text-xs text-[var(--wq-text-muted)]">{tx('Tick the students who completed the course.')}</p>
        {students.length === 0 ? (
          <p className="text-sm text-[var(--wq-text-muted)]">{tx('No students in this class.')}</p>
        ) : (
          <ul className="divide-y divide-[var(--wq-border)] rounded-lg border border-[var(--wq-border)]" data-testid="course-certs">
            {notIssued.length > 1 && (
              <li className="px-3 py-2">
                <label className="flex items-center gap-2 text-sm font-medium text-[var(--wq-text)]">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--wq-accent)]"
                    checked={allPicked}
                    onChange={(e) => setPicked(e.target.checked ? notIssued.map((s) => s.id) : [])}
                    data-testid="pick-all"
                  />
                  {tx('All students without a certificate')}
                </label>
              </li>
            )}
            {students.map((s) => {
              const c = courseOf.get(s.id);
              const valid = c && !c.revokedAt;
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2" data-testid="course-cert-row" data-student={s.name}>
                  <label className="flex items-center gap-2 text-sm text-[var(--wq-text)]">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[var(--wq-accent)]"
                      disabled={!!valid}
                      checked={!!valid || picked.includes(s.id)}
                      onChange={(e) => setPicked(e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id))}
                    />
                    {s.name}
                  </label>
                  {c && <CertStatus cert={c} lang={lang} />}
                </li>
              );
            })}
          </ul>
        )}
        <Button
          variant="primary"
          pending={issue.pending}
          disabled={picked.length === 0}
          onClick={() =>
            issue.run(async () => {
              const r = await issueCourseCertificates({ offeringId, userIds: picked });
              if (r.ok) after(r.count);
              return r;
            })
          }
          data-testid="issue-course"
        >
          {tx('Issue course certificates ({n})', { n: picked.length })}
        </Button>
      </div>

      <div className="space-y-2 border-t border-[var(--wq-border)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--wq-text)]">{tx('Project certificates')}</h3>
        <p className="text-xs text-[var(--wq-text-muted)]">
          {tx('For each member named on a published project page. The certificate lists the project’s awards and follows any change to them.')}
        </p>
        <Button
          variant="primary"
          pending={issue.pending}
          disabled={projectToIssue === 0}
          onClick={() =>
            issue.run(async () => {
              const r = await issueProjectCertificates({ offeringId });
              if (r.ok) after(r.count);
              return r;
            })
          }
          data-testid="issue-project"
        >
          {tx('Issue project certificates ({n} new)', { n: projectToIssue })}
        </Button>
        {projectCerts.length > 0 && (
          <ul className="divide-y divide-[var(--wq-border)] rounded-lg border border-[var(--wq-border)]" data-testid="project-certs">
            {projectCerts.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm" data-testid="project-cert-row" data-student={c.name}>
                <span className="text-[var(--wq-text)]">
                  {c.name} <span className="text-[var(--wq-text-muted)]">· {c.projectTitle}</span>
                  {c.awards.length > 0 && <span className="text-amber-800"> · {c.awards.map((k) => awardLabel(k, lang)).join(', ')}</span>}
                </span>
                <CertStatus cert={c} lang={lang} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {done && (
        <p role="status" className="text-sm text-emerald-700">
          {done}
        </p>
      )}
      <ErrorText>{issue.error}</ErrorText>
    </section>
  );
}

function CertStatus({ cert: c, lang }: { cert: CertificateView; lang: 'en' | 'fr' }) {
  const tx = useTx();
  const router = useRouter();
  const act = useAction();
  const [confirm, setConfirm] = useState(false);
  if (c.revokedAt) return <span className="text-xs text-red-700">{tx('Withdrawn')}</span>;
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs text-[var(--wq-text-muted)]">
      <span>{tx('Issued on {date}', { date: formatIssued(new Date(c.issuedAt), lang) })}</span>
      <a href={`/api/certificates/${c.id}/pdf`} className="inline-flex items-center gap-1 font-medium text-[var(--wq-accent)] hover:underline">
        <Download className="h-3 w-3" aria-hidden="true" />
        PDF
      </a>
      {confirm ? (
        <>
          <Button size="sm" variant="danger" pending={act.pending} onClick={() => act.run(() => withdrawCertificate({ certificateId: c.id }), () => router.refresh())} data-testid="withdraw-confirm">
            {tx('Withdraw')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
            {tx('Cancel')}
          </Button>
        </>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => setConfirm(true)} data-testid="withdraw">
          {tx('Withdraw')}
        </Button>
      )}
      <ErrorText>{act.error}</ErrorText>
    </span>
  );
}
