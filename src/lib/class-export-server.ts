import 'server-only';

// =============================================================================
// Workspace Q · "Download all work" for staff: a ZIP of one activity (one
// folder per team, or per student for individual activities) or of the whole
// class (every activity, or everything in Files). Built entry by entry, so a
// large class streams out without sitting in memory (lib/zip-stream.ts).
// =============================================================================

import type { PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { filesOfField, readConfig, type ActivityConfig, type ActivityKind, type Answers, type AttachedFile } from '@/lib/workspace-activities';
import { loadReview, type LoadedActivity, type ReviewRow } from '@/lib/workspace-activities-server';
import { linksMarkdown, submissionMarkdown } from '@/lib/privacy';
import { readStored } from '@/lib/privacy-server';
import { uniqueNamer, zipSafeName, type ZipEntry } from '@/lib/zip-stream';

const db = prisma as PrismaClient;

/** "2026-12-03 14:05" in Paris time: what the instructor sees on the site. */
export function parisStamp(d: Date | string | null): string {
  if (!d) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(d));
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  return `${p('year')}-${p('month')}-${p('day')} ${p('hour')}:${p('minute')}`;
}

/** One CSV cell; text that a spreadsheet would run as a formula is neutralised. */
function cell(v: string | number | null): string {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
export const csvRow = (values: (string | number | null)[]) => values.map(cell).join(',');

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** The web addresses of an answer, with the question they answer. */
export function answerLinks(kind: ActivityKind, config: ActivityConfig, answers: Answers): { label: string; url: string }[] {
  if (kind === 'LINK') return answers.url?.trim() ? [{ label: 'Link', url: answers.url.trim() }] : [];
  if (kind !== 'FORM') return [];
  return config.fields
    .filter((f) => f.type === 'link' && (answers.values[f.id] ?? '').trim())
    .map((f) => ({ label: f.labelEn, url: answers.values[f.id].trim() }));
}

/** A small page with the links, clickable (only http and https addresses become links). */
export function linksHtml(title: string, links: { label: string; url: string }[]): string {
  const items = links
    .map(({ label, url }) => {
      const safe = /^https?:\/\//i.test(url);
      return `<li><strong>${escapeHtml(label)}</strong>: ${safe ? `<a href="${escapeHtml(url)}" rel="noopener noreferrer">${escapeHtml(url)}</a>` : escapeHtml(url)}</li>`;
    })
    .join('\n');
  return `<!doctype html>\n<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>\n<body style="font-family:sans-serif">\n<h1>${escapeHtml(title)}</h1>\n<ul>\n${items}\n</ul>\n</body></html>\n`;
}

/** Where each attached file goes inside a team's (or student's) folder. */
export function attachedFolders(kind: ActivityKind, config: ActivityConfig, answers: Answers): { folder: string; files: AttachedFile[] }[] {
  const files = answers.files ?? [];
  if (files.length === 0) return [];
  if (kind !== 'FORM') return [{ folder: 'files', files }];
  const out: { folder: string; files: AttachedFile[] }[] = [];
  const name = uniqueNamer();
  const fileFields = config.fields.filter((f) => f.type === 'file');
  for (const f of fileFields) {
    const here = filesOfField(answers, f.id);
    if (here.length) out.push({ folder: name(zipSafeName(f.labelEn, 'files')), files: here });
  }
  const known = new Set(fileFields.map((f) => f.id));
  const others = files.filter((x) => !x.fieldId || !known.has(x.fieldId));
  if (others.length) out.push({ folder: name('other files'), files: others });
  return out;
}

const STATUS: Record<string, string> = { 'not-started': 'Not started', 'in-progress': 'In progress (not submitted)', submitted: 'Submitted', late: 'Submitted late' };

/**
 * One activity: `submissions.csv` (every team or student, with status), then a
 * folder per team or student who saved anything, holding `answer.md`, the
 * links (`links.html`) and the attached files in the version handed in.
 */
export async function* activityEntries(activity: LoadedActivity, token: string, prefix = '', missing: string[] = []): AsyncGenerator<ZipEntry> {
  const config = readConfig(activity.config);
  const rows = await loadReview(activity);
  const team = activity.submitter === 'TEAM';
  const folderOf = new Map<string, string>();
  const name = uniqueNamer();
  for (const r of rows) if (r.submission.id) folderOf.set(r.ownerKey, name(zipSafeName(r.label, team ? 'team' : 'student')));

  const versionIds = rows.flatMap((r) => (r.submission.answers.files ?? []).map((f) => f.versionId));
  const stored = new Map(
    (await db.studentFileVersion.findMany({ where: { id: { in: versionIds } }, select: { id: true, blobPathname: true, createdAt: true } })).map((v) => [v.id, v]),
  );

  const header = [team ? 'Team' : 'Student', team ? 'Members' : 'Email', 'Status', 'Submitted (Paris time)', 'Last saved (Paris time)', 'Last saved by', 'Files attached', 'Folder'];
  const lines = [csvRow(header)];
  for (const r of rows) {
    const s = r.submission;
    lines.push(csvRow([r.label, r.members.join(', '), STATUS[s.status] ?? s.status, parisStamp(s.submittedAt), parisStamp(s.lastSavedAt), s.lastSavedBy, (s.answers.files ?? []).length, folderOf.get(r.ownerKey) ?? '']));
  }
  yield { name: `${prefix}submissions.csv`, data: '﻿' + lines.join('\r\n') + '\r\n', date: new Date() };

  for (const r of rows as ReviewRow[]) {
    const folder = folderOf.get(r.ownerKey);
    if (!folder) continue;
    const s = r.submission;
    const lastSaved = s.lastSavedAt ? new Date(s.lastSavedAt) : null;
    const owner = team ? `${r.label} (${r.members.join(', ') || 'no members'})` : `${r.label} (${r.members.join(', ')})`;
    const md = submissionMarkdown({
      activityTitle: activity.titleEn, kind: activity.kind, owner,
      submittedAt: s.submittedAt ? new Date(s.submittedAt) : null, lastSavedAt: lastSaved, config, answers: s.answers,
    });
    const status = `- Status: ${STATUS[s.status] ?? s.status}${s.lastSavedBy ? ` · last saved by ${s.lastSavedBy}` : ''}`;
    yield { name: `${prefix}${folder}/answer.md`, data: md.replace(/\n\n/, `\n\n${status}\n`), date: lastSaved ?? undefined };

    const links = answerLinks(activity.kind, config, s.answers);
    if (links.length) yield { name: `${prefix}${folder}/links.html`, data: linksHtml(`${activity.titleEn} · ${r.label}`, links), date: lastSaved ?? undefined };

    for (const group of attachedFolders(activity.kind, config, s.answers)) {
      const fileName = uniqueNamer();
      for (const f of group.files) {
        const v = stored.get(f.versionId);
        const path = `${prefix}${folder}/${group.folder}/${fileName(zipSafeName(f.fileName))}`;
        if (!v) {
          missing.push(path);
          continue;
        }
        yield { name: path, date: v.createdAt, data: async () => (await readStored(v.blobPathname, token)) ?? (missing.push(path), null) };
      }
    }
  }
}

function missingNote(missing: string[]): ZipEntry | null {
  if (missing.length === 0) return null;
  return {
    name: 'MISSING FILES.txt',
    data: ['These files could not be read from storage and are not in this ZIP:', '', ...missing].join('\r\n'),
    date: new Date(),
  };
}

/** The ZIP of one activity. */
export async function* activityExportEntries(activity: LoadedActivity, token: string): AsyncGenerator<ZipEntry> {
  const missing: string[] = [];
  yield* activityEntries(activity, token, '', missing);
  const note = missingNote(missing);
  if (note) yield note;
}

/** Activities of a class in the order of the class page: by session, then their own order. */
async function classActivities(offeringId: string) {
  return db.activity.findMany({
    where: { offeringId },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    include: { session: { select: { number: true } } },
  });
}

/** Every activity of the class, one folder each ("S1 - Mission 4"), with the same contents as one activity's ZIP. */
export async function* classActivitiesEntries(offeringId: string, token: string): AsyncGenerator<ZipEntry> {
  const offering = await db.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { name: true } });
  const all = (await classActivities(offeringId)).sort((a, b) => (a.session?.number ?? 1e6) - (b.session?.number ?? 1e6));
  const withAnswers = new Set(
    (await db.activitySubmission.groupBy({ by: ['activityId'], where: { offeringId } })).map((g) => g.activityId),
  );
  const activities = all.filter((a) => withAnswers.has(a.id));
  const now = new Date();
  yield {
    name: 'README.txt',
    data: [
      `All activity answers of "${offering.name}" (Workspace Q, Quanta Foundry)`,
      `Exported on ${parisStamp(now)} (Paris time)`,
      '',
      'One folder per activity. In each:',
      '  submissions.csv   every team or student, with status and times',
      '  <team or student>/answer.md    their answers',
      '  <team or student>/links.html   the links they gave, clickable',
      '  <team or student>/<question>/  the files they attached, as handed in',
      '',
      `Activities with answers: ${activities.length} of ${all.length}.`,
    ].join('\r\n'),
    date: now,
  };
  const folder = uniqueNamer();
  const missing: string[] = [];
  for (const a of activities) {
    const name = folder(zipSafeName(`${a.session ? `S${a.session.number}` : 'Course'} - ${a.titleEn}`, 'activity'));
    yield* activityEntries(a, token, `${name}/`, missing);
  }
  const note = missingNote(missing);
  if (note) yield note;
}

