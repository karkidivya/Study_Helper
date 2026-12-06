@AGENTS.md

# StudyBridge — tutoring & project-guidance service (students in Nepal and abroad)

One-sided service, not a marketplace. The flow:
1. A student submits a problem with the amount they offer.
2. The team accepts the offer or quotes; the student accepts or counter-offers (max 3), and the team re-quotes or accepts.
3. Once a price is agreed, the admin assigns a tutor.
4. Student and tutor work in a contract workspace.
5. The student marks the job complete or asks for a follow-up (max 2), or opens a dispute.
6. The student leaves a review.

**No online payments**: the price is negotiated only, and public pages never show amounts (always "Negotiable"). Focus is on assignment types (`HELP_TYPES`: essay, report, thesis, summary, paraphrasing, presentation, documentation, coding, website, app_development, problem_set, lab_report, project, exam_prep, other). There is also a public **Solved problems** library (`/solved`, managed in `/admin/problems`) with ratings and comments. Strictly learning support: tutors never write work for submission, and the admin declines such requests (keep this framing in all copy). Built on the same stack as `../nepal-shop` (separate repo; never touch nepal-shop or its Neon databases from here). Full feature list and architecture: README.md.

## Commands
- `npm run dev` (port 3007) · `npm run typecheck` · `npm run lint` · `npm run build`
- `npm run db:push` (schema → DB) · `npm run db:seed` (add `-- --reset` to truncate first)
- Local DB: `DATABASE_URL=postgresql://localhost:5432/studybridge_v2` in `.env.local` / `.env` (gitignored). Already seeded.
- The old `studybridge` DB still has the pre-pivot schema (marketplace + payments). It is unused and safe to drop once the user agrees.

## Sign-in
- **Google only** (OIDC code flow + PKCE in `src/lib/google.ts`, routes `src/app/api/auth/google/*`). Needs `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`; redirect URI `{NEXT_PUBLIC_APP_URL}/api/auth/google/callback`.
- How accounts are matched (`src/lib/accounts.ts`):
  - Match by `googleId`.
  - Otherwise link by verified email. This is how admin-created tutors get their login.
  - Otherwise create a student.
- `requireUser` redirects users without `termsAcceptedAt` to `/welcome` (onboarding).
- Demo one-click logins on `/login` for `student@demo.test` (Olivia, Sydney, AUD) and `helper@demo.test` (Aashish Shrestha, BE Computer Engineering, Pulchowk Campus). The seeded team is 3 engineering graduates: Aashish (Pulchowk), Sneha Maharjan (Thapathali), Rohan Karki (Kathmandu University). Shown outside production or with `AUTH_DEMO=true`.
- Admin: `/admin/login`, password from `ADMIN_PASSWORD` (`admin123` locally).

## Stack & conventions
- Next.js 16 App Router, React 19 server actions + `useActionState`; Tailwind 3 + shadcn-style primitives in `src/components/ui`.
- Drizzle ORM: `src/lib/db/index.ts` uses `pg` Pool for localhost URLs, neon-http otherwise (lazy Proxy). neon-http has **no interactive transactions**. Write sequential, idempotent or conditional updates instead (see `acceptQuote` in `src/lib/engagements.ts`).
- All timestamps are `timestamptz`; display them with `formatDate(d, withTime, user.timezone)`.
- Money is stored in **minor units** plus a `currency` (USD/AUD/NZD/GBP/EUR/NPR/INR); use `toMinor` and `formatPrice(minor, currency)` from `src/lib/utils.ts`. `MIN_PRICE` per currency is in `src/lib/constants.ts`.
- **Tutors never see the price.** Keep amounts out of workspace messages and tutor-facing lists (`ContractRow hidePrice`).
- Auth: jose JWT cookies: `sb_session` for users, `sb_admin` for the admin, `sb_oauth` for short-lived OAuth state (`src/lib/auth.ts`). Pick user fields explicitly when passing to the client.
- Validation with Zod in `src/lib/actions/*`; notifications via `src/lib/notify.ts` (in-app + optional Resend email, never throws).
- `requests.offerAmount` is the student's offer; it is also inserted as the first (student) quote. Request statuses: `submitted → quoted ⇄ countered → agreed → completed`, plus `declined` / `cancelled`. Quotes have an author (`team|student`) and a status (`pending|accepted|countered|rejected`).
- Contract statuses: `awaiting_tutor → active → delivered ⇄ revision → completed`, plus `disputed` / `cancelled`. `helperId` is null until assigned.
- DB role `helper` = tutor in the UI; `helperStatus: 'approved'` means listed publicly and assignable.
- Forms with long input submit through `useKeepFieldsAction` (`src/lib/use-keep-fields-action.ts`): React 19 resets uncontrolled fields after `<form action>` even when validation fails.
- Solved-problem text is light markdown rendered by `RichText` (no HTML). Ratings/comment counts are denormalised: call `refreshProblemStats` after changes.
- Tutors appear publicly only on `/experts` and `/experts/[id]`. Subject cards, subject pages, the home page and solved problems link to the request form (`/post?subject=…&type=…`) and credit "the StudyBridge team".
- Use `firstName()` for display names (skips titles like "Dr.").
- Deploy: OpenNext on Cloudflare (`wrangler.jsonc`, `npm run cf:deploy`).

## Status (as of 2026-12-05)
Pivoted from a Nepal marketplace with escrow payments to this one-sided, negotiation-only, Google-sign-in service. The pivot is uncommitted. Typecheck, lint, production build and Playwright end-to-end runs passed: the negotiation flow (offer → quote → counter → accept → assign → share → complete → review), the onboarding gate, solved problems (rate/re-rate, comment, rate limit, admin create/publish/unpublish/hide/delete) and a no-amounts check on public pages.

Not done yet (candidates for next work):
1. Decide whether the admin should also use Google sign-in (restricted to team emails) instead of `ADMIN_PASSWORD`
2. Rate limiting / Cloudflare Turnstile on the request and contact forms
3. Invoicing is outside the app; the app only records the agreed price
4. Hosting setup: production Neon DB, Google OAuth client, Cloudinary, Resend, Cloudflare deploy
5. Legal review of terms / privacy / integrity pages for each market
