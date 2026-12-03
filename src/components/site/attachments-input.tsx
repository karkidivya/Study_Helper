'use client';

import { useRef, useState } from 'react';
import { FileText, Link2, Loader2, Paperclip, X } from 'lucide-react';
import { toast } from 'sonner';
import type { Attachment } from '@/lib/db/schema';

const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
const uploadsEnabled = !!CLOUD && !!PRESET;
const MAX_MB = 15;

/**
 * Attachments field. Uploads straight from the browser to Cloudinary (unsigned
 * preset, resource type "auto" so PDFs/DOCX work); without Cloudinary set up,
 * users can attach a link (Google Drive, Dropbox…). Serialises to a hidden JSON input.
 */
export function AttachmentsInput({ name = 'attachments', compact = false }: { name?: string; compact?: boolean }) {
  const [files, setFiles] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [linkMode, setLinkMode] = useState(false);
  const [link, setLink] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(list)) {
        if (file.size > MAX_MB * 1024 * 1024) {
          toast.error(`${file.name} is larger than ${MAX_MB} MB`);
          continue;
        }
        const fd = new FormData();
        fd.append('file', file);
        fd.append('upload_preset', PRESET!);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/auto/upload`, { method: 'POST', body: fd });
        if (!res.ok) {
          toast.error(`Couldn’t upload ${file.name}`);
          continue;
        }
        const json = (await res.json()) as { secure_url: string };
        setFiles((f) => [...f, { url: json.secure_url, name: file.name }]);
      }
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function addLink() {
    const url = link.trim();
    if (!/^https?:\/\//.test(url)) return toast.error('Enter a full link starting with https://');
    let label = url;
    try {
      const u = new URL(url);
      label = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || u.hostname);
    } catch {}
    setFiles((f) => [...f, { url, name: label.slice(0, 80) }]);
    setLink('');
    setLinkMode(false);
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={JSON.stringify(files)} />
      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((f, i) => (
            <li key={f.url + i} className="flex items-center gap-2.5 rounded-lg border bg-secondary/40 px-3 py-2 text-sm">
              <FileText className="h-4 w-4 shrink-0 text-primary" />
              <a href={f.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate hover:underline">{f.name}</a>
              <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="text-muted-foreground hover:text-destructive">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {linkMode ? (
        <div className="flex gap-2">
          <input
            autoFocus
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addLink();
              }
            }}
            placeholder="https://drive.google.com/…"
            className="h-9 flex-1 rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-ring"
          />
          <button type="button" onClick={addLink} className="h-9 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground">Add</button>
          <button type="button" onClick={() => setLinkMode(false)} className="h-9 rounded-lg px-2 text-sm text-muted-foreground">Cancel</button>
        </div>
      ) : (
        <div className={compact ? 'flex gap-2' : 'flex flex-col gap-2 sm:flex-row'}>
          {uploadsEnabled && (
            <>
              <input ref={inputRef} type="file" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
              <button
                type="button"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
                className={
                  compact
                    ? 'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-secondary'
                    : 'flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary/40 hover:text-foreground'
                }
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
                {busy ? 'Uploading…' : compact ? 'Attach' : `Upload files (PDF, DOCX, images · max ${MAX_MB} MB)`}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setLinkMode(true)}
            className={
              compact || uploadsEnabled
                ? 'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-secondary'
                : 'flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-sm text-muted-foreground hover:border-primary/40 hover:bg-secondary/40 hover:text-foreground'
            }
          >
            <Link2 className="h-4 w-4" /> {uploadsEnabled ? 'Add link' : 'Attach a link to your file (Google Drive, Dropbox…)'}
          </button>
        </div>
      )}
    </div>
  );
}
