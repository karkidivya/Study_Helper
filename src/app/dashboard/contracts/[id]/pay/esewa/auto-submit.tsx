'use client';

import { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';

export function AutoSubmit({ action, fields }: { action: string; fields: Record<string, string> }) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => ref.current?.submit(), []);
  return (
    <form ref={ref} action={action} method="POST" className="flex flex-col items-center gap-4 py-24 text-center">
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="text-muted-foreground">Redirecting you to eSewa…</p>
      <noscript><button type="submit" className="underline">Continue to eSewa</button></noscript>
    </form>
  );
}
