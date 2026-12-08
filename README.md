# Pilates Studio Website

A premium, fully responsive website and booking platform for a Pilates training center. It is built with **Next.js 14 (App Router)**, **Tailwind CSS** and **Supabase** (PostgreSQL, Auth, Storage), with **Stripe** for payments.

- Public site: Home, About, Classes (plus a page per class), Instructors, Schedule & Booking, Pricing, Gallery (with lightbox), Contact (form, map, WhatsApp, hours) and FAQ.
- Customer accounts: sign up, sign in and password reset. Customers can buy packages, book, cancel and reschedule classes, see remaining sessions and history, and edit their profile.
- Admin dashboard: analytics, schedule, bookings and attendance, customers and roles, memberships, payments and refunds. It also edits classes, instructors, packages and pricing, the gallery (with image upload), testimonials, FAQ, website content, and reads contact messages and newsletter subscribers.
- Notifications by email (Resend) and WhatsApp (Meta Cloud API): booking confirmations, cancellations, reminders, membership expiry, payments and schedule changes.
- SEO: per-page metadata, Open Graph tags, JSON-LD for the studio and FAQ, `sitemap.xml` and `robots.txt`.

> **Sample content.** The studio name ("Equilibra Pilates"), instructors, testimonials, prices, certifications and contact details are **placeholders**. Replace them in the admin dashboard or in `src/lib/sample-data.json` before seeding. Stock photos come from Unsplash (free licence); replace them with your own photography.

---

## 1. Run it locally (demo mode, about 2 minutes)

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without a database the site runs in **demo mode**: every page renders with the sample content and a generated weekly timetable. Accounts, booking, payments and the admin dashboard switch on once Supabase is connected.

## 2. Connect Supabase (database, accounts, booking, admin)

1. Create a free project at https://supabase.com.
2. In **SQL Editor**, paste all of `supabase/migrations/0001_schema.sql` and click **Run**. This creates the tables, the row-level security rules, the booking functions and the `media` storage bucket.
3. Copy `.env.example` to `.env.local` and fill in the following from **Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (secret, server only)
   - `NEXT_PUBLIC_STUDIO_TIMEZONE`, for example `Europe/London` or `Asia/Dubai`. All class times use this timezone.
   - `NEXT_PUBLIC_CURRENCY`, for example `usd`, `eur` or `gbp`
4. Load the sample content and 4 weeks of classes:
   ```bash
   npm run seed
   ```
5. In **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000`. Then add `http://localhost:3000/auth/callback` to the Redirect URLs. When you deploy, add your production domain too.
6. Restart `npm run dev`, then sign up on the site.
7. **Make yourself an admin.** Run this in the SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   Sign in again. You now have a **Dashboard** link in the header, at `/admin`.

## 3. Connect Stripe (online payments)

1. Create an account at https://stripe.com and stay in **test mode** at first.
2. Put the secret key in `STRIPE_SECRET_KEY`.
3. Webhook:
   - Local testing: install the Stripe CLI and run `stripe listen --forward-to localhost:3000/api/stripe/webhook`. Put the `whsec_...` secret it prints in `STRIPE_WEBHOOK_SECRET`.
   - Production: go to **Developers → Webhooks → Add endpoint** with `https://YOUR_DOMAIN/api/stripe/webhook`. Select the events `checkout.session.completed`, `checkout.session.expired` and `charge.refunded`.
4. Test with card `4242 4242 4242 4242`, any future expiry date and any CVC.

How it works: **Buy now** creates a pending payment and redirects to Stripe Checkout, so card details never touch this server. The webhook then marks the payment as paid and adds the package to the customer's account. Admins can issue refunds from **Admin → Payments**, which refunds through Stripe and cancels the package.

**PayPal and local gateways.** The payment record is provider-agnostic (`payments.provider`). Until you add another gateway, admins can record in-studio, bank-transfer or local-gateway payments from **Admin → Customers → [customer] → Grant a package**. To add a gateway, mirror `src/app/actions/checkout.ts` and `src/app/api/stripe/webhook/route.ts` for that provider, and call the `grant_package` database function once payment is confirmed.

