# StudyBridge — tutoring & project guidance service

A one-sided tutoring service for students in Nepal and abroad (Australia, New
Zealand, the UK, Europe and the USA). A student describes what they're stuck on, our team
sends a price quote, the student accepts it or makes a counter-offer, and once a
price is agreed the team assigns a tutor. The student and tutor then work together
in a private workspace until the student marks the job complete.

It is learning support only: explanations, tutoring, feedback on the student's own
drafts, and project guidance. Tutors never write work for submission. The team
declines requests that ask for it (see `/integrity`).

There is **no online payment**. The price is agreed by negotiation, and invoicing
happens outside the app.

Stack: Next.js 16 (App Router) with React 19, Tailwind with shadcn-style
primitives, Drizzle ORM on Postgres (Neon), Google sign-in (OIDC) with JWT session
cookies via `jose`, Zod-validated server actions, Resend, and deployment to
Cloudflare Workers through OpenNext.

The brand name comes from `NEXT_PUBLIC_APP_NAME` (default **StudyBridge**).

## Features

**Public site:**
- Home page organised by assignment type: coding, essays and reports, maths and
  problem sets, lab reports, projects, exam prep.
- **Solved problems** (`/solved`): worked examples with code blocks. They can be
  filtered by assignment type and subject, rated 1–5 stars and discussed in
  comments by signed-in users.
- Tutor profiles showing degree and campus. Tutors appear only on `/experts`:
  subjects, the home page and solved problems point to the organisation and the
  request form (`/post?subject=…&type=…`), never to a named tutor.
- Floating social and chat buttons (for now Instagram, YouTube and WhatsApp) in the
  bottom-right corner of public pages. Set the links and numbers, and which
  networks are shown (`SHOWN`), in `src/lib/social.ts`; empty ones are hidden in
  production.
- Subject pages and a pricing page. No amounts are shown anywhere: every price is
  "Negotiable".
- How it works, FAQ, careers, contact, the academic integrity policy, terms,
  privacy, sitemap and robots.

**Sign-in:** Google only, with no passwords. The first sign-in creates a student
account. New users then complete `/welcome`, which collects country, currency, time
zone and acceptance of the terms.

**Students:**
- Send a problem, giving subject, level, assignment type, a description, uploads
  (brief, code, draft), a deadline and **the amount they offer** in their
  currency. They can optionally name a preferred tutor.
- The offer opens the negotiation. The team accepts it or replies with a quote.
  The student can accept the quote or make up to 3 counter-offers.
- Rate and comment on solved problems.
- Chat and share files with the assigned tutor.
- Mark the job complete, ask for up to 2 follow-ups, or report a problem.
- Leave a review.
- Dates are shown in the student's own time zone.

**Tutors** (created by the admin):
- Sign in with the Google account whose email the admin registered.
- Fill in their public profile.
- See jobs assigned to them, including the brief, without the price.
- Chat and share work.

**Admin** (`/admin`, password login):
- Work the request queue: accept the student's offer or counter-offer, send a
  quote, or decline with a reason shown to the student.
- **Solved problems** (`/admin/problems`):
  - Create and edit problems in a light-markdown editor with preview.
  - Publish or unpublish them, and credit a tutor.
  - Delete them.
  - Moderate comments: hide, show or delete.
- Assign or reassign tutors. Subject specialists are listed first, then tutors
  sorted by workload.
- Resolve disputes.
- Add tutors and hide or list them.
- Suspend users, manage subjects, and work the contact inbox.
- See stats: quote acceptance rate and agreed value per currency.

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

**Demo logins.** Outside production, `/login` shows one-click buttons for the
seeded accounts. Set `AUTH_DEMO=true` to show them in production. They work
without Google keys:

| Account | Email |
|---|---|
| Student (Olivia, Sydney, AUD) with a quote to review, an active session, shared work to check and a job waiting for a tutor | `student@demo.test` |
| Tutor (Aashish Shrestha, BE Computer Engineering, Pulchowk Campus) with assigned jobs | `helper@demo.test` |

The seed also creates two more tutors and six published solved problems with
ratings and comments, plus one draft:
- Sneha Maharjan (BE Electronics, Thapathali Campus)
- Rohan Karki (BE Civil, Kathmandu University)

The solved-problem content is in `src/lib/db/seed-problems.ts`.
| Admin | `/admin/login` with `ADMIN_PASSWORD` |

**Google sign-in.** In Google Cloud console, go to APIs & Services → Credentials
and create an OAuth client ID of type *Web application*. Add this authorised
redirect URI:

