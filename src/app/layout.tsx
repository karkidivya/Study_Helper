import type { Metadata } from 'next';
import { Inter, Newsreader } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';
import { APP_NAME, APP_URL } from '@/lib/utils';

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
    default: `${APP_NAME} — Expert assignment help from verified tutors`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    'Post what you are stuck on, compare offers from verified subject experts, and pay only when you are satisfied. Tutoring, explanations, proofreading and project guidance for school and university students.',
  keywords: ['assignment help', 'homework help', 'online tutor', 'tutor Nepal', 'project guidance', 'proofreading'],
  openGraph: { type: 'website', siteName: APP_NAME },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable}`}>
      <body className="font-sans">
        {children}
        <Toaster richColors position="top-center" closeButton />
      </body>
    </html>
  );
}
