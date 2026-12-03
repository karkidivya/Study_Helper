'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, LayoutDashboard, LogOut, Menu, Settings, X, PenSquare, Search } from 'lucide-react';
import { Logo } from './logo';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { logoutAction } from '@/lib/actions/auth';
import { cn } from '@/lib/utils';

export type HeaderUser = { name: string; role: 'student' | 'helper'; avatarUrl: string | null; unread: number } | null;

const NAV = [
  { href: '/experts', label: 'Find experts' },
  { href: '/requests', label: 'Browse requests' },
  { href: '/subjects', label: 'Subjects' },
  { href: '/how-it-works', label: 'How it works' },
];

export function Header({ user }: { user: HeaderUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the mobile menu on navigation (adjust state during render, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  const cta =
    user?.role === 'helper'
      ? { href: '/requests', label: 'Find work', icon: Search }
      : { href: '/post', label: 'Post a request', icon: PenSquare };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full border-b transition-all',
        scrolled ? 'border-border bg-background/90 backdrop-blur-md shadow-[0_1px_0_hsl(var(--border))]' : 'border-transparent bg-background'
      )}
    >
      <div className="container flex h-16 items-center gap-8">
        <Logo />
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
          {NAV.map((n) => {
            const active = pathname === n.href || pathname.startsWith(n.href + '/');
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active ? 'text-primary bg-secondary' : 'text-foreground/75 hover:text-foreground hover:bg-secondary/70'
                )}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Button asChild variant="accent" size="sm" className="hidden sm:inline-flex h-9 px-4">
                <Link href={cta.href}>
                  <cta.icon className="h-4 w-4" /> {cta.label}
                </Link>
              </Button>
              <Link
                href="/dashboard/notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-secondary"
                aria-label={`Notifications${user.unread ? ` (${user.unread} unread)` : ''}`}
              >
                <Bell className="h-[18px] w-[18px]" />
                {user.unread > 0 && (
                  <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                    {user.unread > 9 ? '9+' : user.unread}
                  </span>
                )}
              </Link>
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenu((m) => !m)}
                  className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 hover:bg-secondary"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                >
                  <Avatar name={user.name} src={user.avatarUrl} size={32} />
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border bg-card shadow-lift animate-fade-up">
                    <div className="border-b px-4 py-3">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="text-xs capitalize text-muted-foreground">{user.role} account</p>
                    </div>
                    <div className="p-1.5 text-sm">
                      <MenuLink href="/dashboard" icon={LayoutDashboard}>Dashboard</MenuLink>
                      <MenuLink href="/dashboard/settings" icon={Settings}>Settings</MenuLink>
                      <form action={logoutAction}>
                        <button className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-destructive hover:bg-destructive/5">
                          <LogOut className="h-4 w-4" /> Log out
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden sm:inline-flex px-3 py-2 text-sm font-medium text-foreground/80 hover:text-foreground">
                Log in
              </Link>
              <Button asChild variant="outline" size="sm" className="hidden md:inline-flex h-9">
                <Link href="/become-a-helper">Become a helper</Link>
              </Button>
              <Button asChild variant="accent" size="sm" className="h-9 px-4">
                <Link href="/post">Get help</Link>
              </Button>
            </>
          )}
          <button
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-secondary"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t bg-background animate-fade-up">
          <nav className="container flex flex-col py-3" aria-label="Mobile">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-md px-2 py-3 text-base font-medium hover:bg-secondary">
                {n.label}
              </Link>
            ))}
            {!user && (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-4">
                <Button asChild variant="outline"><Link href="/login">Log in</Link></Button>
                <Button asChild><Link href="/signup">Sign up</Link></Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, icon: Icon, children }: { href: string; icon: typeof Bell; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-md px-3 py-2 hover:bg-secondary">
      <Icon className="h-4 w-4 text-muted-foreground" /> {children}
    </Link>
  );
}
