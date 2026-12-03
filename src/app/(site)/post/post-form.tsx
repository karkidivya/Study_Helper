'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Info } from 'lucide-react';
import { createRequestAction } from '@/lib/actions/marketplace';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { AttachmentsInput } from '@/components/site/attachments-input';
import { HELP_TYPES, LEVELS } from '@/lib/constants';
import { cn } from '@/lib/utils';

type Subject = { id: string; name: string; slug: string; group: string };

const BUDGETS: [number, number][] = [
  [500, 1500],
  [1500, 3000],
  [3000, 6000],
  [6000, 12000],
];

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PostForm({
  subjects,
  defaults,
  invite,
}: {
  subjects: Subject[];
  defaults: { title?: string; subject?: string };
  invite?: { id: string; name: string };
}) {
  const [state, action] = useActionState(createRequestAction, undefined);
  const e = state?.fieldErrors ?? {};
  const [helpType, setHelpType] = useState<keyof typeof HELP_TYPES>('explanation');
  const [budget, setBudget] = useState<[string, string]>(['1500', '3000']);
  const [desc, setDesc] = useState('');
  // Times depend on the browser's clock/timezone, so they are set after mount (no hydration mismatch).
  const [minDeadline, setMinDeadline] = useState('');
  const [deadline, setDeadline] = useState('');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinDeadline(toLocalInput(new Date(Date.now() + 7 * 3600_000)));
    setDeadline((d) => d || toLocalInput(new Date(Date.now() + 4 * 86400_000)));
  }, []);
  const deadlineIso = useMemo(() => {
    const d = new Date(deadline);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString();
  }, [deadline]);
  const defaultSubject = subjects.find((s) => s.slug === defaults.subject)?.id ?? '';

  const groups = subjects.reduce<Record<string, Subject[]>>((acc, s) => {
    (acc[s.group] ??= []).push(s);
    return acc;
  }, {});

  return (
    <form action={action} className="space-y-6" noValidate>
      {invite && <input type="hidden" name="invite" value={invite.id} />}
      {state?.error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {state.error}
        </div>
      )}

      <Section n={1} title="What do you need help with?">
        <Field label="Title" htmlFor="title" error={e.title} hint="One line that sums it up — helpers see this first.">
          <Input id="title" name="title" defaultValue={defaults.title} placeholder="e.g. Need help understanding SWOT analysis for a case study" maxLength={140} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Subject" htmlFor="subjectId" error={e.subjectId}>
            <Select id="subjectId" name="subjectId" defaultValue={defaultSubject}>
              <option value="" disabled>Choose a subject</option>
              {Object.entries(groups).map(([g, list]) => (
                <optgroup key={g} label={g}>
                  {list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </optgroup>
              ))}
            </Select>
          </Field>
          <Field label="Academic level" htmlFor="level" error={e.level}>
            <Select id="level" name="level" defaultValue="bachelors">
              {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold">Type of help</legend>
          <input type="hidden" name="helpType" value={helpType} />
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.entries(HELP_TYPES) as [keyof typeof HELP_TYPES, (typeof HELP_TYPES)[keyof typeof HELP_TYPES]][]).map(([v, t]) => (
              <button
                type="button"
                key={v}
                onClick={() => setHelpType(v)}
                aria-pressed={helpType === v}
                className={cn(
                  'rounded-xl border-2 px-4 py-3 text-left transition-all',
                  helpType === v ? 'border-primary bg-primary/[0.04]' : 'border-border hover:border-primary/30'
                )}
              >
                <span className="block text-sm font-semibold">{t.label}</span>
                <span className="block text-xs text-muted-foreground">{t.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section n={2} title="Describe it">
        <Field
          label="Details"
          htmlFor="description"
          error={e.description}
          hint={`${desc.length}/5000 · Include what you’ve tried, where you’re stuck, and any formatting or referencing style.`}
        >
          <Textarea
            id="description"
            name="description"
            rows={8}
            maxLength={5000}
            value={desc}
            onChange={(ev) => setDesc(ev.target.value)}
            placeholder={'What is the task about?\nWhat have you done so far?\nWhat exactly do you want the helper to explain, review or guide you on?'}
          />
        </Field>
        <Field label="Attachments (optional)" hint="Your brief, rubric, notes or draft. Don’t upload anything with personal ID numbers.">
          <AttachmentsInput />
        </Field>
      </Section>

      <Section n={3} title="Budget & deadline">
        <div>
          <p className="mb-2 text-[13px] font-semibold">Budget range (NPR)</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {BUDGETS.map(([a, b]) => {
              const on = budget[0] === String(a) && budget[1] === String(b);
              return (
                <button
                  type="button"
                  key={a}
                  onClick={() => setBudget([String(a), String(b)])}
                  className={cn('rounded-full border px-3.5 py-1.5 text-sm transition-colors', on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')}
                >
                  Rs {a.toLocaleString('en-IN')} – {b.toLocaleString('en-IN')}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Minimum" htmlFor="budgetMin" error={e.budgetMin}>
              <Input id="budgetMin" name="budgetMin" type="number" inputMode="numeric" min={200} value={budget[0]} onChange={(ev) => setBudget([ev.target.value, budget[1]])} />
            </Field>
            <Field label="Maximum" htmlFor="budgetMax" error={e.budgetMax}>
              <Input id="budgetMax" name="budgetMax" type="number" inputMode="numeric" min={200} value={budget[1]} onChange={(ev) => setBudget([budget[0], ev.target.value])} />
            </Field>
          </div>
        </div>
        <Field label="When do you need it by?" htmlFor="deadline" error={e.deadline} hint="Give helpers a realistic window — rushed deadlines get fewer offers.">
          {/* datetime-local has no timezone: send the browser's interpretation as ISO */}
          <input type="hidden" name="deadline" value={deadlineIso} />
          <Input id="deadline" type="datetime-local" min={minDeadline || undefined} value={deadline} onChange={(ev) => setDeadline(ev.target.value)} />
        </Field>
      </Section>

      <div className="rounded-xl border bg-secondary/50 p-5">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="integrity" className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]" />
          <span>
            I understand this platform is for <b>learning support</b> — explanations, tutoring, feedback and guidance — and I will
            submit only my own work in line with my institution’s rules.
          </span>
        </label>
        {e.integrity && <p className="mt-2 pl-7 text-xs text-destructive">{e.integrity}</p>}
      </div>

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5" /> Free to post. You only pay when you hire someone.
        </p>
        <SubmitButton size="lg" variant="accent" pendingText="Posting…">Post request & get offers</SubmitButton>
      </div>
    </form>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-soft sm:p-7">
      <h2 className="mb-5 flex items-center gap-3 font-sans text-lg font-semibold">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">{n}</span>
        {title}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
