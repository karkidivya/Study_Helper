import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Renders the light markdown used for solved problems. Everything is plain React
 * text (no HTML injection). Supported:
 *   ```lang fenced code```, # / ## / ### headings, "- " bullets, "1. " numbered lists,
 *   blank-line paragraphs, inline `code` and **bold**.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  return <div className={cn('rich-text space-y-4 leading-relaxed', className)}>{parseBlocks(text)}</div>;
}

function parseBlocks(text: string): ReactNode[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fence = line.match(/^```\s*([\w+#-]*)\s*$/);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      i++; // closing fence (or end of text)
      out.push(
        <figure key={key++} className="overflow-hidden rounded-xl border bg-[#0f172a] text-[13px] text-slate-100">
          {fence[1] && <figcaption className="border-b border-white/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-slate-400">{fence[1]}</figcaption>}
          <pre className="overflow-x-auto p-4 leading-relaxed"><code>{code.join('\n')}</code></pre>
        </figure>
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const Tag = level === 1 ? 'h2' : level === 2 ? 'h3' : 'h4';
      out.push(
        <Tag key={key++} className={cn('font-serif text-primary', level === 1 ? 'text-2xl' : level === 2 ? 'text-xl' : 'text-lg')}>
          {inline(heading[2])}
        </Tag>
      );
      i++;
      continue;
    }

    // Lists: consecutive "- " / "* " or "1. " lines
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      while (i < lines.length && (ordered ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/).test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ''));
        i++;
      }
      const List = ordered ? 'ol' : 'ul';
      out.push(
        <List key={key++} className={cn('space-y-1.5 pl-6', ordered ? 'list-decimal' : 'list-disc')}>
          {items.map((it, j) => <li key={j}>{inline(it)}</li>)}
        </List>
      );
      continue;
    }

    // Paragraph: until a blank line or another block starts
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^```/.test(lines[i]) && !/^#{1,3}\s/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
      para.push(lines[i++]);
    }
    out.push(
      <p key={key++}>
        {para.map((p, j) => (
          <Fragment key={j}>
            {j > 0 && <br />}
            {inline(p)}
          </Fragment>
        ))}
      </p>
    );
  }
  return out;
}

function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      return <code key={i} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.88em] text-primary">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** Plain-text excerpt (markdown markers stripped) for cards and meta descriptions. */
export function excerpt(text: string, max = 180) {
  const plain = text
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/[`*#]/g, '')
    .replace(/^\s*([-]|\d+\.)\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? `${plain.slice(0, max - 1).trimEnd()}…` : plain;
}
