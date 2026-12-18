import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import ActivityStaff from '@/components/workspace/activities/ActivityStaff';
import ActivityStudent from '@/components/workspace/activities/ActivityStudent';
import type { ReferenceMaterialItem } from '@/components/workspace/studio/ReferencePane';
import { getClassViewer, getVisibleFiles, offeringIdForSlug } from '@/lib/workspace-files-server';
import { inlineContentType, isHtmlFile } from '@/lib/workspace-files';
import { isNotebookFile } from '@/lib/notebook';
import {
  activitiesDb,
  attachableFiles,
  loadActivity,
  loadReview,
  loadSubmissionView,
  toActivityInfo,
  viewerOwnerKey,
  type SubmissionView,
} from '@/lib/workspace-activities-server';
import { loadClassHome, loadMaterial, type MaterialView } from '@/lib/workspace-materials-server';
import { canSeeMaterial, isReleased, effectiveReleaseAt } from '@/lib/workspace-materials';
import { threadStats } from '@/lib/discussions-server';
import { activityThreadKey } from '@/lib/discussions';
import { loadGrades, loadMyGrade } from '@/lib/grading-server';
import { readGrading } from '@/lib/grading';
import { getTx } from '@/lib/lang-server';
import { txKey } from '@/lib/ui-fr';
import { readConfig, takesFiles } from '@/lib/workspace-activities';
import { loadStaffPeerReview, loadStudentPeerReview } from '@/lib/peer-review-server';
import { peerReviewApplies } from '@/lib/peer-review';

