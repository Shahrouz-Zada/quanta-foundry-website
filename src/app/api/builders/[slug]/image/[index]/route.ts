import { NextResponse, type NextRequest } from 'next/server';
import { get } from '@vercel/blob';
import { buildersDb } from '@/lib/builders-server';
import { readPublished } from '@/lib/builders';
import { studentFilesToken } from '@/lib/workspace-files-server';

// The images of a published Q Builders project page: public, like the page.
// Only the copies made when staff published it are served (never a student's
// file directly); unpublished pages answer "not found".

export const dynamic = 'force-dynamic';

const NOT_FOUND = () => new NextResponse('Not found', { status: 404 });

export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string; index: string }> }) {
  const { slug, index } = await params;
  const row = await buildersDb.showcaseProject.findUnique({ where: { slug }, select: { published: true, publishedAt: true } });
  const image = row?.publishedAt ? readPublished(row.published)?.images[Number(index) - 1] : undefined;
  if (!image || !/^[1-9]$/.test(index)) return NOT_FOUND();
  const token = studentFilesToken();
  if (!token) return NOT_FOUND();
  const stored = await get(image.pathname, { access: 'private', token, useCache: false }).catch(() => null);
  if (!stored || stored.statusCode !== 200 || !stored.stream) return NOT_FOUND();
  return new NextResponse(stored.stream, {
    status: 200,
    headers: {
      'Content-Type': /^image\/(png|jpeg|gif|webp)$/.test(image.contentType) ? image.contentType : 'application/octet-stream',
      'Cache-Control': 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
}
