# AI HANDOFF — RICA SPA

> Durable baton-pass memory for any AI coding agent continuing this repository.
> Last updated: 2026-12-04 for `richa-spa-admin-v2`.
> `mignon` is the current production/source-of-truth branch. `richa-spa-admin-v2` is a working branch created directly from the latest `mignon`.
> Treat the repository and Git history as the source of truth; do not assume previous chat history is available.

## Current architecture

Rica Spa is a static HTML/CSS/JavaScript marketing site for a Nairobi spa, deployed on Cloudflare Pages with Functions under `functions/api/`. KV binding `VOUCHERS` is the operational voucher store and D1 binding `DB` is the durable ledger/dashboard store.

Important files:
- `functions/api/*` — serverless endpoints.
- `functions/_lib/voucherCore.js` — voucher validation, generation, KV persistence and email delivery.
- `functions/_lib/ledger.js` — D1 orders/email ledger and dashboard reporting.
- `functions/_lib/dashboardAuth.js` — D1-backed dashboard sessions, password hashing, role checks and audit logging.
- `dashboard/` — Shadcn-based staff dashboard assets/source layer.
- `migrations/0004_dashboard_users.sql` — dashboard users/sessions/audit schema.
- `migrations/0005_dashboard_schema_repair.sql` — repairs production DBs where 0004 only created `dashboard_users`.

## Admin V2 decisions

- `mignon` remains production/source of truth. Do not merge the old `admin-shadcn-integration` branch wholesale.
- Dashboard access is session-based and must not rely on a client-only guard.
- Dashboard sessions use an HttpOnly `rica_dash_session` cookie backed by D1.
- Roles are `superuser` and `employee`; employee signup starts as `pending`.
- Superuser creation requires the separate Cloudflare secret `SUPERUSER_SETUP_KEY`.
- Legacy `STAFF_SECRET` should remain available only where explicitly needed for legacy staff tools.
- Voucher deletion and offline redemption are superuser-only and must be audited.

## Implemented on `richa-spa-admin-v2`

- `POST /api/dashboard-delete-voucher`: superuser-only, requires `confirm=true`, deletes the voucher from KV, deletes the D1 order, and records an audit event.
- `POST /api/redeem-voucher`: superuser-only offline redemption, verifies optional QR signature, updates KV status, synchronizes D1 `voucher_state='redeemed'`, and records an audit event.
- Dashboard migrations 0004/0005 are present in this branch. They still need live Cloudflare D1 verification/application.

## Still to build

1. Wire delete/redeem actions into the Shadcn Vouchers page with role-aware controls and confirmation dialogs.
2. Finish Sign In 2 / Sign Up 2 Rica Spa styling and authenticated-user display.
3. Add superuser employee management: approve, disable, role changes, audit history.
4. Verify TikTok `Schedule` after a successful booking and `Purchase` only after confirmed payment. The base pixel being present is not sufficient.
5. Verify the customer PWA in a Cloudflare Pages preview on Android Chrome and iPhone Safari, then check the offline notice and online booking/voucher routes.
6. Replace important `#book-a-session` SEO links with a crawlable booking URL whose destination is the booking form.
7. Update this handoff and `TRACKER.md` after every meaningful implementation batch.

## Customer mobile app

- The public website has no install button, manifest link, or service worker registration. The Mobile Spa uses the supplied Appkart salon home markup and component CSS, with Rica Spa images and flows. Treatment detail pages use the matching Appkart salon shop layout and retain guest booking. The mobile home, treatment details, guest booking, and quiz share the Rica charcoal-and-gold brand layer in `assets/css/rica-salon-theme.css`. Phone visitors enter the Appkart home by default, and the mobile booking form at `/mobile/book` shares the existing booking API and selected treatment. Mobile booking uses two steps, retains the guest details and visit fields through Back/Continue, and provides tap-to-call and WhatsApp links to the front desk. Verified home, detail, and booking layouts in Edge at 320, 390, and 430 CSS pixels. The install interface is mounted only on the Mobile Spa entry at `/mobile/`. Its manifest keeps same-origin booking and service routes in the installed app. Notifications and reminders still need implementation.
- The service worker caches only the offline notice and uses it when public home or voucher navigation fails to reach the network. Booking, voucher checkout and staff routes use their existing network requests.
- Next action: verify install, standalone launch, shortcuts, offline notice, and online navigation on the Cloudflare Pages preview.

- Plan an Experience captures an occasion and opens the existing guest booking form. Occasion quotes and payment checkout remain pending. The Front Desk asks three questions, recommends a treatment or couples package, and links to guest booking or WhatsApp. Chatway was removed. The public homepage, Services, vouchers, and Mobile Spa load the owner-provided Conferbot widget. The standalone recommendation quiz uses the Appkart salon theme and remains available through Front Desk. The quiz explains the recommendation using the guest's answers. The mobile Gift Vouchers screen uses the shared app header and dock while retaining the existing checkout. The mobile launcher offset was verified with a simulated Conferbot launcher at 326 by 563 pixels. Conferbot dashboard settings control the live widget theme. The branded Journal includes a featured Moroccan Bath article and the existing couples visit article. The shared mobile navigation links the paged treatment catalogue, booking, Front Desk, and vouchers.

- Mobile Find us stays in the salon layout. Customer-facing opening hours use 08:00-00:00. Mobile voucher checkout stages the gift, buyer contact details, and delivery, with a separate recipient step when needed. The booking and voucher action buttons were verified above the dock at 326 by 563 pixels using intercepted requests.

- Each of the 31 treatment pages has a benefits section. Booking date and start-time options are shared with server validation, use Nairobi time, and require one hour of notice for same-day requests. Times are requests for staff to confirm. Failed or invalid booking forms expose a WhatsApp handoff with the selected treatment and time. The mobile catalogue and mobile treatment details share the circular category links. The guest quiz is named Rica Concierge. Mobile service stories loop through three dots; optional spa sound only plays when tapped. The bespoke experience page carries the occasion, guest count, preferred date, and optional idea into the guest reservation form. The mobile service carousel includes Clean Chic and Couples. Booking and voucher contact steps show an expandable selection summary using the approved treatment catalogue.

## Customer price list

The owner-supplied menu images are the sole source for Rica Spa service and package prices. Preserve price ranges and starting prices as shown.

- The owner-supplied menu PDF is at `assets/ricaspa-menu.pdf`. The homepage and Services page show the approved prices, and the booking form includes the new treatments and packages.
- Fixed-price voucher choices and server validation share `assets/js/voucher-services.js`. Treatments advertised with a range or starting price can use an amount voucher. Existing Aromatherapy service voucher requests retain the original base value.
- Verified locally through Wrangler and by exercising server price resolution. Preview device and payment checks remain open.

- The homepage and Services page have Packages and Couples Packages filters. Our Specials features four packages with inclusions and colored labels. Verified the package counts and prices on both local Wrangler routes.

## Critical production verification

- IntaSend webhook deliveries have previously failed and the subscription was deactivated. Compare `INTASEND_WEBHOOK_CHALLENGE`, reactivate the IntaSend webhook, redeploy, and perform a real test purchase before calling payment finalization fixed.
- Verify Production env vars and bindings, especially `DB`, `VOUCHERS`, `STAFF_SECRET`, `SUPERUSER_SETUP_KEY`, IntaSend credentials/challenge, Resend, Turnstile and voucher signing secret.
- Do not claim Preview/Production third-party events or payments were tested unless they were actually observed in the provider dashboard.

## Working rule

Make new work against `richa-spa-admin-v2`, based on current `mignon`. Keep `mignon` untouched until the batch is verified and ready to merge.
