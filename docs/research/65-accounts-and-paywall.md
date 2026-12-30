# Sign-in, storage and paywall options

Research for [#65](https://github.com/et-nat1995/LearnSystemDesign/issues/65). Prices are in USD, before tax, as published on 30 December 2026. Nothing was signed up for or prototyped.

## Short answer

- **Host:** Vercel (response header `server: Vercel` on https://systemdesign.et-nat.com/). Its free Hobby plan is for [personal or non-commercial use only](https://vercel.com/legal/terms), so selling anything means [Pro, $20 a month](https://vercel.com/docs/plans/pro-plan) with one deploying seat and $20 of usage credit.
- **Suggested stack:** Supabase (sign-in, Postgres, private file storage) with functions on Vercel. Offer GitHub and Google sign-in only, so there are no passwords or emails to run. About **$20 a month while building, $45 once people pay**, up to about $50 at 10,000 Learners.
- **Paywall:** paid Chapters must leave both the public repo and the public build output. A server check in front of today's files is not enough on its own, because the source is on GitHub.

## Where the app is today

- A static Vite build. Lessons and model answers are TSX components, and videos (9 to 11 MB each) are imported as assets, so all of it ships to anyone who loads the site.
- Progress is one versioned JSON object in `localStorage` (`src/course/progress.ts`), with a validator (`readProgress`). It can be stored per Learner as a single JSON column.
- Functions need no framework change: Vercel runs TypeScript files in [`/api`](https://vercel.com/docs/functions/runtimes/node-js).

## Cost assumptions

These are guesses, not measurements. A "Learner" is someone active in the month and signed in, who watches three videos (30 MB) and stores about 20 KB of progress.

| Learners | Video per month | Stored progress |
|---|---|---|
| 100 | 3 GB | 2 MB |
| 1,000 | 30 GB | 20 MB |
| 10,000 | 300 GB | 200 MB |

## Monthly cost

Every row includes Vercel Pro ($20).

| Option | 100 | 1,000 | 10,000 |
|---|---|---|---|
| A. Supabase | $20 ($45 with Supabase Pro) | $45 | $45 to $50 |
| B. Clerk + Neon + Vercel Blob | $20 | $20 | $20 to $60 |
| C. Better Auth + Neon + Vercel Blob | $20 | $20 | $20 to $60 |
| D. Firebase | $20 | $20 | about $45 |

## The options

### A. Supabase: sign-in, database and files in one

- [Free](https://supabase.com/pricing): 50,000 monthly active users, 500 MB database, 1 GB files, 5 GB egress plus 5 GB cached, two projects. No backups, and projects with [low activity over 7 days are paused](https://supabase.com/docs/guides/platform/free-project-pausing). Going over the quota leads to [restrictions](https://supabase.com/docs/guides/platform/billing-faq), not a bill. Files are capped at [50 MB each](https://supabase.com/docs/guides/storage/uploads/file-limits).
- [Pro, from $25](https://supabase.com/pricing): 100,000 users, 8 GB database, 100 GB files, 250 GB egress plus 250 GB cached, daily backups, no pausing. Extra egress is [$0.09 per GB, cached $0.03](https://supabase.com/docs/guides/platform/manage-your-usage/egress).
- At 1,000 Learners the video alone passes the free egress, so Pro is needed. It is also the sensible choice as soon as someone pays.
- **Effort: lowest.** The browser can read and write progress directly, protected by [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security). Functions are needed only for the payment webhook and for handing out paid content.
- **Catches:** the built-in email sender only mails [the project team, 2 an hour](https://supabase.com/docs/guides/auth/auth-smtp), so email sign-in needs your own provider ([Resend is free to 3,000 a month, 100 a day](https://resend.com/pricing)). The session sits in local storage unless you [move it to cookies](https://supabase.com/docs/guides/auth/server-side).
- **Lock-in: low to medium.** Plain Postgres, the auth server is [MIT licensed](https://github.com/supabase/auth), and it can be [self-hosted](https://supabase.com/docs/guides/self-hosting). Policies written against its auth helpers would need rework elsewhere.

### B. Clerk (sign-in) + Neon (database) + Vercel Blob (files)

- [Clerk](https://clerk.com/pricing): free to 50,000 monthly retained users with its branding on the sign-in screens. Pro is $25 ($20 billed yearly). Production needs [your own domain records and OAuth credentials](https://clerk.com/docs/guides/development/deployment/production).
- [Neon](https://neon.com/pricing): free plan has 1 GB storage, 100 compute hours and 5 GB egress per project, and always sleeps after 5 idle minutes. A paid plan has no minimum, at $0.106 per compute hour. The smallest [compute is 0.25](https://neon.com/docs/manage/computes), so staying awake at that size all month is about 183 hours, or about $19.
- [Vercel Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing) on Pro is billed by use against the $20 credit. Transfer is [$0.05 to $0.117 per GB](https://vercel.com/docs/pricing/regional-pricing), so $15 to $35 for 300 GB, plus a little for cache misses.
- Pro's [Flat Rate CDN](https://vercel.com/docs/pricing/flat-rate-cdn) would cover 1 TB, but it excludes projects where media is most of the bandwidth, which may apply here. The table assumes per-GB billing.
- **Effort: medium.** Three products, and every progress read and write goes through a function you write. Ready-made sign-in screens, a [`__session` cookie](https://clerk.com/docs/guides/how-clerk-works/cookies) on your own domain, and [server-side session checks](https://clerk.com/docs/reference/backend/authenticate-request).
- **Lock-in: medium.** Clerk is the sticky part, though users can be [exported on every plan](https://clerk.com/pricing). Neon is plain Postgres.

### C. Better Auth (library in your functions) + Neon + Vercel Blob

- [Better Auth](https://better-auth.com/docs/introduction) is an [MIT licensed](https://github.com/better-auth/better-auth) TypeScript library, so sign-in costs nothing beyond the functions and database. [Neon Auth](https://neon.com/docs/auth/overview) is a managed version, free to 60,000 users; its page does not say whether it is generally available.
- **Effort: highest.** You own sessions, sign-in screens, security updates and any email.
- **Lock-in: lowest.** Your code and your tables.

### D. Firebase: Auth + Firestore + Cloud Storage

- Auth is free to 50,000 users and Firestore to 50,000 reads and 20,000 writes a day, but [Cloud Storage needs the pay-as-you-go Blaze plan](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024). New buckets in three US regions get [100 GB of downloads free a month](https://firebase.google.com/pricing).
- Budget alerts [do not cap spending](https://firebase.google.com/docs/projects/billing/avoid-surprise-bills).
- **Effort: medium.** [Storage rules](https://firebase.google.com/docs/storage/security) can check the signed-in user's token, so a "paid" claim set by the payment webhook could guard files without a download function.
- **Lock-in: highest.** Firestore's data model and rules do not move. Users [can be exported](https://firebase.google.com/docs/cli/auth).

## Keeping paid content from people who haven't paid

### 1. Get it out of the public repo

By making a repo public you [let other GitHub users view and fork it](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) (section D.5). This repo has no licence file, which does not stop anyone reading it. The two live Chapters (scaling and caching) are already public and in its history, so treat them as free for good. The same applies to anything else committed here.

For new paid Chapters, either:

- **Keep them in a private repo** that builds them and uploads the results to private storage. The public app fetches them after a check. Extra work: a separately built Chapter has to share the app's React and lesson components.
- **Make the app repo private.** Simplest by far: paid content builds with everything else and is only gated.

Two tempting routes do not work well. Vercel [fails on private Git submodules](https://vercel.com/docs/builds/build-features). Its documented private-package method puts an access token in `package.json`, which a public repo would leak.

### 2. Gate it on the server

The payment webhook records who has paid. Learners must not be able to write that record.

| Content | How to serve it |
|---|---|
| Lesson text and model answers (TSX) | Build each paid Chapter as its own file. Serve it from a function that checks the subscription, or gate its path with [Routing Middleware](https://vercel.com/docs/routing-middleware), which runs before the CDN cache |
| Video and captions | Private storage and a short-lived signed URL: [Supabase](https://supabase.com/docs/guides/storage/serving/downloads) or [Vercel Blob](https://vercel.com/docs/vercel-blob/vercel-signed-urls) (Blob links last 1 hour by default, 7 days at most) |

- Middleware over static files is the least code when the repo is private. Vercel [advises against relying on middleware](https://vercel.com/docs/vercel-blob/private-storage) for private files, because a mistake exposes them, so test that a signed-out request fails.
- A browser's [`import()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import) takes only an address and import options, not an `Authorization` header. Loading paid code with it needs a cookie session.
- Streaming video through a function [adds transfer charges](https://vercel.com/docs/vercel-blob/private-storage); a signed URL avoids that.
- Moving lessons into database rows would mean rewriting TSX as data. Not worth it for this.

### What no option protects

A signed URL works for anyone who has it until it expires. A subscriber can copy what they can see. The Simulator engine and Challenge scoring run in the browser, so progress and Stars are whatever the browser reports.

## Unverified

- The usage assumptions above. The app has no analytics.
- Whether Flat Rate CDN would accept this app's video traffic.
- Whether Supabase counts signed-URL downloads as cached or uncached egress. The $50 figure assumes uncached.
- The Firebase price above 100 GB for new buckets. The $45 figure assumes $0.12 per GB, the rate listed for older buckets.
- Supabase cookie sessions working with Vercel Middleware in a plain Vite app. Prototype before committing.
- Whether a price page or pre-order on Hobby ([#68](https://github.com/et-nat1995/LearnSystemDesign/issues/68)) counts as commercial use. Assume it may.
- Moving off Vercel was not researched.
