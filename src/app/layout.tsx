import type { Metadata } from 'next';
import { Inter, Newsreader } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';
import { APP_NAME, APP_URL, SUPPORT_EMAIL } from '@/lib/utils';
import { socialProfiles } from '@/lib/social';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
});

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: `${APP_NAME} — Expert tutoring and study help for university students`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    'Tell us what you are stuck on, agree a price with our team, and learn with a specialist tutor. Help with essays, reports, theses, summaries, paraphrasing, presentations, documentation, coding, websites and apps, in nursing, child education and more, for students in Nepal, Australia, New Zealand, the UK, Europe and the US.',
  keywords: ['online tutor', 'university tutoring', 'study help', 'project guidance', 'essay feedback', 'tutor Australia', 'tutor UK', 'tutor Nepal', 'assignment help Nepal', 'essay help', 'thesis help', 'nursing assignment help', 'child education', 'website development help', 'app development help'],
  openGraph: { type: 'website', siteName: APP_NAME },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const sameAs = socialProfiles();
  const org = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: APP_NAME,
    url: APP_URL,
    email: SUPPORT_EMAIL,
    ...(sameAs.length ? { sameAs } : {}),
  };
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable}`}>
      <body className="font-sans">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, '\\u003c') }} />
        {children}
        <Toaster richColors position="top-center" closeButton />
      </body>
    </html>
  );
}
