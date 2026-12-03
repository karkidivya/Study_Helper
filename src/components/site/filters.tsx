'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Option = { value: string; label: string };
type SelectDef = { name: string; label: string; options: Option[] };

/** URL-driven filter bar: search box (debounced) + selects. Keeps the URL shareable. */
export function Filters({ placeholder, selects }: { placeholder: string; selects: SelectDef[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [pending, start] = useTransition();

  const push = (updates: Record<string, string>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) (v ? sp.set(k, v) : sp.delete(k));
    sp.delete('page');
    start(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ''}`, { scroll: false }));
  };

  useEffect(() => {
    if (q === (params.get('q') ?? '')) return;
    const t = setTimeout(() => push({ q }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = selects.some((s) => params.get(s.name)) || !!params.get('q');

  return (
    <div className="rounded-xl border bg-card p-3 shadow-soft">
      <div className="flex flex-col gap-2 lg:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            aria-label="Search"
            className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-9 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
          />
          {pending && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          {selects.map((s) => (
            <select
              key={s.name}
              aria-label={s.label}
              value={params.get(s.name) ?? ''}
              onChange={(e) => push({ [s.name]: e.target.value })}
              className={cn(
                'h-10 rounded-lg border border-input bg-background px-3 pr-8 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30',
                params.get(s.name) && 'border-primary/40 bg-primary/[0.03] font-medium'
              )}
            >
              {s.options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          ))}
          {active && (
            <button
              onClick={() => {
                setQ('');
                start(() => router.replace(pathname, { scroll: false }));
              }}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-lg px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-4 w-4" /> Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
