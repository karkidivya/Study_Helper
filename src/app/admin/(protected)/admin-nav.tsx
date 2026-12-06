'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookCheck, BookOpen, Briefcase, FileStack, GraduationCap, Inbox, LayoutDashboard, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/requests', label: 'Requests & quotes', icon: FileStack },
  { href: '/admin/contracts', label: 'Engagements', icon: Briefcase },
  { href: '/admin/problems', label: 'Solved problems', icon: BookCheck },
  { href: '/admin/tutors', label: 'Tutors', icon: GraduationCap },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/subjects', label: 'Subjects', icon: BookOpen },
  { href: '/admin/inquiries', label: 'Inquiries', icon: Inbox },
];

export function AdminNav({ badges }: { badges: Record<string, number> }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-0.5">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm', active ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white')}>
            <Icon className="h-4 w-4" /> <span className="flex-1">{label}</span>
            {badges[href] ? <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-foreground">{badges[href]}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
