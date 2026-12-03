import { NextResponse, type NextRequest } from 'next/server';
import { getClassViewer } from '@/lib/workspace-files-server';
import { optedInRows } from '@/lib/builders-server';
import { csvRow } from '@/lib/class-export-server';
import { zipSafeName } from '@/lib/zip-stream';
import { contentDisposition } from '@/lib/workspace-files';

// Staff: the class's students who opted in to Q Builders (news, keeping their
// account, or opportunities from partners), to copy into an email tool.

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const check = await getClassViewer(offeringId);
  if (check.status === 'signed-out') return new NextResponse('Sign in first.', { status: 401 });
  if (check.status !== 'ok' || check.viewer.role !== 'staff') return new NextResponse('Not found', { status: 404 });
  const rows = await optedInRows(check.offering.id);
  const yes = (b: boolean) => (b ? 'yes' : 'no');
  const lines = [
    csvRow(['Name', 'Email', 'News from Q Builders', 'Keep account', 'Open to opportunities', 'Last change (UTC)']),
    ...rows.map((r) => csvRow([r.name, r.email, yes(r.news), yes(r.keepAccount), yes(r.opportunities), r.updatedAt?.toISOString().slice(0, 16).replace('T', ' ') ?? ''])),
  ];
  return new NextResponse('﻿' + lines.join('\r\n') + '\r\n', {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': contentDisposition('attachment', `${zipSafeName(check.offering.name, 'class')} - Q Builders.csv`),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
