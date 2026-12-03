'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Briefcase, FileStack, LayoutDashboard, Search, Send, Settings, Wallet, PenSquare } from 'lucide-react';
import { cn } from '@/lib/utils';

const STUDENT = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/requests', label: 'My requests', icon: FileStack },
  { href: '/dashboard/contracts', label: 'Hired helpers', icon: Briefcase },
  { href: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

const HELPER = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/requests', label: 'Find work', icon: Search },
  { href: '/dashboard/offers', label: 'My offers', icon: Send },
  { href: '/dashboard/contracts', label: 'My jobs', icon: Briefcase },
  { href: '/dashboard/earnings', label: 'Earnings', icon: Wallet },
  { href: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { href: '/dashboard/settings', label: 'Profile & settings', icon: Settings },
];

export function Sidebar({ role, unread }: { role: 'student' | 'helper'; unread: number }) {
  const pathname = usePathname();
  const items = role === 'helper' ? HELPER : STUDENT;
  const isActive = (href: string) => (href === '/dashboard' ? pathname === href : pathname.startsWith(href));
  return (
    <>
      {/* Desktop */}
      <nav className="hidden lg:block" aria-label="Dashboard">
        <div className="sticky top-24 space-y-1">
          {role === 'student' && (
            <Link href="/post" className="mb-4 flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-sm hover:bg-accent/90">
              <PenSquare className="h-4 w-4" /> New request
            </Link>
          )}
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive(href) ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground/75 hover:bg-secondary hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="flex-1">{label}</span>
              {href.endsWith('notifications') && unread > 0 && (
                <span className={cn('rounded-full px-1.5 text-[11px] font-bold', isActive(href) ? 'bg-white/20' : 'bg-destructive text-white')}>{unread}</span>
              )}
            </Link>
          ))}
        </div>
      </nav>
      {/* Mobile: horizontal tabs */}
      <nav className="-mx-5 mb-6 flex gap-1 overflow-x-auto border-b px-5 pb-px lg:hidden" aria-label="Dashboard">
        {items.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium',
              isActive(href) ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
