import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import qrcode from 'qrcode-generator';
import { getClassViewer, offeringIdForSlug } from '@/lib/workspace-files-server';
import { BUILDERS_NAME } from '@/lib/builders';
import { getTx } from '@/lib/lang-server';
import FullScreenFrame from '@/components/workspace/builders/FullScreenFrame';

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${BUILDERS_NAME} · Workspace Q`, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

/** Staff: the invitation on the projector, with a QR code students scan with their phones. */
export default async function BuildersInvitePage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const check = await getClassViewer(offeringId);
  if (check.status === 'signed-out') {
    redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent(`/workspace-q/${offeringId}/builders/invite`)}`);
  }
  if (check.status === 'not-found') {
    const id = await offeringIdForSlug(offeringId);
    if (id) redirect(`/workspace-q/${id}/builders/invite`);
    notFound();
  }
  if (check.status !== 'ok' || check.viewer.role !== 'staff') redirect(`/workspace-q/${offeringId}/builders`);
  const tx = await getTx();

  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'www.quantafoundry.com';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  const url = `${proto}://${host}/workspace-q/${check.offering.id}/builders`;
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });

  return (
    <FullScreenFrame label={tx('Full screen')}>
      <div className="flex min-h-full flex-col items-center justify-center gap-8 bg-[var(--wq-canvas)] px-6 py-10 text-center lg:flex-row lg:gap-16 lg:text-left">
        <div className="max-w-xl space-y-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-[var(--wq-accent)]">{check.offering.name}</p>
          <h1 className="text-4xl font-bold text-[var(--wq-text)] sm:text-6xl">{tx('Join {name}', { name: BUILDERS_NAME })}</h1>
          <p className="text-xl text-[var(--wq-text-muted)] sm:text-2xl">{tx('The Quanta Foundry builders community')}</p>
          <ol className="space-y-2 text-lg text-[var(--wq-text)] sm:text-xl">
            <li>{tx('1. Scan the code with your phone.')}</li>
            <li>{tx('2. Choose whether to stay in touch. Each choice is optional.')}</li>
            <li>{tx('3. With your team, prepare your project page.')}</li>
          </ol>
        </div>
        <div className="space-y-3">
          <div
            className="mx-auto w-64 rounded-2xl bg-white p-4 shadow-lg sm:w-80 [&_svg]:h-auto [&_svg]:w-full"
            role="img"
            aria-label={tx('QR code to the invitation')}
            data-testid="invite-qr"
            data-url={url}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <p className="break-all text-center font-mono text-sm text-[var(--wq-text-muted)]">{url.replace(/^https?:\/\//, '')}</p>
        </div>
      </div>
    </FullScreenFrame>
  );
}
