import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/site/logo';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Logo />
      <span className="mt-12 inline-flex h-14 w-14 items-center justify-center rounded-full bg-secondary"><Compass className="h-6 w-6 text-primary" /></span>
      <h1 className="mt-6 text-5xl">Page not found</h1>
      <p className="mt-3 max-w-md text-muted-foreground">The page you’re looking for may have moved, or the request may have been closed.</p>
      <div className="mt-8 flex gap-3">
        <Button asChild><Link href="/">Go home</Link></Button>
        <Button asChild variant="outline"><Link href="/requests">Browse requests</Link></Button>
      </div>
    </div>
  );
}
