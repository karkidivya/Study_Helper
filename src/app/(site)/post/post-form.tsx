'use client';

import { useEffect, useMemo, useState } from 'react';
import { useKeepFieldsAction } from '@/lib/use-keep-fields-action';
import { AlertCircle, Info } from 'lucide-react';
import { createRequestAction } from '@/lib/actions/requests';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { AttachmentsInput } from '@/components/site/attachments-input';
import { CURRENCIES, CURRENCY_CODES, HELP_TYPES, LEVELS, type CurrencyCode, type HelpType } from '@/lib/constants';
import { cn } from '@/lib/utils';

type Subject = { id: string; name: string; slug: string; group: string };

/** "A$", "£", "€" … */
function currencySymbol(currency: string) {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency;
}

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
  defaults: { title?: string; subject?: string; type?: HelpType; currency: CurrencyCode };
  invite?: { id: string; name: string };
}) {
  const [state, onSubmit, pending] = useKeepFieldsAction(createRequestAction, undefined);
  const e = state?.fieldErrors ?? {};
  const [helpType, setHelpType] = useState<HelpType>(defaults.type ?? 'essay');
  const [currency, setCurrency] = useState<CurrencyCode>(defaults.currency);
  const symbol = currencySymbol(currency);
  const [desc, setDesc] = useState('');
  // Times depend on the browser's clock/timezone, so they are set after mount (no hydration mismatch).
  const [minDeadline, setMinDeadline] = useState('');
  const [deadline, setDeadline] = useState('');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinDeadline(toLocalInput(new Date(Date.now() + 13 * 3600_000)));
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
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {invite && <input type="hidden" name="preferredHelperId" value={invite.id} />}
      {state?.error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {state.error}
        </div>
      )}

      <Section n={1} title="What do you need help with?">
        <Field label="Title" htmlFor="title" error={e.title} hint="One line that sums it up.">
          <Input id="title" name="title" defaultValue={defaults.title} placeholder="e.g. Feedback on the structure of my nursing case-study report" maxLength={140} />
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
            <Select id="level" name="level" defaultValue="undergraduate">
              {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold">Type of assignment</legend>
          <input type="hidden" name="helpType" value={helpType} />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.entries(HELP_TYPES) as [HelpType, (typeof HELP_TYPES)[HelpType]][]).map(([v, t]) => (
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
            placeholder={'Paste or describe the problem.\nWhat have you tried so far (code, outline, working)?\nWhere exactly are you stuck, and what do you want your tutor to explain, review or guide you on?'}
          />
        </Field>
        <Field label="Upload your problem (optional)" hint="The assignment brief, rubric, your code, notes or draft. Don’t upload anything with personal ID numbers.">
          <AttachmentsInput />
        </Field>
      </Section>

      <Section n={3} title="Your offer & deadline">
        <div>
          <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
            <Field
              label={`What would you like to offer? (${currency})`}
              htmlFor="offer"
              error={e.offer}
              hint="Always negotiable: we accept your offer or reply with a quote, and you can counter."
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{symbol}</span>
                <Input id="offer" name="offer" type="number" inputMode="decimal" min={1} step="0.01" placeholder="Your price" className="pl-12" />
              </div>
            </Field>
            <Field label="Currency" htmlFor="currency">
              <Select id="currency" name="currency" value={currency} onChange={(ev) => setCurrency(ev.target.value as CurrencyCode)}>
                {CURRENCY_CODES.map((c) => <option key={c} value={c}>{c} — {CURRENCIES[c].label}</option>)}
              </Select>
            </Field>
          </div>
        </div>
        <Field label="When do you need it by?" htmlFor="deadline" error={e.deadline} hint="Shown in your local time. Longer windows usually mean a lower quote.">
          {/* datetime-local has no timezone: send the browser's interpretation as ISO */}
          <input type="hidden" name="deadline" value={deadlineIso} />
          <Input id="deadline" type="datetime-local" min={minDeadline || undefined} value={deadline} onChange={(ev) => setDeadline(ev.target.value)} />
        </Field>
      </Section>

      <div className="rounded-xl border bg-secondary/50 p-5">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="integrity" className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]" />
          <span>
            I understand this service is for <b>learning support</b> — explanations, tutoring, feedback and guidance. Tutors don’t
            write work for submission, and I’ll submit only my own work in line with my institution’s rules.
          </span>
        </label>
        {e.integrity && <p className="mt-2 pl-7 text-xs text-destructive">{e.integrity}</p>}
      </div>

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5" /> Free and no obligation. Nothing starts until we both agree a price.
        </p>
        <SubmitButton size="lg" variant="accent" pending={pending} pendingText="Submitting…">Submit for a quote</SubmitButton>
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
