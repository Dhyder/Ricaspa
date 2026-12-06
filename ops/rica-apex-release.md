# Rica Apex production release

December 6, 2026, Nairobi time

## Deployment

| Item | Verified value |
| --- | --- |
| Repository | `Dhyder/Ricaspa` |
| Starting mobile branch | `rica-mobile` at `e77fa638d218c852212262c5d88ab68a334c270a`, two commits ahead and zero behind the original production tip |
| Local checkpoint | `checkpoint/rica-apex-e77fa63` |
| Candidate branch | `rica-apex-release` |
| Preview deployment | `b9149486-e672-4123-add2-a883b944ac34` · [Verified mobile preview](https://b9149486.ricaspa.pages.dev/mobile/) |
| Production project and branch | Cloudflare Pages `ricaspa`, Git-integrated `mignon` |
| Production commit | `9e70537606baf9d4da3f7be675d184b48afbdf85` |
| Production deployment | `6ec5b877-1361-4773-a6f6-c8afdf8d8778` · [Mobile storefront](https://ricaspa.pages.dev/mobile/) · [Immutable deployment](https://6ec5b877.ricaspa.pages.dev/) |
| Rollback deployment | `a4996e40-b0ff-4fcb-8524-6ae94f885f02` · `9224d13626551498100b1b13ac058f7efc3dc3f8` |

The Chronos P0 patch applied cleanly. The release also integrates its Google Ads draft and closes gaps in voucher payment validation. The production push fast-forwarded `mignon` after the candidate checks passed. The existing `rica-mobile` branch and untracked local file were preserved, and Chronos remained untouched.

Wrangler 4.171.0 compiled the Pages Functions from the actual checkout. The earlier parent-directory error did not recur, and no filesystem permissions changed. Pages serves the repository root, with compatibility date `2026-08-01`. Wrangler authenticated through the existing OAuth session and confirmed the shared `DB` D1 and `VOUCHERS` KV bindings. Preview showed only the staff secret name, while production showed its separate application and provider secret names. Checks on preview used a non-order status probe and verified request rejection before storage writes.

## What customers can use

- Browse the existing mobile storefront, service directory and treatment details, with prices from the approved menu. A booking enquiry pre-fills the selected treatment, displayed price, published duration when available, preferred date and Nairobi time, guest count, and a unique reference at the spa's WhatsApp number. Unknown durations are marked for staff confirmation. Staff confirms the appointment.
- Request a cash-value or treatment voucher on WhatsApp. The draft carries the selected value or treatment and whether it is a gift. The website leaves buyer and recipient details out of the link. Staff confirms payment and delivery.
- Find directions, read the journal and download the menu. The desktop homepage remains available at desktop width. The dashboard now handles nested routes after the existing sign-in check and no longer uses the looping redirect.

## Verification

| Check | Result |
| --- | --- |
| Hosted commercial smoke | Preview and production passed for mobile routing, catalogue, a treatment detail, preselected booking, confirmed WhatsApp draft contents, voucher service selection, directions, journal and PDF. |
| Additional production checks | Desktop kept its homepage. Both Swedish and Deep Tissue detail pages linked to mobile booking in three Chromium phone profiles. Back navigation and service-worker activation passed. Intercepted WhatsApp links for a KES 6,500 cash voucher and KES 8,000 Four Hands voucher included gifting intent and omitted form contact details. |
| Mobile | Chromium emulated iPhone 11, Pixel 7 and iPhone SE at 414, 393 and 320 CSS pixels. Tested pages had no horizontal overflow or uncaught page-script errors. Physical devices, Safari/WebKit, OS keyboard, safe-area cutouts, modal behavior, installation and offline/cache-upgrade behavior remain to be checked. |
| Production controls | Dashboard root and nested route redirected guests to sign-in. Login, manifest, service worker and menu returned 200. The D1/KV non-order probe returned unknown. Direct synthetic voucher issuance returned 404, online initiation returned 503, and the ops path returned 404. Authenticated staff and redemption checks remain pending. |
| Payment logic | Local mocks covered unauthorized webhook, mismatched currency or amount and duplicate claim. Paid checkout, live redemption, payment delivery and provider event delivery were not exercised. No customer messages, live payments or live customer records were used. |
| Performance | The production mobile hero appeared in 2.1–2.9 seconds in the three emulated runs with third-party requests blocked. The 37 HTTPS inventory requests had observed TTFB of 41–304 ms, median 90 ms. These are release observations from one network, without field Core Web Vitals or an audit score. |
| Domain and indexing | The Pages production host passed normal TLS validation. Preview sends `X-Robots-Tag: noindex`. Both `ricaspa.beauty` and `www.ricaspa.beauty` failed local TLS validation with an expired certificate before and after this release. DNS was left as configured. |

## Security and tracking

- New online voucher orders stay disabled until payment verification is complete. The webhook requires the configured provider challenge, `COMPLETE` status, KES and the exact expected amount before an atomic D1 finalization claim. Voucher order validation checks payment amount and required contact data. Existing redemption routes and records were preserved. Synthetic issuance now requires loopback, explicit test flags and its secret. Synthetic vouchers cannot generate paid purchase signals through the release code.
- Existing booking anti-spam and payment rate controls were retained. Real Turnstile challenges and provider callbacks were outside the non-mutating smoke test. Preview and production share storage, so use separate test bindings before payment, booking or authenticated staff exercises that can write.
- The booking request no longer fires the prior USD 1 Google Ads conversion. The client emits `booking_request_submitted` without assigning financial value. TikTok `Schedule` denotes a submitted request. The server's TikTok `Purchase` requires verified voucher finalization, and the duplicate browser TikTok purchase path was removed. Browser Google Ads and Meta voucher purchase events depend on D1 reporting a verified paid provider order.
- Existing Google Ads, Meta and TikTok client tags were found. No explicit GA4 measurement ID, GTM container or unified consent gate was identified in the inspected launch pages. Existing repeated Meta and TikTok initialization deserves a consent and account-side deduplication audit. The initial mobile redirect keeps query parameters. Persistent click IDs, offline conversion upload and cross-flow attribution were deferred. The supplied September 8–9 reporting break was not independently verified from Ads account data.
- The [conversion map](google-ads/conversion-mapping.csv) keeps discovery and selection as engagement, WhatsApp opens as a secondary candidate, and staff-qualified enquiries and confirmed appointments as primary candidates. Match online and staff outcomes by the booking or order reference before optimizing and deduplicate payment and voucher purchase as one revenue event.

## Advertising package

The [Google Ads draft](google-ads/README.md) contains four paused Search drafts, separate competitor keywords, RSAs, sitelinks, callouts, candidate negatives and the dry-run budget guard. The [landing-page report](google-ads/verified-landing-pages.md) and [JSON inventory](google-ads/verified-landing-pages.json) cover 37 HTTPS destinations, including one combined Sports & Thai service. Every draft ad and sitelink uses the verified production Pages hostname. Restore trusted TLS before switching the package to the branded host.

The USD 45/day proposal replaces the USD 14/day legacy Search allocation. Running both would pace at USD 1,793.60 over 30.4 days, above the USD 1,500 monthly ceiling. Reconcile existing December spend and the remaining allowance before any activation. The guard runs dry with an empty pause allowlist and a private account-ID placeholder. Its simulated checks exercised monthly and campaign spend, a threshold breach and spending acceleration. It uses account currency and time zone, tracks warning levels from USD 750 through USD 1,500, and proposes a pause at USD 1,450. Reporting delay and time between runs can allow overspend. The script was not installed or scheduled, and live Google Ads was not changed.

## Remaining work

- Restore trusted TLS for the branded hostnames before routing customers or ads to them.
- Before re-enabling online voucher checkout, validate signed or authenticated provider callbacks, legacy pending order reconciliation, redemption and delivery with isolated test bindings.
- Verify real-device Safari and Android behavior, installation, safe areas, offline changes and authenticated staff deep links. Native booking completion, consent and attribution, account-side conversion validation and advanced analytics can follow the initial release.

## Rollback

1. Open **Workers & Pages → ricaspa → Deployments** in Cloudflare.
2. Find the previous production deployment `a4996e40-b0ff-4fcb-8524-6ae94f885f02` for commit `9224d13`. Open its action menu, choose **Rollback to this deployment**, and confirm.
3. Check that Cloudflare marks the previous deployment as production. Recheck `https://ricaspa.pages.dev/`, booking and voucher routes. The branded certificate issue predates this release and needs separate remediation.
4. The rollback switches the served deployment. Git remains at `9e70537`, so reconcile `mignon` before the next production push if the rollback must persist. [Cloudflare Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)
