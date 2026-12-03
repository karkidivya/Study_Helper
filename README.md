# StudyBridge — assignment-help marketplace

A marketplace that connects students with verified subject experts for tutoring,
explanations, feedback and project guidance. Students post a request, helpers send
offers, the student hires one, pays into escrow, works with them in a private
workspace, and releases the payment when satisfied.

It uses the same stack and conventions as `nepal-shop`: Next.js 16 (App Router) +
React 19, Tailwind with shadcn-style primitives, Drizzle ORM on Postgres (Neon),
JWT auth with `jose`, Zod-validated server actions, eSewa & Khalti, Resend, and
deployment to Cloudflare Workers through OpenNext.

The brand name comes from `NEXT_PUBLIC_APP_NAME` (default **StudyBridge**).

## Features

**Public site:** home page, expert directory (search, subject, rating and price
filters), expert profiles with reviews, open-requests board, subject landing
pages, how it works, become a helper, FAQ, contact, academic-integrity policy,
terms, privacy, sitemap and robots.

**Students:** post a request (subject, level, help type, budget, deadline,
attachments, optional invite to a specific expert), compare offers, hire, pay
into escrow (eSewa / Khalti / demo), chat and share files, approve the delivery or
request up to 2 revisions, open a dispute, leave a review.

**Helpers:** onboarding profile (headline, bio, education, subjects, rate, payout
number), submit for verification, send / edit / withdraw offers, job workspace
with "Deliver work", earnings page (paid out / awaiting payout / in escrow, monthly
chart).

**Both:** dashboard with a "needs your attention" list, in-app notifications
(plus email via Resend when configured), and settings with a password change.

**Admin (`/admin`, password login):** platform stats (paid volume, fees, escrow,
payouts owed), helper verification queue, dispute resolution (release or refund),
marking payouts as sent, removing requests, suspending users, managing subjects,
and the contact inbox.

## Quick start (local)

```bash
npm install
cp .env.example .env.local        # then edit
# a local Postgres works for development:
#   createdb studybridge
#   DATABASE_URL=postgresql://localhost:5432/studybridge
cp .env.local .env                # drizzle-kit reads .env
npm run db:push                   # create tables
npm run db:seed                   # demo data (add `-- --reset` to wipe first)
npm run dev
```

Demo accounts (password `password123`):

| Account | Email |
|---|---|
| Student with an active job and a delivery to review | `student@demo.test` |
| Verified helper | `helper@demo.test` |
| Helper waiting for verification | `pending-helper@demo.test` |
| Admin | `/admin/login` with `ADMIN_PASSWORD` |

With no gateway keys set, checkout offers a **demo payment** (allowed outside
production, or when `PAYMENTS_DEMO=true`), so you can try the whole flow.

## How it fits together

```
request (open) ──offers──▶ hire ──▶ contract (awaiting_payment)
                                        │  eSewa / Khalti / demo → verified server-side
                                        ▼
                                   active ──deliver──▶ delivered ──approve──▶ completed ──admin──▶ payout released
                                     ▲                    │
                                     └──── revision ◀─────┘ (max 2)       any paid state ──▶ disputed ──admin──▶ release / refund
```

| Path | What's there |
|---|---|
| `src/lib/db/schema.ts` | Tables: users, subjects, helper_subjects, requests, offers, contracts, messages, reviews, notifications, inquiries |
| `src/lib/actions/*` | Server actions: auth, marketplace (post / offer / hire), contracts (pay, chat, deliver, revise, approve, dispute, review), profile |
| `src/lib/payments/` | eSewa and Khalti clients (from nepal-shop), plus `escrow.ts` (idempotent `markContractPaid`) |
| `src/app/api/payment/*` | Gateway return URLs. Each re-verifies the payment with the gateway before marking it paid |
| `src/lib/queries.ts`, `dashboard-queries.ts` | Read queries |
| `src/app/(site)` | Public pages |
| `src/app/(auth)` | Login and signup |
| `src/app/dashboard` | Signed-in app |
| `src/app/admin` | Admin panel |

**Money.** Stored in paisa (NPR × 100). The student pays offer + service fee
(`PLATFORM_FEE_PERCENT`, default 10%), and the helper receives the full offer price.

**Database driver.** `src/lib/db/index.ts` uses Neon's HTTP driver in production
and `pg` for a localhost URL. The code avoids interactive transactions, which the
Neon HTTP driver doesn't support.

**Timestamps.** All columns are `timestamptz`.

**Uploads.** Files go straight from the browser to Cloudinary (unsigned preset;
set its resource type to *auto* so PDFs and DOCX work). Without Cloudinary
configured, users attach links instead.

**Chat.** The workspace refreshes every 10 seconds; there is no websocket server.

## Deploy (Cloudflare, same as nepal-shop)

```bash
npx wrangler secret put DATABASE_URL     # Neon URL
npx wrangler secret put JWT_SECRET
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put KHALTI_SECRET_KEY   # and/or ESEWA_SECRET_KEY
npx wrangler secret put RESEND_API_KEY      # optional
npm run cf:deploy
```

Set `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_APP_NAME` in `wrangler.jsonc` `vars`.
They are inlined at build time.

## Before going live

- **Missing features:** password reset and email verification, rate limiting on
  login / signup / contact (e.g. Cloudflare Turnstile or WAF rules), and automatic
  release of payments N days after delivery when the student doesn't respond.
- **Payouts are manual:** the admin transfers the money and clicks "Mark paid out".
  The eSewa / Khalti merchant agreement must allow holding funds this way.
- **Legal pages:** terms, privacy and the integrity policy are reasonable starting
  templates. Have them reviewed for your jurisdiction.
- **Production keys:** switch the eSewa / Khalti URLs in `.env` from sandbox to
  production.
