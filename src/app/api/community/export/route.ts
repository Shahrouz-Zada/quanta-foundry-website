import { NextRequest, NextResponse } from 'next/server';
import { communityDb as db, communityViewer } from '@/lib/community-server';
import { buildCsv, readPollOptions } from '@/lib/community';

export const dynamic = 'force-dynamic';

/**
 * Administrator-only CSV exports for Quanta Community:
 * - GET /api/community/export?kind=members
 * - GET /api/community/export?kind=poll&eventId=<id>
 */
export async function GET(req: NextRequest) {
  const viewer = await communityViewer();
  if (!viewer?.admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const kind = req.nextUrl.searchParams.get('kind') ?? 'members';
  const today = new Date().toISOString().slice(0, 10);

  if (kind === 'poll') {
    const eventId = req.nextUrl.searchParams.get('eventId') ?? '';
    if (!eventId) {
      return NextResponse.json({ error: 'Missing eventId' }, { status: 400 });
    }
    const event = await db.communityEvent.findUnique({
      where: { id: eventId },
      include: {
        pollResponses: { orderBy: { updatedAt: 'desc' } },
      },
    });
    if (!event) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const options = readPollOptions(event.pollOptions);
    const labelById = new Map(options.map((o) => [o.id, o.labelEn]));

    const headers = [
      'Name',
      'Email',
      'Selected Time Slots',
      ...options.map((o) => o.labelEn),
      'Submitted At (UTC)',
      'Last Updated (UTC)',
    ];

    const rows = event.pollResponses.map((r) => {
      const labels = r.selectedOptionIds.map((id) => labelById.get(id) ?? id).join(' | ');
      return [
        r.name,
        r.email,
        labels,
        ...options.map((o) => (r.selectedOptionIds.includes(o.id) ? 'Yes' : 'No')),
        r.createdAt.toISOString(),
        r.updatedAt.toISOString(),
      ];
    });

    const csv = buildCsv(headers, rows);
    const filename = `quanta-community-poll-${event.slug}-${today}.csv`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  // Default: community member registrations CSV
  const members = await db.communityMember.findMany({
    orderBy: { createdAt: 'desc' },
  });

  const headers = [
    'Name',
    'Email',
    'Affiliation',
    'Areas of Interest',
    'Invitation Consent (GDPR Opt-In)',
    'Consent Updated At (UTC)',
    'Workspace Q Account Linked',
    'Registered At (UTC)',
  ];

  const rows = members.map((m) => [
    m.name,
    m.email,
    m.affiliation,
    m.interests.join(', '),
    m.inviteConsent ? 'Yes' : 'No',
    m.consentUpdatedAt.toISOString(),
    m.userId ? 'Yes' : 'No',
    m.createdAt.toISOString(),
  ]);

  const csv = buildCsv(headers, rows);
  const filename = `quanta-community-participants-${today}.csv`;
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
