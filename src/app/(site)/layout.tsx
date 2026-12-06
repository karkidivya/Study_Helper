import { Header } from '@/components/site/header';
import { Footer } from '@/components/site/footer';
import { FloatingSocial } from '@/components/site/social-links';
import { getHeaderUser } from '@/lib/header-user';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getHeaderUser();
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:shadow-lift">
        Skip to content
      </a>
      <Header user={user} />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      <FloatingSocial />
    </div>
  );
}
