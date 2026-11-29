import { NextResponse, type NextRequest } from 'next/server';
import { getClassViewer } from '@/lib/workspace-files-server';
import { loadActivity } from '@/lib/workspace-activities-server';
import { csvLine, marksForExport } from '@/lib/grading-server';
import { contentDisposition } from '@/lib/workspace-files';
import { readGrading } from '@/lib/grading';
import { zipSafeName } from '@/lib/zip-stream';

// Staff: the marks of one activity as a CSV file (one row per student), to
// copy into the university's grade system. Opens in Excel with accents.

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ activityId: string }> }) {
  const { activityId } = await params;
  const activity = await loadActivity(activityId);
  if (!activity) return new NextResponse('Not found', { status: 404 });
  const check = await getClassViewer(activity.offeringId);
  if (check.status === 'signed-out') return new NextResponse('Sign in first.', { status: 401 });
  if (check.status !== 'ok' || check.viewer.role !== 'staff' || !readGrading(activity.grading)) return new NextResponse('Not found', { status: 404 });

  const rows = await marksForExport(activity);
  const team = activity.submitter === 'TEAM';
  const lines = [
    csvLine(['Student', 'Email', ...(team ? ['Team'] : []), 'Mark /20', ...(team ? ['Team mark /20', 'Reason for own mark'] : []), 'Comment']),
    ...rows.map((r) =>
      csvLine([r.student, r.email, ...(team ? [r.team] : []), r.mark, ...(team ? [r.teamMark ?? r.mark, r.reason] : []), r.comment]),
    ),
  ];
  const csv = '\uFEFF' + lines.join('\r\n') + '\r\n';
  const name = `${zipSafeName(activity.titleEn, 'activity')} - marks.csv`;
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': contentDisposition('attachment', name),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
