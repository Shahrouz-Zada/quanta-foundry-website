import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/auth';
import { contentDisposition } from '@/lib/workspace-files';
import { getClassViewer } from '@/lib/workspace-files-server';
import { certificateById } from '@/lib/certificates-server';
import { buildCertificatePdf } from '@/lib/certificate-pdf';
import { certificateFileName } from '@/lib/certificates';
import { getLang } from '@/lib/lang-server';
import { SITE_URL } from '@/lib/constants';

export const dynamic = 'force-dynamic';

/** A certificate as a PDF, in the page's language: for its holder, or the class's staff. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) return new NextResponse('Not found', { status: 404 });
  const c = await certificateById(id);
  if (!c) return new NextResponse('Not found', { status: 404 });
  let allowed = c.userId === session.user.id && !c.revokedAt;
  if (!allowed && c.offeringId) {
    const check = await getClassViewer(c.offeringId);
    allowed = check.status === 'ok' && check.viewer.role === 'staff';
  }
  if (!allowed) return new NextResponse('Not found', { status: 404 });

  const q = req.nextUrl.searchParams.get('lang');
  const lang = q === 'fr' || q === 'en' ? q : await getLang();
  const pdf = await buildCertificatePdf({ ...c, issuedAt: new Date(c.issuedAt) }, lang, `${SITE_URL}/certificates/${c.code}`);
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': contentDisposition('attachment', certificateFileName(c)),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
