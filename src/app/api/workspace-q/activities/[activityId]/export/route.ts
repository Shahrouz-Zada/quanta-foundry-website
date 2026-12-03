import { NextResponse, type NextRequest } from 'next/server';
import { audit, getClassViewer, studentFilesToken } from '@/lib/workspace-files-server';
import { activitiesDb, loadActivity } from '@/lib/workspace-activities-server';
import { activityExportEntries } from '@/lib/class-export-server';
import { zipSafeName, zipStream } from '@/lib/zip-stream';
import { contentDisposition } from '@/lib/workspace-files';

// Staff: every team's (or student's) answer to one activity as a ZIP — answers,
// links and attached files — sent piece by piece so large classes stream out.

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(_request: NextRequest, { params }: { params: Promise<{ activityId: string }> }) {
  const { activityId } = await params;
  const activity = await loadActivity(activityId);
  if (!activity) return new NextResponse('Not found', { status: 404 });
  const check = await getClassViewer(activity.offeringId);
  if (check.status === 'signed-out') return new NextResponse('Sign in first.', { status: 401 });
  if (check.status !== 'ok' || check.viewer.role !== 'staff') return new NextResponse('Not found', { status: 404 });
  const token = studentFilesToken();
  if (!token) return new NextResponse('File storage is not connected.', { status: 503 });

  await audit(activitiesDb, {
    offeringId: activity.offeringId, actorId: check.user.id, action: 'activity.export', entity: 'Activity', entityId: activity.id, details: {},
  });
  const name = `${zipSafeName(activity.titleEn, 'activity')} - all answers ${new Date().toISOString().slice(0, 10)}.zip`;
  return new NextResponse(zipStream(activityExportEntries(activity, token)), {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': contentDisposition('attachment', name),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
