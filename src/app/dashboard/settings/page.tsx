import { eq } from 'drizzle-orm';
import { BadgeCheck, Clock, ShieldAlert, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/page-header';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { helperSubjects } from '@/lib/db/schema';
import { getSubjects } from '@/lib/queries';
import { PasswordForm, ProfileForm } from './forms';

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser('/dashboard/settings');
  const { welcome } = await searchParams;
  const [subjects, mine] = await Promise.all([
    getSubjects(),
    db.select({ id: helperSubjects.subjectId }).from(helperSubjects).where(eq(helperSubjects.helperId, user.id)),
  ]);
  const helper = user.role === 'helper';

  const banner = {
    none: { icon: Sparkles, tone: 'border-primary/20 bg-primary/[0.04]', title: welcome ? 'Welcome! Let’s set up your expert profile' : 'Complete your profile to get verified', body: 'Fill in every section below, then submit. Our team reviews new helpers within 24 hours.' },
    pending: { icon: Clock, tone: 'border-accent/40 bg-accent/10', title: 'Your profile is under review', body: 'We’ll notify you as soon as it’s approved. You can still edit your details meanwhile.' },
    approved: { icon: BadgeCheck, tone: 'border-success/30 bg-success/[0.05]', title: 'You’re a verified helper', body: 'Your profile is public and you can send offers on any open request.' },
    rejected: { icon: ShieldAlert, tone: 'border-destructive/30 bg-destructive/5', title: 'Your profile needs changes', body: 'Please strengthen your bio and qualifications, then resubmit for verification.' },
  }[user.helperStatus];

  return (
    <div className="space-y-6">
      <PageHeader title={helper ? 'Profile & settings' : 'Settings'} description={helper ? 'Your public expert profile and account settings.' : 'Your account details.'} />
      {helper && (
        <div className={`flex gap-4 rounded-xl border p-5 ${banner.tone}`}>
          <banner.icon className="mt-0.5 h-6 w-6 shrink-0" />
          <div>
            <p className="font-semibold">{banner.title}</p>
            <p className="text-sm text-foreground/75">{banner.body}</p>
          </div>
        </div>
      )}
      <ProfileForm
        // Explicit pick: never serialise the full user row (password hash) to the client.
        profile={{
          name: user.name,
          phone: user.phone,
          institution: user.institution,
          avatarUrl: user.avatarUrl,
          role: user.role,
          helperStatus: user.helperStatus,
          headline: user.headline,
          bio: user.bio,
          education: user.education,
          yearsExperience: user.yearsExperience,
          hourlyRate: user.hourlyRate,
          languages: user.languages,
        }}
        subjects={subjects.map((s) => ({ id: s.id, name: s.name, group: s.group }))}
        selected={mine.map((m) => m.id)}
      />
      <PasswordForm />
      <p className="text-xs text-muted-foreground">Signed in as {user.email}</p>
    </div>
  );
}
