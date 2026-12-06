'use client';

import { useState } from 'react';
import { useKeepFieldsAction } from '@/lib/use-keep-fields-action';
import { AlertCircle, Eye, Pencil } from 'lucide-react';
import { saveProblem } from '@/app/admin/actions';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { RichText } from '@/components/site/rich-text';
import { HELP_TYPES, LEVELS, type HelpType, type Level } from '@/lib/constants';
import { cn } from '@/lib/utils';

export type ProblemValues = {
  id?: string;
  title: string;
  slug: string;
  category: HelpType;
  subjectId: string | null;
  level: Level;
  tutorId: string | null;
  summary: string | null;
  problem: string;
  solution: string;
  isPublished: boolean;
};

const FORMAT_HELP = 'Formatting: blank line = new paragraph · # Heading · - bullet · 1. numbered · `inline code` · **bold** · ```python on its own line starts a code block, ``` ends it.';

export function ProblemEditor({
  values,
  subjects,
  tutors,
}: {
  values?: ProblemValues;
  subjects: { id: string; name: string }[];
  tutors: { id: string; name: string }[];
}) {
  const [state, onSubmit, pending] = useKeepFieldsAction(saveProblem, undefined);
  const e = state?.fieldErrors ?? {};
  const [problem, setProblem] = useState(values?.problem ?? '');
  const [solution, setSolution] = useState(values?.solution ?? '');

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {values?.id && <input type="hidden" name="id" value={values.id} />}
      {state?.error && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" /> {state.error}
        </p>
      )}

      <div className="grid gap-4 rounded-xl border bg-card p-5 shadow-soft md:grid-cols-2">
        <Field label="Title" htmlFor="title" error={e.title} className="md:col-span-2">
          <Input id="title" name="title" defaultValue={values?.title} placeholder="e.g. Reverse a singly linked list in C (iterative and recursive)" maxLength={160} />
        </Field>
        <Field label="URL slug" htmlFor="slug" error={e.slug} hint="Leave blank to generate it from the title.">
          <Input id="slug" name="slug" defaultValue={values?.slug} placeholder="reverse-a-linked-list-in-c" />
        </Field>
        <Field label="Assignment type" htmlFor="category" error={e.category}>
          <Select id="category" name="category" defaultValue={values?.category ?? 'coding'}>
            {(Object.keys(HELP_TYPES) as HelpType[]).map((k) => <option key={k} value={k}>{HELP_TYPES[k].label}</option>)}
          </Select>
        </Field>
        <Field label="Subject" htmlFor="subjectId" error={e.subjectId}>
          <Select id="subjectId" name="subjectId" defaultValue={values?.subjectId ?? ''}>
            <option value="">No subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
        <Field label="Level" htmlFor="level" error={e.level}>
          <Select id="level" name="level" defaultValue={values?.level ?? 'undergraduate'}>
            {(Object.keys(LEVELS) as Level[]).map((k) => <option key={k} value={k}>{LEVELS[k]}</option>)}
          </Select>
        </Field>
        <Field label="Solved by (credited tutor)" htmlFor="tutorId" error={e.tutorId}>
          <Select id="tutorId" name="tutorId" defaultValue={values?.tutorId ?? ''}>
            <option value="">Our team</option>
            {tutors.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
        <Field label="Short summary (optional)" htmlFor="summary" error={e.summary} hint="Shown on cards and in search results. One or two sentences.">
          <Input id="summary" name="summary" defaultValue={values?.summary ?? ''} maxLength={300} />
        </Field>
      </div>

      <MarkdownField name="problem" label="The problem" value={problem} onChange={setProblem} error={e.problem} rows={10} />
      <MarkdownField name="solution" label="Worked solution" value={solution} onChange={setSolution} error={e.solution} rows={20} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-soft">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isPublished" defaultChecked={values?.isPublished ?? false} className="h-4 w-4 accent-[hsl(var(--primary))]" />
          Published (visible on the public Solved problems page)
        </label>
        <SubmitButton pending={pending} pendingText="Saving…">{values?.id ? 'Save changes' : 'Create problem'}</SubmitButton>
      </div>
    </form>
  );
}

function MarkdownField({
  name,
  label,
  value,
  onChange,
  error,
  rows,
}: {
  name: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  rows: number;
}) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="rounded-xl border bg-card p-5 shadow-soft">
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={name} className="text-[13px] font-semibold">{label}</label>
        <div className="flex rounded-lg border p-0.5 text-xs">
          <button type="button" onClick={() => setPreview(false)} className={cn('inline-flex items-center gap-1 rounded-md px-2.5 py-1', !preview && 'bg-primary text-primary-foreground')}>
            <Pencil className="h-3 w-3" /> Write
          </button>
          <button type="button" onClick={() => setPreview(true)} className={cn('inline-flex items-center gap-1 rounded-md px-2.5 py-1', preview && 'bg-primary text-primary-foreground')}>
            <Eye className="h-3 w-3" /> Preview
          </button>
        </div>
      </div>
      {/* The textarea stays mounted (hidden in preview) so its value is always submitted. */}
      <Textarea id={name} name={name} rows={rows} value={value} onChange={(ev) => onChange(ev.target.value)} className={cn('font-mono text-[13px]', preview && 'hidden')} />
      {preview && (
        <div className="min-h-32 rounded-lg border bg-background p-4">
          {value.trim() ? <RichText text={value} /> : <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>}
        </div>
      )}
      {error ? <p className="mt-1.5 text-xs text-destructive">{error}</p> : <p className="mt-1.5 text-xs text-muted-foreground">{FORMAT_HELP}</p>}
    </div>
  );
}
