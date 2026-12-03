import 'server-only';
import { Resend } from 'resend';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { notifications, users } from '@/lib/db/schema';
import { APP_NAME, APP_URL } from '@/lib/utils';

const resend =
  process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL
    ? new Resend(process.env.RESEND_API_KEY)
    : null;

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/**
 * In-app notification, plus an email when Resend is configured.
 * Never throws: a failed notification must not break the action that caused it.
 */
export async function notify(
  userId: string,
  n: { title: string; body?: string; href?: string; email?: boolean }
) {
  try {
    await db.insert(notifications).values({ userId, title: n.title, body: n.body, href: n.href });
    if (resend && n.email !== false) {
      const [u] = await db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, userId));
      if (!u) return;
      const link = n.href ? `${APP_URL}${n.href}` : APP_URL;
      await resend.emails.send({
        from: `${APP_NAME} <${process.env.RESEND_FROM_EMAIL}>`,
        to: u.email,
        subject: n.title,
        html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;padding:24px;color:#1a2238">
          <p style="font-size:13px;color:#667">${escape(APP_NAME)}</p>
          <h2 style="font-weight:600;margin:0 0 12px">${escape(n.title)}</h2>
          ${n.body ? `<p style="line-height:1.6">${escape(n.body)}</p>` : ''}
          <p style="margin-top:24px"><a href="${link}" style="background:#1a2e66;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Open ${escape(APP_NAME)}</a></p>
          <p style="font-size:12px;color:#889;margin-top:32px">Hi ${escape(u.name)}, you're receiving this because of activity on your account.</p>
        </div>`,
      });
    }
  } catch (err) {
    console.error('notify failed', err);
  }
}
