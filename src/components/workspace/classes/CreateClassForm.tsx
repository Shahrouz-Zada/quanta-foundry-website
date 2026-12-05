'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { createClass } from '@/app/workspace-q/classes/actions';
import { useAction } from '@/components/workspace/files/ui';
import { useTx } from '@/lib/i18n';

/** Administrators only: create a class (dark styling, to sit on the Workspace Q landing page). */
export default function CreateClassForm({ copyOptions }: { copyOptions: { id: string; name: string }[] }) {
  const router = useRouter();
  const tx = useTx();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [copyFrom, setCopyFrom] = useState('');
  const [done, setDone] = useState<{ offeringId: string; failed: string[]; incomplete: boolean } | null>(null);
  const action = useAction();

  const field =
    'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-gray-500 ' +
    'focus:border-[#4A90E2] focus:outline-none focus:ring-2 focus:ring-[#4A90E2]/40';

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-lg bg-[#4A90E2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#3a7fd0]"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        {tx('Create a class')}
      </button>
    );
  }

  if (done) {
    return (
      <div className="w-full max-w-xl space-y-3 rounded-xl border border-amber-300/40 bg-amber-300/10 p-4 text-left text-sm text-amber-100" data-testid="copy-warning">
        <p className="font-semibold">{tx('The class was created, but not everything could be copied.')}</p>
        {done.failed.length > 0 && (
          <p>
            {tx('These files were not copied (file storage not connected, or a copy failed): {files}. Upload them again in the new class.', { files: done.failed.join(', ') })}
          </p>
        )}
        {done.incomplete && <p>{tx('The copy stopped part way: check the materials and activities of the new class.')}</p>}
        <button
          type="button"
          onClick={() => router.push(`/workspace-q/${done.offeringId}/manage`)}
          className="rounded-lg bg-[#4A90E2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#3a7fd0]"
        >
          {tx('Open the new class')}
        </button>
      </div>
    );
  }

  return (
    <form
      className="w-full max-w-xl space-y-3 rounded-xl border border-white/10 bg-white/5 p-4 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        action.run(async () => {
          const result = await createClass({ name, copyFromOfferingId: copyFrom || null });
          if (result.ok && result.offeringId) {
            const c = result.copied;
            // Something could not be copied: say so before opening the class.
            if (c && (c.failed.length > 0 || c.incomplete)) setDone({ offeringId: result.offeringId, failed: c.failed, incomplete: !!c.incomplete });
            else router.push(`/workspace-q/${result.offeringId}/manage`);
          }
          return result;
        });
      }}
    >
      <div>
        <label htmlFor="class-name" className="mb-1 block text-sm font-medium text-gray-200">
          {tx('Class name')}
        </label>
        <input
          id="class-name"
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={tx('e.g. DSML · MSc 2027 · Group A')}
          maxLength={120}
          autoFocus
        />
      </div>
      {copyOptions.length > 0 && (
        <div>
          <label htmlFor="copy-from" className="mb-1 block text-sm font-medium text-gray-200">
            {tx('Copy the course from')}
          </label>
          <select id="copy-from" className={field} value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
            <option value="">{tx('Start empty')}</option>
            {copyOptions.map((o) => (
              <option key={o.id} value={o.id} className="text-black">
                {o.name}
              </option>
            ))}
          </select>
          {copyFrom && (
            <p className="mt-1 text-xs text-gray-400" data-testid="copy-what">
              {tx('Copied: sessions, tools, materials with their files, and activities (as drafts, to publish when you are ready). Not copied: dates, students, teams and their work.')}
            </p>
          )}
        </div>
      )}
      {action.error && (
        <p role="alert" className="text-sm text-red-300">
          {action.error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={action.pending || name.trim().length < 3}
          className="rounded-lg bg-[#4A90E2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#3a7fd0] disabled:opacity-50"
        >
          {action.pending ? tx('Creating…') : tx('Create class')}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-gray-300 hover:text-white">
          {tx('Cancel')}
        </button>
      </div>
    </form>
  );
}
