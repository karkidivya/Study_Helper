import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ProblemEditor } from '../problem-editor';
import { getEditorOptions } from '../editor-options';

export default async function NewProblemPage() {
  const { subjects, tutors } = await getEditorOptions();
  return (
    <div className="max-w-4xl space-y-5">
      <Link href="/admin/problems" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Solved problems</Link>
      <h1 className="text-3xl">New solved problem</h1>
      <ProblemEditor subjects={subjects} tutors={tutors} />
    </div>
  );
}
