'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { removeMyName } from '@/app/workspace-q/classes/builders-actions';
import { useTx } from '@/lib/i18n';
import { Button, ErrorText, useAction } from '@/components/workspace/files/ui';

/** "My data": take your name off a published project page. */
export default function RemoveMyName({ projectId }: { projectId: string }) {
  const tx = useTx();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const act = useAction();
  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      {confirm ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-300">{tx('Take your name off this page?')}</span>
          <Button size="sm" variant="danger" pending={act.pending} onClick={() => act.run(() => removeMyName({ projectId }), () => router.refresh())} data-testid="remove-name-confirm">
            {tx('Remove my name')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
            {tx('Cancel')}
          </Button>
        </div>
      ) : (
        <Button size="sm" onClick={() => setConfirm(true)} data-testid="remove-name">
          {tx('Remove my name')}
        </Button>
      )}
      <ErrorText>{act.error}</ErrorText>
    </div>
  );
}
