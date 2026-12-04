import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getClassViewer, offeringIdForSlug } from '@/lib/workspace-files-server';
import { attachableFiles } from '@/lib/workspace-activities-server';
import { buildersDb, loadChoices, loadClassProjects, loadMyProject, optedInRows } from '@/lib/builders-server';
import { BUILDERS_NAME, MAX_IMAGE_BYTES, isImageName } from '@/lib/builders';
import { getTx } from '@/lib/lang-server';
import { classCertificates, myCertificates, projectCertificatesToIssue } from '@/lib/certificates-server';
import { studentRequests } from '@/lib/partners-server';
import { isPlatformAdmin } from '@/lib/courses';
import BuildersStaff from '@/components/workspace/builders/BuildersStaff';
import BuildersStudent from '@/components/workspace/builders/BuildersStudent';
import NotInClass from '../NotInClass';

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${BUILDERS_NAME} · Workspace Q`, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

/** Q Builders inside a class: students answer the invitation and prepare their page; staff review. */
export default async function ClassBuildersPage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const check = await getClassViewer(offeringId);
  if (check.status === 'signed-out') {
    redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent(`/workspace-q/${offeringId}/builders`)}`);
  }
  if (check.status === 'not-found') {
    const id = await offeringIdForSlug(offeringId);
    if (id) redirect(`/workspace-q/${id}/builders`);
    notFound();
  }
  if (check.status === 'not-enrolled') return <NotInClass email={check.email} />;
  const id = check.offering.id;
  const offering = await buildersDb.offering.findUniqueOrThrow({ where: { id }, select: { buildersInviteOpenAt: true } });

  if (check.viewer.role === 'staff') {
    const [projects, opted, certificates, projectToIssue, learners] = await Promise.all([
      loadClassProjects(id),
      optedInRows(id),
      classCertificates(id),
      projectCertificatesToIssue(id),
      buildersDb.enrollment.findMany({ where: { offeringId: id, role: 'LEARNER', user: { deletedAt: null } }, select: { user: { select: { id: true, name: true, email: true } } } }),
    ]);
    const me = await buildersDb.user.findUniqueOrThrow({ where: { id: check.user.id }, select: { email: true, globalRole: true } });
    const students = learners
      .map(({ user: u }) => ({ id: u.id, name: u.name?.trim() || u.email.split('@')[0] }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return (
      <BuildersStaff
        offeringId={id}
        className={check.offering.name}
        inviteOpen={!!offering.buildersInviteOpenAt}
        optedIn={opted.length}
        projects={projects}
        students={students}
        certificates={certificates}
        projectToIssue={projectToIssue}
        admin={isPlatformAdmin(me)}
      />
    );
  }
  if (check.viewer.role !== 'learner') {
    const tx = await getTx();
    return (
      <div className="flex flex-1 items-center justify-center bg-[var(--wq-canvas)] px-4 py-16">
        <p className="max-w-md rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-8 text-center text-sm text-[var(--wq-text-muted)]">
          {tx('This page is for the students of the class.')}
        </p>
      </div>
    );
  }

  const [choices, project, files, certs, meet] = await Promise.all([
    loadChoices(check.user.id),
    loadMyProject(id, check.viewer),
    attachableFiles(id, check.viewer, check.viewer.teamId ? 'TEAM' : 'INDIVIDUAL'),
    myCertificates(check.user.id),
    studentRequests(check.user.id),
  ]);
  const imageFiles = files.filter((f) => isImageName(f.fileName));
  const sizes = await buildersDb.studentFileVersion.findMany({ where: { id: { in: imageFiles.map((f) => f.versionId) } }, select: { id: true, sizeBytes: true } });
  const images = imageFiles.map((f) => ({ fileId: f.fileId, fileName: f.fileName, tooBig: (sizes.find((s) => s.id === f.versionId)?.sizeBytes ?? 0) > MAX_IMAGE_BYTES }));
  return (
    <BuildersStudent
      offeringId={id}
      className={check.offering.name}
      choices={{ news: choices.news, keepAccount: choices.keepAccount, opportunities: choices.opportunities }}
      project={project}
      me={check.user.id}
      images={images}
      inTeam={!!check.viewer.teamId}
      certificates={certs.filter((c) => c.offeringId === id).length}
      meetRequests={meet.filter((r) => r.status === 'asked').length}
    />
  );
}
