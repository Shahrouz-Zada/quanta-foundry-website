import 'server-only';

// =============================================================================
// Copying a course into a new class: materials (files are copied inside the
// storage, so the two classes never share a file) and activities (as drafts,
// without dates). Students, teams, answers, marks and dates are never copied.
// =============================================================================

import { randomBytes, randomUUID } from 'node:crypto';
import { copy, del } from '@vercel/blob';
import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { studentFilesToken } from '@/lib/workspace-files-server';
import { buildMaterialPathname, makePublicToken } from '@/lib/workspace-materials';

const db = prisma as PrismaClient;

export interface CopyReport {
  materials: number;
  files: number;
  activities: number;
  /** Files that could not be copied (storage not connected, or a copy failed) */
  failed: string[];
  /** The copy stopped part way (an unexpected error) */
  incomplete?: boolean;
}

/** Runs `fn` on every item, a few at a time. */
async function inBatches<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(fn));
}

/**
 * Copies the materials and activities of `sourceId` into the new class
 * `targetId`. `sessionMap` maps each source session to its copy.
 */
export async function copyCourseContent(sourceId: string, targetId: string, sessionMap: Map<string, string>, actorId: string): Promise<CopyReport> {
  const report: CopyReport = { materials: 0, files: 0, activities: 0, failed: [] };
  const token = studentFilesToken();
  const materials = await db.classMaterial.findMany({
    where: { offeringId: sourceId },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    include: { versions: { orderBy: { createdAt: 'desc' }, take: 1 } },
  });
  const materialMap = new Map<string, string>();

  await inBatches(materials, 4, async (m) => {
    const latest = m.versions[0];
    let version: { fileName: string; blobPathname: string; contentType: string | null; sizeBytes: number } | null = null;
    if (latest) {
      if (!token) {
        report.failed.push(latest.fileName);
        return;
      }
      const pathname = buildMaterialPathname(targetId, randomUUID(), latest.fileName);
      try {
        await copy(latest.blobPathname, pathname, { access: 'private', token, addRandomSuffix: false, contentType: latest.contentType ?? undefined });
      } catch (error) {
        console.error('Class copy: could not copy a material file', latest.blobPathname, error);
        report.failed.push(latest.fileName);
        return;
      }
      version = { fileName: latest.fileName, blobPathname: pathname, contentType: latest.contentType, sizeBytes: latest.sizeBytes };
    }
    try {
      const created = await db.classMaterial.create({
        data: {
          offeringId: targetId,
          sessionId: m.sessionId ? sessionMap.get(m.sessionId) ?? null : null,
          kind: m.kind,
          titleEn: m.titleEn,
          titleFr: m.titleFr,
          language: m.language,
          audience: m.audience,
          downloadable: m.downloadable,
          externalUrl: m.externalUrl,
          githubUrl: m.githubUrl,
          // A dataset's read-only link gets a new address of its own.
          publicToken: m.publicToken ? makePublicToken((n) => randomBytes(n)) : null,
          order: m.order,
          ...(version ? { versions: { create: { ...version, uploadedById: actorId } } } : {}),
        },
      });
      materialMap.set(m.id, created.id);
      report.materials++;
      if (version) report.files++;
    } catch (error) {
      console.error('Class copy: could not save a material', m.id, error);
      if (version && token) await del(version.blobPathname, { token }).catch(() => {});
      report.failed.push(latest?.fileName ?? m.titleEn);
    }
  });

  const activities = await db.activity.findMany({ where: { offeringId: sourceId }, orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] });
  for (const a of activities) {
    await db.activity.create({
      data: {
        offeringId: targetId,
        sessionId: a.sessionId ? sessionMap.get(a.sessionId) ?? null : null,
        kind: a.kind,
        submitter: a.submitter,
        titleEn: a.titleEn,
        titleFr: a.titleFr,
        instructionsEn: a.instructionsEn,
        instructionsFr: a.instructionsFr,
        config: a.config as Prisma.InputJsonValue,
        allowLate: a.allowLate,
        order: a.order,
        grading: a.grading === null ? undefined : (a.grading as Prisma.InputJsonValue),
        modelMaterialId: a.modelMaterialId ? materialMap.get(a.modelMaterialId) ?? null : null,
        // Peer review settings come along without their deadline; pairs are set in the new class.
        peerReview: a.peerReview && typeof a.peerReview === 'object' ? ({ ...(a.peerReview as object), dueAt: null } as Prisma.InputJsonValue) : undefined,
        // Always a draft, with no dates: you check it and publish it in the new class.
        visible: false,
      },
    });
    report.activities++;
  }

  // Course tools (Lab Tool recommendations), following their session. Nobody's pins are copied.
  const tools = await db.labTool.findMany({ where: { offeringId: sourceId, scope: 'COURSE' }, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] });
  if (tools.length > 0) {
    await db.labTool.createMany({
      data: tools.map((t) => ({
        scope: 'COURSE' as const,
        kind: t.kind,
        name: t.name,
        url: t.url,
        note: t.note,
        suggestPin: t.suggestPin,
        position: t.position,
        offeringId: targetId,
        sessionId: t.sessionId ? sessionMap.get(t.sessionId) ?? null : null,
        createdById: actorId,
      })),
    });
  }
  return report;
}
