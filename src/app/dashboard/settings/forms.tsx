'use client';

import { useActionState, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { updateProfileAction } from '@/lib/actions/profile';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { FormState } from '@/lib/actions/auth';
import { COUNTRIES, CURRENCIES, CURRENCY_CODES } from '@/lib/constants';

type Profile = {
  name: string;
  phone: string | null;
  institution: string | null;
  avatarUrl: string | null;
  role: 'student' | 'helper';
  country: string | null;
  currency: string;
  timezone: string | null;
  headline: string | null;
  bio: string | null;
  education: string | null;
  yearsExperience: number | null;
  languages: string | null;
};

function useToast(state: FormState) {
  useEffect(() => {
    if (state?.ok && state.message) toast.success(state.message);
    else if (state?.error) toast.error(state.error);
  }, [state]);
}

export function ProfileForm({
  profile,
  subjects,
  selected,
}: {
  profile: Profile;
  subjects: { id: string; name: string; group: string }[];
  selected: string[];
}) {
  const [state, action] = useActionState(updateProfileAction, undefined);
  useToast(state);
  const e = state?.fieldErrors ?? {};
  const [picked, setPicked] = useState<string[]>(selected);
  const [avatar, setAvatar] = useState(profile.avatarUrl ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const helper = profile.role === 'helper';
  const [timezone, setTimezone] = useState(profile.timezone ?? '');
  useEffect(() => {
    // Keep the stored time zone in step with the browser (e.g. after moving country).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? profile.timezone ?? '');
  }, [profile.timezone]);
  const groups = subjects.reduce<Record<string, typeof subjects>>((a, s) => ((a[s.group] ??= []).push(s), a), {});

  return (
    <form action={action} className="space-y-6" noValidate>
      <input type="hidden" name="timezone" value={timezone} />
      {state?.error && (
        <p className="flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" /> {state.error}
        </p>
      )}
      <Card title="Basic information">
        <div className="flex items-center gap-4">
          <Avatar name={profile.name} src={avatar || null} size={64} />
          <Field label="Photo URL" htmlFor="avatarUrl" error={e.avatarUrl} hint="A clear, friendly headshot builds trust." className="flex-1">
            <Input id="avatarUrl" name="avatarUrl" value={avatar} onChange={(ev) => setAvatar(ev.target.value)} placeholder="https://…" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="name" error={e.name}>
            <Input id="name" name="name" defaultValue={profile.name} />
          </Field>
          <Field label="Phone (optional)" htmlFor="phone" error={e.phone} hint="Include your country code. Only our team sees this.">
            <Input id="phone" name="phone" inputMode="tel" defaultValue={profile.phone ?? ''} placeholder="+61 4xx xxx xxx" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Country" htmlFor="country" error={e.country}>
            <Select id="country" name="country" defaultValue={profile.country ?? ''}>
              <option value="">—</option>
              {COUNTRIES.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </Select>
          </Field>
          {!helper && (
            <Field label="Currency for quotes" htmlFor="currency" error={e.currency}>
              <Select id="currency" name="currency" defaultValue={profile.currency}>
                {CURRENCY_CODES.map((c) => <option key={c} value={c}>{c} — {CURRENCIES[c].label}</option>)}
              </Select>
            </Field>
          )}
        </div>
        <Field label={helper ? 'Institution / organisation' : 'University or school'} htmlFor="institution" error={e.institution}>
          <Input id="institution" name="institution" defaultValue={profile.institution ?? ''} placeholder={helper ? 'e.g. Kathmandu University' : 'e.g. University of Melbourne'} />
        </Field>
        {timezone && <p className="text-xs text-muted-foreground">Times are shown in {timezone}.</p>}
      </Card>

      {helper && (
        <>
          <Card title="Tutor profile" description="Shown on your public profile and to students you’re assigned to.">
            <Field label="Headline" htmlFor="headline" error={e.headline} hint="e.g. “PhD in Chemistry · 8 years teaching organic chemistry”">
              <Input id="headline" name="headline" defaultValue={profile.headline ?? ''} maxLength={100} />
            </Field>
            <Field label="About you" htmlFor="bio" error={e.bio} hint={`${bio.length}/3000 · Your teaching approach, experience and what students can expect.`}>
              <Textarea id="bio" name="bio" rows={6} value={bio} onChange={(ev) => setBio(ev.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Highest qualification" htmlFor="education" error={e.education}>
                <Input id="education" name="education" defaultValue={profile.education ?? ''} placeholder="MSc Physics" />
              </Field>
              <Field label="Languages" htmlFor="languages" error={e.languages}>
                <Input id="languages" name="languages" defaultValue={profile.languages ?? ''} placeholder="English, Hindi" />
              </Field>
              <Field label="Years of teaching experience" htmlFor="yearsExperience" error={e.yearsExperience}>
                <Input id="yearsExperience" name="yearsExperience" type="number" min={0} defaultValue={profile.yearsExperience ?? 0} />
              </Field>
            </div>
          </Card>

          <Card title="Subjects you can help with" description={`${picked.length}/8 selected`}>
            {e.subjectIds && <p className="text-xs text-destructive">{e.subjectIds}</p>}
            <div className="space-y-4">
              {Object.entries(groups).map(([g, list]) => (
                <div key={g}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{g}</p>
                  <div className="flex flex-wrap gap-2">
                    {list.map((s) => {
                      const on = picked.includes(s.id);
                      return (
                        <label
                          key={s.id}
                          className={cn('cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors', on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}
                        >
                          <input
                            type="checkbox"
                            name="subjectIds"
                            value={s.id}
                            checked={on}
                            onChange={() => setPicked(on ? picked.filter((p) => p !== s.id) : picked.length < 8 ? [...picked, s.id] : picked)}
                            className="sr-only"
                          />
                          {s.name}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
      </div>
    </form>
  );
}

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-6 shadow-soft">
      <h2 className="font-sans text-base font-semibold">{title}</h2>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}
