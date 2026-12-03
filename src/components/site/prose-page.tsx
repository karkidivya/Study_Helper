/** Shared shell for long-form pages (policies, terms). */
export function ProsePage({ eyebrow, title, updated, children }: { eyebrow: string; title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="container max-w-3xl py-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">{title}</h1>
      {updated && <p className="mt-3 text-sm text-muted-foreground">Last updated {updated}</p>}
      <div className="mt-10 space-y-5 text-[16px] leading-relaxed text-foreground/85 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-2 [&_a]:text-primary [&_a]:underline">
        {children}
      </div>
    </div>
  );
}
