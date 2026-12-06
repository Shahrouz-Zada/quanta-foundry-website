import { Suspense, type ReactNode } from 'react';
import { BreadcrumbProvider } from '@/lib/breadcrumb-context';
import { ThemeProvider } from '@/lib/theme';
import WorkspaceQHeader from '@/components/session/WorkspaceQHeader';
import { loadStudioShell } from '@/lib/studio-shell-server';
import ClassStudioShell from './ClassStudioShell';

export default async function ClassStudioLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ offeringId: string }>;
}) {
  const { offeringId } = await params;
  const studio = await loadStudioShell(offeringId);

  return (
    <ThemeProvider className="min-h-screen flex flex-col">
      <BreadcrumbProvider>
        <Suspense
          fallback={
            <div
              className="fixed top-0 left-0 right-0 z-[60] h-14 bg-[var(--wq-shell)] border-b border-[var(--wq-shell-border)]"
              aria-hidden="true"
            />
          }
        >
          <WorkspaceQHeader />
        </Suspense>

        <ClassStudioShell studio={studio}>{children}</ClassStudioShell>
      </BreadcrumbProvider>
    </ThemeProvider>
  );
}