```
{NEXT_PUBLIC_APP_URL}/api/auth/google/callback    e.g. http://localhost:3007/api/auth/google/callback
```

Then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

## How it fits together

```
request: submitted (student's offer) ──team quote──▶ quoted ──student counters──▶ countered ──team re-quotes──▶ quoted …
                                     │                              │
                         student accepts                 team accepts counter          (or: declined / cancelled)
                                     ▼                              ▼
                                  agreed ──▶ contract: awaiting_tutor ──admin assigns──▶ active
                                                                                          │ tutor shares work
                                                                                          ▼
                     completed ◀──student marks complete── delivered ⇄ revision (max 2 follow-ups)
                                                      any open state ──▶ disputed ──admin──▶ completed / cancelled
```

| Path | What's there |
|---|---|
| `src/lib/db/schema.ts` | Tables: users, subjects, helper_subjects (tutor ↔ subject), requests, quotes, contracts (engagements), messages, reviews, notifications, inquiries, solved_problems, problem_ratings, problem_comments |
| `src/lib/problems.ts`, `src/lib/actions/problems.ts` | Solved problems: public reads, rating (one per user, upserted), comments (rate-limited), stats refresh |
| `src/components/site/rich-text.tsx` | Safe light-markdown renderer for solved problems (headings, lists, code fences, inline code, bold) |
| `src/lib/engagements.ts` | `acceptQuote`: idempotently turns an accepted quote into a contract |
| `src/lib/actions/*` | Server actions: `requests` (submit, accept, counter, cancel), `contracts` (chat, share work, follow-up, complete, dispute, review), `auth` (onboarding, demo login, logout), `profile` |
| `src/app/admin/actions.ts` | Quote, accept a counter, decline, assign a tutor, resolve a dispute, create or list tutors |
| `src/lib/google.ts`, `src/app/api/auth/google/*` | Google OIDC: authorization code + PKCE, ID token verified against Google's JWKS |
| `src/lib/accounts.ts` | Finds the user by Google ID, then links by verified email, otherwise creates a student |
| `src/lib/auth.ts` | Session cookies (`sb_session`, `sb_admin`), OAuth state cookie, `requireUser` (also enforces onboarding) |
| `src/app/(site)` | Public pages |
| `src/app/(auth)`, `src/app/welcome` | Sign-in and onboarding |
| `src/app/dashboard` | Signed-in app for students and tutors |
| `src/app/admin` | Admin panel |

**Money.** Amounts are stored in minor units (cents or pence) with a `currency`
column (USD, AUD, NZD, GBP, EUR, NPR or INR). Use `formatPrice(minor, currency)` and
`toMinor()` from `src/lib/utils.ts`. Minimum prices per currency are in
`src/lib/constants.ts`.

**Price visibility.** Tutors never see what the student agreed to pay. Keep prices
out of workspace messages and tutor-facing lists.

**Database driver.** `src/lib/db/index.ts` uses Neon's HTTP driver in production
and `pg` for a localhost URL. The Neon HTTP driver has no interactive
transactions, so state changes are conditional updates (e.g. claim a quote only
while it is `pending`) and inserts use `onConflictDoNothing`.

**Timestamps.** All columns are `timestamptz`. Display them with
`formatDate(date, withTime, user.timezone)`.

**Uploads.** Files go straight from the browser to Cloudinary (unsigned preset;
set its resource type to *auto* so PDFs and DOCX work). Without Cloudinary
configured, users attach links instead.

**Chat.** The workspace refreshes every 10 seconds; there is no websocket server.

## Deploy (Cloudflare)

```bash
npx wrangler secret put DATABASE_URL        # Neon URL
npx wrangler secret put JWT_SECRET
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put RESEND_API_KEY      # optional
npm run cf:deploy
```

Set `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_APP_NAME` in `wrangler.jsonc` `vars`.
They are inlined at build time. Add the production callback URL to the Google
OAuth client.

## Before going live

- **Invoicing.** The app records the agreed price but takes no payment. Decide how
  you invoice and collect, then assign a tutor.
- **Abuse protection.** Add rate limiting or Cloudflare Turnstile on the request
  and contact forms.
- **Admin sign-in.** The admin still uses a shared password (`ADMIN_PASSWORD`).
  Consider moving it to Google sign-in restricted to your team's emails.
- **Legal review.** Terms, privacy and the integrity policy are starting
  templates. Have them reviewed for each market you serve (Australia's TEQSA Act,
  England's Skills and Post-16 Education Act 2022 and New Zealand's Education and
  Training Act all outlaw contract cheating services).
