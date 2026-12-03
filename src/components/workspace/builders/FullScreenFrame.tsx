'use client';

import { useRef, type ReactNode } from 'react';
import { Maximize } from 'lucide-react';
import { Button } from '@/components/workspace/files/ui';

/** A page meant for the projector, with a full screen button. */
export default function FullScreenFrame({ label, children }: { label: string; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  return (
    <div ref={frame} className="relative flex flex-1 flex-col bg-[var(--wq-canvas)]">
      <div className="absolute right-4 top-4 z-10">
        <Button size="sm" onClick={() => frame.current?.requestFullscreen?.()}>
          <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
          {label}
        </Button>
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}
