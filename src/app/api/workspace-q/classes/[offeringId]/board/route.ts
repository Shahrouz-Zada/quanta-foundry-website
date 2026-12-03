import { NextResponse, type NextRequest } from 'next/server';
import { getClassViewer } from '@/lib/workspace-files-server';
import { boardExportRows } from '@/lib/live-board-server';
import { csvRow } from '@/lib/class-export-server';
import { zipSafeName } from '@/lib/zip-stream';
import { contentDisposition } from '@/lib/workspace-files';

// Staff: every live-board day of the class as a CSV (one row per student and
// day): attendance, role, personal points, exit quiz, team score and bonuses.

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const check = await getClassViewer(offeringId);
  if (check.status === 'signed-out') return new NextResponse('Sign in first.', { status: 401 });
  if (check.status !== 'ok' || check.viewer.role !== 'staff') return new NextResponse('Not found', { status: 404 });
  const rows = await boardExportRows(check.offering.id);
  const lines = [
    csvRow(['Day', 'Team', 'Student', 'Attendance', 'Role', 'Personal points', 'Exit quiz %', 'Team score', 'All in', 'Quiz bonus']),
    ...rows.map((r) => csvRow(r)),
  ];
  const name = `${zipSafeName(check.offering.name, 'class')} - live board.csv`;
  return new NextResponse('﻿' + lines.join('\r\n') + '\r\n', {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': contentDisposition('attachment', name),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
