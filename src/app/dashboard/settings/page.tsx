import { eq } from 'drizzle-orm';
import { Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/page-header';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { helperSubjects } from '@/lib/db/schema';
import { getSubjects } from '@/lib/queries';
import { ProfileForm } from './forms';

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser('/dashboard/settings');
  const { welcome } = await searchParams;
  const [subjects, mine] = await Promise.all([
    getSubjects(),
    db.select({ id: helperSubjects.subjectId }).from(helperSubjects).where(eq(helperSubjects.helperId, user.id)),
  ]);
  const helper = user.role === 'helper';

  const incomplete = helper && (!user.bio || !user.education);

  return (
    <div className="space-y-6">
      <PageHeader title={helper ? 'Profile & settings' : 'Settings'} description={helper ? 'Your public tutor profile and account settings.' : 'Your account details.'} />
      {(incomplete || welcome) && helper && (
        <div className="flex gap-4 rounded-xl border border-primary/20 bg-primary/[0.04] p-5">
          <Sparkles className="mt-0.5 h-6 w-6 shrink-0" />
          <div>
            <p className="font-semibold">Complete your tutor profile</p>
            <p className="text-sm text-foreground/75">Add a bio, your qualifications and a photo. Students see this when you’re assigned to them.</p>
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
          country: user.country,
          currency: user.currency,
          timezone: user.timezone,
          headline: user.headline,
          bio: user.bio,
          education: user.education,
          yearsExperience: user.yearsExperience,
          languages: user.languages,
        }}
        subjects={subjects.map((s) => ({ id: s.id, name: s.name, group: s.group }))}
        selected={mine.map((m) => m.id)}
      />
      <p className="text-xs text-muted-foreground">Signed in with Google as {user.email}</p>
    </div>
  );
}
