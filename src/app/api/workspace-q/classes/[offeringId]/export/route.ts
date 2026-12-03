import { NextResponse, type NextRequest } from 'next/server';
import { audit, filesDb, getClassViewer, studentFilesToken } from '@/lib/workspace-files-server';
import { classActivitiesEntries, classFilesEntries } from '@/lib/class-export-server';
import { zipSafeName, zipStream } from '@/lib/zip-stream';
import { contentDisposition } from '@/lib/workspace-files';

// Staff: the whole class as a ZIP. `?what=activities` (default): every
// activity's answers, links and attached files. `?what=files`: everything in
// Files (team spaces and personal files, current versions).

export const dynamic = 'force-dynamic';
// A whole class on a slow connection.
export const maxDuration = 300;

export async function GET(request: NextRequest, { params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const check = await getClassViewer(offeringId);
  if (check.status === 'signed-out') return new NextResponse('Sign in first.', { status: 401 });
  if (check.status !== 'ok' || check.viewer.role !== 'staff') return new NextResponse('Not found', { status: 404 });
  const token = studentFilesToken();
  if (!token) return new NextResponse('File storage is not connected.', { status: 503 });
  const what = request.nextUrl.searchParams.get('what') === 'files' ? 'files' : 'activities';

  await audit(filesDb, {
    offeringId, actorId: check.user.id, action: 'class.export', entity: 'Offering', entityId: offeringId, details: { what },
  });
  const day = new Date().toISOString().slice(0, 10);
  const name = `${zipSafeName(check.offering.name, 'class')} - ${what === 'files' ? 'all files' : 'all activities'} ${day}.zip`;
  const entries = what === 'files' ? classFilesEntries(offeringId, token) : classActivitiesEntries(offeringId, token);
  return new NextResponse(zipStream(entries), {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': contentDisposition('attachment', name),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