## 4. Optional integrations

| Feature | What you need | Where |
|---|---|---|
| Email notifications | A [Resend](https://resend.com) API key and a verified sending domain | `RESEND_API_KEY`, `EMAIL_FROM` |
| WhatsApp notifications | A Meta WhatsApp Cloud API token and phone number ID | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` |
| Class reminders and expiry warnings | Any random string | `CRON_SECRET` (Vercel calls `/api/cron/reminders` hourly, see `vercel.json`) |
| Floating WhatsApp button | The studio's WhatsApp number | Admin → Website content → Studio details |
| Google Maps | Nothing (keyless embed) | The address and `map_query` in Studio details |
| Google Reviews link | Your Google review URL | `google_reviews_url` in Studio details |
| Instagram | Your profile URL | Studio details. The homepage grid links to your profile. A live feed needs a Meta Instagram API token; this is not included. |

Notifications are always logged in the `notifications` table. If a key is missing, the message is marked `skipped`, not failed.

WhatsApp only allows free-form messages within 24 hours of the customer's last message. For reminders outside that window, create approved message templates in Meta Business Manager and switch `sendWhatsApp` in `src/lib/notify.ts` to the template API.

## 5. Deploy (Vercel recommended)

1. Push this folder to GitHub.
2. Import the repository at https://vercel.com/new.
3. Add every variable from `.env.local` under **Settings → Environment Variables**. Set `NEXT_PUBLIC_SITE_URL` to your real domain.
4. Deploy. Then update the Supabase Auth URLs and the Stripe webhook endpoint to the production domain.
5. Cron: `vercel.json` runs reminders every hour, which requires a paid Vercel plan. On the free plan, change the schedule to once a day, or call `/api/cron/reminders` from any external cron service with the header `Authorization: Bearer <CRON_SECRET>`.

Any Node host also works: `npm run build && npm run start`.

---

## How booking works

- **Packages → credits.** Buying a package creates a `membership` with a number of sessions (or unlimited) and an expiry date.
- **Booking** is a single database transaction (`book_session`). It locks the class, checks capacity, prevents double booking and uses the credit that expires soonest. Two people can never take the last spot at the same time.
- **Cancelling** (`cancel_booking`) more than *N* hours before class returns the credit. Later cancellations are recorded as `late_cancel` and use the session. *N* is set in Admin → Website content → Booking policies.
- **Rescheduling** cancels and rebooks in one step, and is only allowed inside the free-cancellation window.
- **Admin cancels a class:** every booked client gets their credit back and is notified. If an admin changes a class's time or instructor, booked clients are notified too.
- **Attendance:** Admin → Bookings & attendance → mark each booking *Attended* or *No-show*.

## Security

- Row-level security is on for every table. Customers can only read their own bookings, payments and memberships. Only admins can write to the catalogue.
- Bookings, cancellations and package grants run through `security definer` database functions with their own checks.
- Only an admin can change a user's role (a database trigger blocks it otherwise).
- The service-role key is used only on the server: the Stripe webhook, notifications and cron.
- Card data is handled entirely by Stripe Checkout.
- Every form is validated on the server (zod). The contact form has a honeypot field against spam.

## Project structure

```
src/
  app/(site)/        public pages + customer account
  app/admin/         admin dashboard
  app/actions/       server actions (auth, booking, checkout, forms, admin)
  app/api/           Stripe webhook, cron reminders
  components/        UI components (header, cards, schedule board, gallery…)
  lib/               data access, auth, time zone helpers, notifications, Stripe
  lib/sample-data.json  sample content used for demo mode and seeding
supabase/migrations/ database schema
scripts/seed.mjs     seeds the database
```

## Editing content

Almost everything is editable in **/admin** without code: classes, instructors, packages and prices, the schedule, gallery images (paste a URL or upload a file), testimonials, FAQ, homepage text, the promotion banner, the About page, studio contact details, opening hours and the cancellation policy.

Brand colours and fonts are in `tailwind.config.ts` and `src/app/layout.tsx`.
