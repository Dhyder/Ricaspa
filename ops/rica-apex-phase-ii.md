# Rica Apex Phase II release

December 6, 2026, Nairobi time

## Deployment and rollback

| Item | Result |
| --- | --- |
| Cloudflare Pages | `ricaspa`, Git-integrated production branch `mignon` |
| Production commit | `cc8cfd984a148b8a000ec6532215a2a92fb9cc4e` |
| Production deployment | `3e725014-ccc9-463b-981b-5ea298b66fa8` |
| Preview | [Verified immutable preview](https://2a11de38.ricaspa.pages.dev/mobile/) on `rica-apex-festive` |
| Production | [Desktop root](https://ricaspa.pages.dev/) · [Mobile storefront](https://ricaspa.pages.dev/mobile/) |
| Immediate prior Phase II release | `ac3fec4a-7ad4-4a00-ad67-c13c49f5c0f4`, commit `9f15d5cfbbf86c37f8b17b586b59b77dcd0a8e99` |
| Pre-Phase II production | `6ec5b877-1361-4773-a6f6-c8afdf8d8778`, commit `9e70537606baf9d4da3f7be675d184b48afbdf85` |
| Local checkpoint | `checkpoint/rica-apex-phase-ii` |

To roll back, open **Workers & Pages → ricaspa → Deployments**, choose `ac3fec4a-7ad4-4a00-ad67-c13c49f5c0f4` to roll back just the offline cache fix or `6ec5b877-1361-4773-a6f6-c8afdf8d8778` to roll back Phase II, and choose **Rollback to this deployment** from its action menu. Confirm and recheck the production root on desktop and mobile, the booking page and voucher assistance. The rollback switches served files. Reconcile `mignon` before the next production push if the rollback must persist. [Cloudflare Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)

## Storefront

- The root routes narrow screens and small touch tablets to `/mobile/` in the browser. Desktop retains the existing site. The desktop preference persists where local storage is available. The **Use automatic view** link clears it. Known anchors route to the appropriate mobile page, and the hero anchor survives. Commercial URLs preserve the original page, and same-origin commercial links carry allowlisted advertising parameters. Routing does not issue shared, cached device redirects. The desktop and mobile home canonical points at the production root.
- The graphical loader uses the original [Rica Spa logo](../assets/img/logo.png) on a black background with a gold ring. The logo retains its aspect ratio. DOM readiness dismisses the loader, a 1.8-second timer releases it if readiness is delayed, and back or internal navigation suppresses replays. Reduced-motion preferences disable the animation.
- **Spa Tunes** uses the original synthesized tones and a single Web Audio context per homepage. It attempts audible autoplay at 18%, then retries once on an eligible interaction if the browser blocks it. Playback uses a short fade, loop scheduling, pause, mute and volume controls. Preferences persist per browser. Audiovisual transitions across separate page loads remain subject to the browser, and backgrounding suspends playback. [Chromium autoplay policy](https://developer.chrome.com/blog/autoplay/)
- [Seasonal configuration](../config/seasonal-campaigns.json) selects active entries in Nairobi time. **The Gift of Tranquility** is live at launch. Jamhuri takes priority December 11–12, the Christmas and Boxing Day theme runs through December 26, and New Year copy runs December 27–January 3. The evergreen content returns on expiry. An enabled entry can be pinned with its ID in `override`, and the global enabled flag restores evergreen content. The banners use the original spa photography, black and gold, existing treatments and verified prices. There are no new discounts, hours or availability claims.

## Verification and performance

| Check | Observed result |
| --- | --- |
| Device routing | Installed Chrome and Edge passed desktop entry. Chromium profiles passed a 650 CSS px desktop window, iPhone 11, iPhone 13, Pixel 7 and iPad Mini portrait. A 1024 CSS px landscape tablet kept the desktop site. Direct mobile access, desktop preference, resetting automatic view, known deep links and query/hero fragment preservation passed. These were browser emulations without physical-device or Safari/WebKit testing. |
| Graphical loader | The PNG loaded at its original aspect ratio. The overlay was black and dismissed before interaction. On reload it stayed hidden. Reduced motion disabled transitions. With a deferred script held open, the failsafe released pointer events before DOM readiness. |
| Tunes and seasonal windows | Playback advanced before interaction in Chrome with autoplay allowed. A simulated rejection retried on the next eligible click, with one AudioContext. Pause survived reload, mute and volume persisted, and reduced motion worked. Nairobi overlap, January rollover, automatic expiry and a manual theme override passed. |
| Commercial and security routes | Discovery, displayed booking details, WhatsApp message fields, both voucher types, contact, journal and PDF passed. Guest dashboard routes redirected to sign-in, and the login route loaded. Synthetic voucher issuance returned 404, payment initiation returned 503, and `/ops` returned 404. A non-order D1/KV probe returned unknown. Authenticated staff and real payment flows were outside this test. |
| Performance | One production Chrome desktop run measured LCP 1.79 s and CLS 0.007. One emulated iPhone 11 run measured LCP 1.19 s and CLS 0.017. Other runs varied substantially, including an 8.36 s preview desktop LCP under concurrent testing. The final inventory's 37 HTTPS requests showed a median TTFB of 108 ms and a 42?3,417 ms range. Third-party resources were blocked in browser tests. Field LCP, CLS and INP remain unverified. |

- Wrangler 4.171.0 compiled the Functions from the real checkout. The standalone mobile manifest and service worker remain on the production origin. The final v3 cache uses the canonical `/offline` response. The first Phase II release cached `/offline.html`, whose 308 redirect caused an offline navigation error. The correction passed preview and production offline navigation. The service worker remains network-first and only clears old Rica mobile offline caches.
- Booking and voucher enquiries remain WhatsApp-assisted. Dashboard authorization, the D1 and KV bindings, and production test restrictions retain their existing configuration. Preview and production still share storage IDs, so tests used only read probes, intercepted contact links and expected rejections. No genuine customer communications, payments or vouchers were created.

## Festive search package

- The [updated draft package](google-ads/README.md) retains the four paused evergreen campaigns and adds six paused seasonal ad groups, 110 exact and phrase keyword rows, six campaign-specific RSAs, six sitelinks, callouts, structured snippets and location/call asset drafts. The [calendar](google-ads/seasonal-calendar.json) covers 25 entries through New Year 2028. Local Eid and Diwali dates remain on hold pending authoritative announcement. There are no promotion assets without an approved offer. Editor import and account-side targeting validation are pending.
- [Original budget](google-ads/campaign-budget.json) at $25 / $10 / $8 / $2 per day and [festive proposal](google-ads/festive-budget.json) at $23 / $8 / $12 / $2 each total $45/day. At 30.4 days that projects $1,368. Keeping the reported $14/day legacy Search alongside the proposal projects $1,793.60. Confirm actual active budgets and month-to-date spend before activation. The budget guard remains dry-run and cannot guarantee an instantaneous spending cap. No live Ads changes were made. [Google Ads spending limits](https://support.google.com/google-ads/answer/10486637)
- The [verified landing-page inventory](google-ads/verified-landing-pages.md) and [JSON equivalent](google-ads/verified-landing-pages.json) enumerate the live Pages URLs. Both branded hostnames remain outside the ad draft.
- The [conversion map](google-ads/conversion-mapping.csv) classifies enquiries separately from staff-confirmed bookings and verified payments. The prior $1 booking request conversion remains removed. Surveyed pages have existing Google Ads, Meta and TikTok tags and no explicit GA4 measurement ID, GTM container or unified consent implementation. The release preserves existing trigger behavior. The new link forwarding keeps eligible attribution on the same origin without adding private customer fields to analytics or click IDs to WhatsApp. D1 attribution joins, account-side import/deduplication, consent configuration and the historical reporting-gap investigation remain pending.

## Branded domain and next checks

- Both branded HTTPS entry points presented the same Let's Encrypt certificate expiring September 24, 2026 at 07:11 UTC. The apex resolved to `207.207.210.107` and `207.207.210.229` on authoritative Porkbun DNS. `www` used the `pixie.porkbun.com` parking CNAME to the same IPs. HTTP redirected to the branded apex before hitting the expired certificate. Wrangler lists only `ricaspa.pages.dev` for the Pages project. The branded traffic currently terminates at parking infrastructure rather than Pages.
- With separate approval, attach the branded domains to Cloudflare Pages. For the intended apex architecture, onboard the apex to Cloudflare DNS with its existing mail and other records preserved, replace the parking endpoints, and wait for both Pages custom domains and edge certificates to reach Active. Alternatively, keep external DNS for `www` and use the Pages-provided CNAME after attaching it, with HTTPS-capable apex redirection arranged separately. Verify certificate SANs, normal redirects, booking and voucher routes, then switch canonicals and all ads together. No DNS, nameserver or TLS changes were made. [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- Remaining commercial checks include physical Safari and Android, device installation and audio interruption, authenticated staff links, real provider payments and confirmed conversion attribution. Online payment stays disabled pending the isolated provider test.