export async function generateMetadata(): Promise<Metadata> {
  const tx = await getTx();
  return { title: `${tx('Activity')} · Workspace Q`, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

const EMPTY: SubmissionView = { id: null, answers: { values: {} }, status: 'not-started', submittedAt: null, lastSavedAt: null, lastSavedBy: null, versions: [] };

function toRefMode(m: MaterialView): ReferenceMaterialItem['mode'] {
  if (m.kind === 'LINK') return 'link';
  const fileName = m.current?.fileName ?? '';
  if (isNotebookFile(fileName)) return 'notebook';
  if (isHtmlFile(fileName)) return 'html';
  const type = inlineContentType(fileName);
  if (type === 'application/pdf') return 'pdf';
  if (type?.startsWith('image/')) return 'image';
  if (type) return 'text';
  return 'download';
}

export default async function ActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ offeringId: string; activityId: string }>;
  searchParams: Promise<{ review?: string }>;
}) {
  const { offeringId, activityId } = await params;
  const { review } = await searchParams;
  const check = await getClassViewer(offeringId);
  if (check.status === 'signed-out') {
    redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent(`/workspace-q/${offeringId}/activities/${activityId}`)}`);
  }
  if (check.status === 'not-found') {
    const id = await offeringIdForSlug(offeringId);
    if (id) redirect(`/workspace-q/${id}/activities/${activityId}`);
  }
  if (check.status !== 'ok') notFound();

  const activity = await loadActivity(activityId);
  // Unknown, another class's, or a draft (for students): simply "not found".
  if (!activity || activity.offeringId !== offeringId) notFound();
  const staff = check.viewer.role === 'staff';
  if (!staff && !activity.visible) notFound();

  if (staff) {
    const [rows, sessions, materials, peerReview] = await Promise.all([
      loadReview(activity),
      activitiesDb.classSession.findMany({ where: { offeringId }, orderBy: [{ number: 'asc' }, { createdAt: 'asc' }] }),
      activitiesDb.classMaterial.findMany({
        where: { offeringId, kind: { not: 'LINK' } },
        orderBy: [{ sessionId: 'asc' }, { order: 'asc' }],
        include: { session: { select: { number: true, materialsReleaseAt: true } } },
      }),
      peerReviewApplies(activity) ? loadStaffPeerReview(activity, check.user.id) : Promise.resolve(null),
    ]);
    const now = new Date();
    const comments = await threadStats(check.user.id, rows.map((r) => activityThreadKey(activity.id, r.ownerKey)));
    for (const r of rows) {
      const s = comments.get(activityThreadKey(activity.id, r.ownerKey));
      if (s) r.comments = s;
    }
    if (readGrading(activity.grading)) {
      const grades = await loadGrades(activity.id);
      for (const r of rows) r.grade = grades.get(r.ownerKey) ?? null;
      // A mark for a student who has since left the class (and never answered) is still shown.
      for (const [key, grade] of grades) {
        if (!rows.some((r) => r.ownerKey === key)) {
          rows.push({ ownerKey: key, label: txKey('Former team or student'), members: [], memberUsers: [], submission: EMPTY, score: null, grade });
        }
      }
    }
    const tx = await getTx();
    return (
      <ActivityStaff
        activity={toActivityInfo(activity, true, now)}
        rows={rows}
        openReview={review ?? null}
        peerReview={peerReview}
        sessionOptions={sessions.map((s) => ({ id: s.id, label: `${tx('Session {n}', { n: s.number })} · ${s.titleEn}` }))}
        materials={materials.map((m) => {
          const release = effectiveReleaseAt(m, m.session);
          return {
            id: m.id,
            label: `${m.session ? `S${m.session.number} · ` : ''}${m.titleEn}`,
            studentsSee: m.audience === 'STUDENTS' && isReleased(release, now),
            releaseAt: m.audience === 'STUDENTS' && release && !isReleased(release, now) ? release.toISOString() : null,
          };
        })}
      />
    );
  }

  // Observers read the instructions only.
  const learner = check.viewer.role === 'learner';
  const ownerKey = learner ? viewerOwnerKey(activity, check.viewer) : null;
  const now = new Date();
  const [submission, attachable, team, modelMaterial, myGrade, classHome, visibleFiles, peerReview] = await Promise.all([
    ownerKey ? loadSubmissionView(activity, ownerKey) : Promise.resolve(EMPTY),
    learner && takesFiles(activity.kind, readConfig(activity.config)) ? attachableFiles(offeringId, check.viewer, activity.submitter) : Promise.resolve([]),
    check.viewer.teamId ? activitiesDb.team.findUnique({ where: { id: check.viewer.teamId }, select: { name: true } }) : Promise.resolve(null),
    activity.modelMaterialId ? loadMaterial(activity.modelMaterialId) : Promise.resolve(null),
    learner ? loadMyGrade(activity, check.user.id) : Promise.resolve(null),
    loadClassHome(offeringId, check.viewer.role, now),
    getVisibleFiles(offeringId, check.viewer),
    learner ? loadStudentPeerReview(activity, check.viewer, now) : Promise.resolve(null),
  ]);
  // The answer key reaches this page only once this student's (or team's) results are shown.
  const info = toActivityInfo(activity, false, now, submission.submittedAt ? new Date(submission.submittedAt) : null);
  const discussionKey = ownerKey ? activityThreadKey(activity.id, ownerKey) : null;
  const discussionStats = discussionKey ? (await threadStats(check.user.id, [discussionKey])).get(discussionKey) : undefined;
  const modelVisible = modelMaterial && modelMaterial.versions.length > 0 && canSeeMaterial(check.viewer.role, modelMaterial, modelMaterial.session);

  const sessionMaterials: ReferenceMaterialItem[] = [];
  const otherMaterials: ReferenceMaterialItem[] = [];
  for (const s of classHome.sessions) {
    for (const m of s.materials) {
      const item: ReferenceMaterialItem = {
        id: m.id,
        sessionNumber: s.number,
        isActivitySession: s.id === activity.sessionId,
        titleEn: m.titleEn,
        titleFr: m.titleFr,
        kind: m.kind,
        mode: toRefMode(m),
        externalUrl: m.externalUrl,
        colabUrl: m.colabUrl,
        canDownload: m.canDownload,
      };
      if (s.id === activity.sessionId) sessionMaterials.push(item);
      else otherMaterials.push(item);
    }
  }
  const generalMaterials: ReferenceMaterialItem[] = classHome.general.map((m) => ({
    id: m.id,
    sessionNumber: null,
    isActivitySession: false,
    titleEn: m.titleEn,
    titleFr: m.titleFr,
    kind: m.kind,
    mode: toRefMode(m),
    externalUrl: m.externalUrl,
    colabUrl: m.colabUrl,
    canDownload: m.canDownload,
  }));

  const peerNotebooks = visibleFiles
    .flatMap((f) => (f.current && isNotebookFile(f.current.fileName) ? [{ f, current: f.current }] : []))
    .map(({ f, current }) => ({
      fileId: f.id,
      versionId: current.id,
      title: f.title,
      fileName: current.fileName,
      ownerLabel: f.teamName ?? f.ownerName,
    }));

  const gradingCfg = readGrading(activity.grading);
  const rubricCriteria = gradingCfg?.mode === 'rubric' ? gradingCfg.criteria : [];

  return (
    <ActivityStudent
      activity={learner ? info : { ...info, window: 'closed' }}
      initial={submission}
      teamName={team?.name ?? null}
      noTeam={learner && ownerKey === null}
      attachable={attachable}
      grade={myGrade}
      discussion={discussionKey ? { key: discussionKey, total: discussionStats?.total ?? 0, unread: discussionStats?.unread ?? 0 } : null}
      model={
        modelVisible
          ? {
              id: modelMaterial.id,
              title: modelMaterial.titleEn,
              canOpen:
                inlineContentType(modelMaterial.versions[0].fileName) !== null ||
                isNotebookFile(modelMaterial.versions[0].fileName),
            }
          : null
      }
      references={{
        materials: [...sessionMaterials, ...generalMaterials, ...otherMaterials],
        peerNotebooks,
        rubricCriteria,
      }}
      peerReview={peerReview}
    />
  );
}
