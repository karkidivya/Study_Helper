import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'StudyBridge';
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@studybridge.example';

/** Money is stored in paisa (NPR × 100), as in nepal-shop. */
export function formatPrice(paisa: number): string {
  return `Rs ${(paisa / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}
export const toPaisa = (rupees: number) => Math.round(rupees * 100);
export const fromPaisa = (paisa: number) => paisa / 100;

export function feePercent(): number {
  const n = Number(process.env.PLATFORM_FEE_PERCENT ?? 10);
  return Number.isFinite(n) && n >= 0 ? n : 10;
}
export const serviceFeeFor = (amount: number) => Math.round((amount * feePercent()) / 100);

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function contractNumber(): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  return `SB-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
}

const HONORIFICS = /^(dr|prof|advocate|adv|mr|mrs|ms|er)\.?$/i;

/** "Dr. Prakash Adhikari" → "Prakash" (skips titles). */
export function firstName(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  return parts.find((p) => !HONORIFICS.test(p)) ?? parts[0] ?? '';
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((p) => p && !HONORIFICS.test(p))
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

/** "3 hours ago", "in 2 days" */
export function timeAgo(date: Date | string): string {
  const secs = (new Date(date).getTime() - Date.now()) / 1000;
  for (const [unit, size] of UNITS) {
    if (Math.abs(secs) >= size) return rtf.format(Math.round(secs / size), unit);
  }
  return 'just now';
}

/** Compact countdown to a deadline: "2d 4h left", "Overdue". */
export function timeLeft(date: Date | string): string {
  const ms = new Date(date).getTime() - Date.now();
  if (ms <= 0) return 'Past deadline';
  const h = Math.floor(ms / 3_600_000);
  const d = Math.floor(h / 24);
  if (d >= 1) return `${d}d ${h % 24}h left`;
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h >= 1 ? `${h}h ${m}m left` : `${m}m left`;
}

/** True when `date` is less than `hours` from now (also true if already past). */
export function isWithinHours(date: Date | string, hours: number): boolean {
  return new Date(date).getTime() - Date.now() < hours * 3_600_000;
}

/** Unique per-attempt suffix for gateway transaction ids. */
export function attemptSuffix(): string {
  return Date.now().toString(36);
}

export function formatDate(date: Date | string, withTime = false): string {
  return new Date(date).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function plural(n: number, word: string, pluralWord = `${word}s`) {
  return `${n} ${n === 1 ? word : pluralWord}`;
}
