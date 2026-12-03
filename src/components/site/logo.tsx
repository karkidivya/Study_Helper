import Link from 'next/link';
import { APP_NAME, cn } from '@/lib/utils';

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn('group inline-flex items-center gap-2.5', className)} aria-label={`${APP_NAME} home`}>
      <span
        className={cn(
          'relative inline-flex h-9 w-9 items-center justify-center rounded-lg',
          light ? 'bg-white/10' : 'bg-primary'
        )}
      >
        {/* An open book / bridge mark */}
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
          <path d="M3 17c3-5 6-7.5 9-7.5S18 12 21 17" stroke="hsl(36 92% 56%)" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M5 17v-3M12 17V9.5M19 17v-3" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <path d="M2.5 19.5h19" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      <span className={cn('font-serif text-[1.35rem] font-semibold tracking-tight', light ? 'text-white' : 'text-primary')}>
        {APP_NAME}
      </span>
    </Link>
  );
}