/** Everything in Files: each team's space and each student's personal files (current versions). */
export async function* classFilesEntries(offeringId: string, token: string): AsyncGenerator<ZipEntry> {
  const offering = await db.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { name: true } });
  const files = await db.studentFile.findMany({
    where: { offeringId },
    orderBy: { createdAt: 'asc' },
    select: {
      teamId: true,
      title: true,
      externalUrl: true,
      updatedAt: true,
      team: { select: { name: true, order: true } },
      owner: { select: { id: true, name: true, email: true } },
      versions: { orderBy: { createdAt: 'desc' }, take: 1, select: { blobPathname: true, fileName: true, createdAt: true } },
    },
  });
  const now = new Date();
  yield {
    name: 'README.txt',
    data: [
      `Everything in Files for "${offering.name}" (Workspace Q, Quanta Foundry)`,
      `Exported on ${parisStamp(now)} (Paris time)`,
      '',
      'Team files/<team>/        each team’s shared space',
      'Personal files/<student>/ each student’s own files',
      '',
      'Current versions only (earlier versions stay in Workspace Q).',
      'Web links (GitHub, websites…) are listed in Links.md in each folder.',
    ].join('\r\n'),
    date: now,
  };
  const teamFolder = uniqueNamer();
  const personFolder = uniqueNamer();
  const folders = new Map<string, string>();
  const namers = new Map<string, (n: string) => string>();
  const missing: string[] = [];
  const sorted = [...files].sort((a, b) => Number(!a.teamId) - Number(!b.teamId) || (a.team?.order ?? 0) - (b.team?.order ?? 0));
  const links = new Map<string, { title: string; url: string; at: Date }[]>();
  for (const f of sorted) {
    const v = f.versions[0];
    if (!v && !f.externalUrl) continue;
    const key = f.teamId ? `team:${f.teamId}` : `user:${f.owner.id}`;
    if (!folders.has(key)) {
      folders.set(
        key,
        f.teamId
          ? `Team files/${teamFolder(zipSafeName(f.team?.name ?? 'team', 'team'))}`
          : `Personal files/${personFolder(zipSafeName(f.owner.name?.trim() || f.owner.email.split('@')[0], 'student'))}`,
      );
      namers.set(key, uniqueNamer());
    }
    if (f.externalUrl) {
      links.set(key, [...(links.get(key) ?? []), { title: f.title, url: f.externalUrl, at: f.updatedAt }]);
      continue;
    }
    const path = `${folders.get(key)}/${namers.get(key)!(zipSafeName(v.fileName))}`;
    yield { name: path, date: v.createdAt, data: async () => (await readStored(v.blobPathname, token)) ?? (missing.push(path), null) };
  }
  for (const [key, list] of links) {
    yield { name: `${folders.get(key)}/${namers.get(key)!('Links.md')}`, date: now, data: linksMarkdown(list) };
  }
  const note = missingNote(missing);
  if (note) yield note;
}

/** Rough sizes (bytes) of the two class downloads, shown on the buttons. */
export async function classExportSizes(offeringId: string): Promise<{ activities: number; files: number }> {
  const attached = await db.studentFileVersion.aggregate({
    where: { activityAttachments: { some: { submission: { offeringId } } } },
    _sum: { sizeBytes: true },
  });
  const files = await db.studentFile.findMany({
    where: { offeringId },
    select: { versions: { orderBy: { createdAt: 'desc' }, take: 1, select: { sizeBytes: true } } },
  });
  return {
    activities: attached._sum.sizeBytes ?? 0,
    files: files.reduce((sum, f) => sum + (f.versions[0]?.sizeBytes ?? 0), 0),
  };
}
