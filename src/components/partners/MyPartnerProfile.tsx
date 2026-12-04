'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { answerMeetRequest, saveTalentProfile } from '@/app/workspace-q/classes/partners-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { formatIssued } from '@/lib/certificates';
import { LOOKING_FOR, MAX_HEADLINE, WORK_MODES, parseSkills, type ProfileInput } from '@/lib/partners';
import type { StudentRequestView, TalentView } from '@/lib/partners-server';
import { Button, ErrorText, useAction } from '@/components/workspace/files/ui';
import TalentCard from './TalentCard';
import { usePartnerLabels } from './labels';

const field = 'rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-400 focus:outline-none';

/** "My data": the profile partners see (with a preview), for students open to opportunities. */
export function MyPartnerProfile({
  open,
  keepAccount,
  initial,
  preview,
}: {
  open: boolean;
  keepAccount: boolean;
  initial: ProfileInput;
  preview: TalentView | null;
}) {
  const tx = useTx();
  const labels = usePartnerLabels();
  const router = useRouter();
  const act = useAction();
  const [p, setP] = useState(initial);
  const [skills, setSkills] = useState(initial.skills.join(', '));
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<ProfileInput>) => {
    setSaved(false);
    setP({ ...p, ...patch });
  };
  if (!open)
    return (
      <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400" data-testid="profile-closed">
        {tx('Tick “Open to opportunities” above to appear in the partner view and write a short profile for partner companies.')}
      </p>
    );
  return (
    <div className="space-y-4" data-testid="partner-profile">
      <p className="text-sm text-slate-400">
        {tx('Partner companies invited by Quanta Foundry see your name, your published projects, your certificates and this profile (all optional). They never see your email: if one asks to meet you, Quanta Foundry asks you first.')}
      </p>
      {!keepAccount && (
        <p className="rounded-md border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-200" data-testid="keep-hint">
          {tx('To stay visible to partners after your class’s data is deleted, also tick “Keep my account”.')}
        </p>
      )}
      <form
        className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          act.run(() => saveTalentProfile({ ...p, skills: parseSkills(skills) }), () => {
            setSaved(true);
            router.refresh();
          });
        }}
      >
        <label className="block text-xs font-medium text-slate-300">
          {tx('Headline')}
          <input className={cn(field, 'mt-1 w-full')} maxLength={MAX_HEADLINE} placeholder={tx('For example: Junior data scientist, NLP and dashboards')} value={p.headline} onChange={(e) => set({ headline: e.target.value })} data-testid="pf-headline" />
        </label>
        <fieldset>
          <legend className="text-xs font-medium text-slate-300">{tx('Looking for')}</legend>
          <div className="mt-1 flex flex-wrap gap-3">
            {LOOKING_FOR.map((k) => (
              <label key={k} className="flex items-center gap-1.5 text-sm text-slate-200">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-blue-500"
                  checked={p.lookingFor.includes(k)}
                  onChange={(e) => set({ lookingFor: e.target.checked ? [...p.lookingFor, k] : p.lookingFor.filter((x) => x !== k) })}
                  data-testid={`pf-looking-${k}`}
                />
                {labels.lookingFor[k]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-xs font-medium text-slate-300">
            {tx('Available from')}
            <input className={cn(field, 'mt-1 w-full')} maxLength={80} placeholder={tx('For example: June 2027')} value={p.availability} onChange={(e) => set({ availability: e.target.value })} data-testid="pf-availability" />
          </label>
          <label className="block text-xs font-medium text-slate-300">
            {tx('City')}
            <input className={cn(field, 'mt-1 w-full')} maxLength={80} value={p.location} onChange={(e) => set({ location: e.target.value })} data-testid="pf-location" />
          </label>
          <label className="block text-xs font-medium text-slate-300">
            {tx('Work mode')}
            <select className={cn(field, 'mt-1 w-full')} value={p.workMode} onChange={(e) => set({ workMode: e.target.value as ProfileInput['workMode'] })} data-testid="pf-workmode">
              <option value="">{tx('Not said')}</option>
              {WORK_MODES.map((m) => (
                <option key={m} value={m}>
                  {labels.workMode[m]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-xs font-medium text-slate-300">
          {tx('Skills (separated by commas, up to 12)')}
          <input className={cn(field, 'mt-1 w-full')} value={skills} onChange={(e) => { setSaved(false); setSkills(e.target.value); }} data-testid="pf-skills" />
        </label>
        <label className="block text-xs font-medium text-slate-300">
          {tx('LinkedIn profile (optional)')}
          <input className={cn(field, 'mt-1 w-full')} type="url" placeholder="https://www.linkedin.com/in/…" value={p.linkedinUrl} onChange={(e) => set({ linkedinUrl: e.target.value })} data-testid="pf-linkedin" />
        </label>
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" pending={act.pending} data-testid="pf-save">
            {tx('Save my profile')}
          </Button>
          {saved && (
            <span role="status" className="inline-flex items-center gap-1 text-sm text-emerald-300">
              <Check className="h-4 w-4" aria-hidden="true" />
              {tx('Saved')}
            </span>
          )}
        </div>
        <ErrorText>{act.error}</ErrorText>
      </form>
      {preview && (
        <div className="space-y-2" data-testid="partner-preview-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{tx('What partners see')}</p>
          <div className="max-w-md">
            <TalentCard t={preview} />
          </div>
        </div>
      )}
    </div>
  );
}

/** "My data": partners' requests that Quanta Foundry passed on; the student accepts or declines. */
export function MyMeetRequests({ requests }: { requests: StudentRequestView[] }) {
  return (
    <ul className="space-y-2">
      {requests.map((r) => (
        <RequestItem key={r.id} r={r} />
      ))}
    </ul>
  );
}

function RequestItem({ r }: { r: StudentRequestView }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const router = useRouter();
  const act = useAction();
  const status: Record<string, string> = {
    accepted: tx('You accepted: Quanta Foundry will introduce you by email.'),
    declined: tx('You declined.'),
    introduced: tx('Introduction made.'),
  };
  return (
    <li className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-4" data-testid="meet-request" data-status={r.status}>
      <p className="text-sm text-slate-200">
        <strong>{r.company}</strong> {tx('would like to meet you')}
        <span className="text-xs text-slate-500"> · {formatIssued(new Date(r.createdAt), lang)}</span>
      </p>
      <p className="whitespace-pre-wrap rounded-md bg-slate-950/60 p-3 text-sm text-slate-300">{r.message}</p>
      {r.status === 'asked' ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" pending={act.pending} onClick={() => act.run(() => answerMeetRequest({ requestId: r.id, accept: true }), () => router.refresh())} data-testid="meet-accept">
            {tx('Yes, introduce me')}
          </Button>
          <Button size="sm" pending={act.pending} onClick={() => act.run(() => answerMeetRequest({ requestId: r.id, accept: false }), () => router.refresh())} data-testid="meet-decline">
            {tx('No, thank you')}
          </Button>
          <span className="text-xs text-slate-500">{tx('The company is not told who said no.')}</span>
        </div>
      ) : (
        <p className="text-sm text-slate-400">{status[r.status] ?? r.status}</p>
      )}
      <ErrorText>{act.error}</ErrorText>
    </li>
  );
}
