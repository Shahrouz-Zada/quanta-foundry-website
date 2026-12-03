'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { saveBuilderChoices } from '@/app/workspace-q/classes/builders-actions';
import { useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { BuilderChoices } from '@/lib/builders';
import { Button, ErrorText, useAction } from '@/components/workspace/files/ui';

/**
 * The three Q Builders choices. Each one is separate, never pre-ticked and can
 * be changed at any time (here, or under My data).
 */
export default function ChoicesForm({
  offeringId,
  initial,
  tone = 'workspace',
}: {
  /** The class the student answers from (end-of-course invitation), or null on My data */
  offeringId: string | null;
  initial: BuilderChoices;
  tone?: 'workspace' | 'dark';
}) {
  const tx = useTx();
  const router = useRouter();
  const [choices, setChoices] = useState<BuilderChoices>(initial);
  const [saved, setSaved] = useState(false);
  const save = useAction();
  const dark = tone === 'dark';
  const items: { key: keyof BuilderChoices; title: string; text: string }[] = [
    {
      key: 'news',
      title: tx('Keep me informed'),
      text: tx('News from Q Builders: events, workshops, new courses and projects. A few messages a year.'),
    },
    {
      key: 'keepAccount',
      title: tx('Keep my account'),
      text: tx('Keep my Workspace Q account after this class’s data is deleted, so I can come back. My class work is still deleted on that date.'),
    },
    {
      key: 'opportunities',
      title: tx('Open to opportunities'),
      text: tx('Quanta Foundry may tell partner companies about me and my project for internships, jobs or projects.'),
    },
  ];
  const changed = items.some((i) => choices[i.key] !== initial[i.key]);

  return (
    <div className="space-y-3" data-testid="builders-choices">
      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.key}>
            <label
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border p-3',
                dark ? 'border-slate-800 bg-slate-900/60 hover:border-slate-600' : 'border-[var(--wq-border)] bg-[var(--wq-card)] hover:border-[var(--wq-border-hover)]',
              )}
            >
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--wq-accent)]"
                checked={choices[i.key]}
                onChange={(e) => {
                  setSaved(false);
                  setChoices({ ...choices, [i.key]: e.target.checked });
                }}
                data-testid={`choice-${i.key}`}
              />
              <span>
                <span className={cn('block text-sm font-semibold', dark ? 'text-slate-100' : 'text-[var(--wq-text)]')}>{i.title}</span>
                <span className={cn('block text-sm', dark ? 'text-slate-400' : 'text-[var(--wq-text-muted)]')}>{i.text}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          pending={save.pending}
          disabled={!changed}
          onClick={() =>
            save.run(
              () => saveBuilderChoices({ offeringId, ...choices }),
              () => {
                setSaved(true);
                router.refresh();
              },
            )
          }
          data-testid="choices-save"
        >
          {tx('Save my choices')}
        </Button>
        {saved && !changed && (
          <span role="status" className={cn('inline-flex items-center gap-1 text-sm', dark ? 'text-emerald-300' : 'text-emerald-700')}>
            <Check className="h-4 w-4" aria-hidden="true" />
            {tx('Saved')}
          </span>
        )}
      </div>
      <ErrorText>{save.error}</ErrorText>
      <p className={cn('text-xs', dark ? 'text-slate-500' : 'text-[var(--wq-text-muted)]')}>
        {tx('Each choice is separate and optional. You can change your mind at any time under My data.')}
      </p>
    </div>
  );
}
