'use client';

import { useActionState, useEffect, useState } from 'react';
import { AlertCircle, Send } from 'lucide-react';
import { toast } from 'sonner';
import { changePasswordAction, updateProfileAction } from '@/lib/actions/profile';
import { Input, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { FormState } from '@/lib/actions/auth';

type Profile = {
  name: string;
  phone: string | null;
  institution: string | null;
  avatarUrl: string | null;
  role: 'student' | 'helper';
  helperStatus: 'none' | 'pending' | 'approved' | 'rejected';
  headline: string | null;
  bio: string | null;
  education: string | null;
  yearsExperience: number | null;
  hourlyRate: number | null;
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
  const canSubmit = helper && profile.helperStatus !== 'approved' && profile.helperStatus !== 'pending';
  const groups = subjects.reduce<Record<string, typeof subjects>>((a, s) => ((a[s.group] ??= []).push(s), a), {});

  return (
    <form action={action} className="space-y-6" noValidate>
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
          <Field label={helper ? 'Payout number (eSewa / Khalti)' : 'Mobile number'} htmlFor="phone" error={e.phone} hint={helper ? 'Approved earnings are sent here.' : 'Optional — used for payment receipts.'}>
            <Input id="phone" name="phone" inputMode="tel" defaultValue={profile.phone ?? ''} placeholder="98XXXXXXXX" />
          </Field>
        </div>
        <Field label={helper ? 'Institution / organisation' : 'School / college / university'} htmlFor="institution" error={e.institution}>
          <Input id="institution" name="institution" defaultValue={profile.institution ?? ''} placeholder="e.g. Tribhuvan University" />
        </Field>
      </Card>

      {helper && (
        <>
          <Card title="Expert profile" description="This is what students see when comparing offers.">
            <Field label="Headline" htmlFor="headline" error={e.headline} hint="e.g. “PhD in Chemistry · 8 years teaching organic chemistry”">
              <Input id="headline" name="headline" defaultValue={profile.headline ?? ''} maxLength={100} />
            </Field>
            <Field label="About you" htmlFor="bio" error={e.bio} hint={`${bio.length}/3000 · Your teaching approach, experience and what students can expect.`}>
              <Textarea id="bio" name="bio" rows={6} value={bio} onChange={(ev) => setBio(ev.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Highest qualification" htmlFor="education" error={e.education}>
                <Input id="education" name="education" defaultValue={profile.education ?? ''} placeholder="MSc Physics, Tribhuvan University" />
              </Field>
              <Field label="Languages" htmlFor="languages" error={e.languages}>
                <Input id="languages" name="languages" defaultValue={profile.languages ?? ''} placeholder="English, Nepali" />
              </Field>
              <Field label="Years of teaching experience" htmlFor="yearsExperience" error={e.yearsExperience}>
                <Input id="yearsExperience" name="yearsExperience" type="number" min={0} defaultValue={profile.yearsExperience ?? 0} />
              </Field>
              <Field label="Guide hourly rate (Rs)" htmlFor="hourlyRate" error={e.hourlyRate} hint="Shown on your profile; you set prices per offer.">
                <Input id="hourlyRate" name="hourlyRate" type="number" min={200} defaultValue={profile.hourlyRate ? profile.hourlyRate / 100 : ''} />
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
        <SubmitButton name="intent" value="save" variant={canSubmit ? 'outline' : 'default'} pendingText="Saving…">Save changes</SubmitButton>
        {canSubmit && (
          <SubmitButton name="intent" value="submit" variant="accent" pendingText="Submitting…">
            <Send className="h-4 w-4" /> Save & submit for verification
          </SubmitButton>
        )}
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, undefined);
  useToast(state);
  const e = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <Card title="Change password">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password" htmlFor="current" error={e.current}><Input id="current" name="current" type="password" autoComplete="current-password" /></Field>
          <Field label="New password" htmlFor="next" error={e.next}><Input id="next" name="next" type="password" autoComplete="new-password" /></Field>
          <Field label="Confirm new password" htmlFor="confirm" error={e.confirm}><Input id="confirm" name="confirm" type="password" autoComplete="new-password" /></Field>
        </div>
        <div className="flex justify-end"><SubmitButton variant="outline" pendingText="Updating…">Update password</SubmitButton></div>
      </Card>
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
