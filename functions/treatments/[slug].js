import { treatments } from "../../assets/js/treatment-catalog.js";

const escape = value => String(value).replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

export function onRequestGet({ params }) {
  const key = params.slug;
  if (!Object.hasOwn(treatments, key)) return new Response("Treatment not found", { status: 404 });

  const entry = treatments[key];
  const service = escape(entry.name);
  const summary = entry.description || entry.name + ".";
  const reserve = "/?" + new URLSearchParams({ service: entry.name }) + "#reservation-form";
  const mobileReserve = "/mobile/book?" + new URLSearchParams({ service: entry.name });
  return new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${service} | Rica Spa</title>
  <link rel="canonical" href="https://ricaspa.pages.dev/treatments/${escape(key)}">
  <meta name="description" content="${escape(summary)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Baskerville:wght@400;700&amp;family=Poppins:wght@400;500;600;700&amp;display=swap">
  <link rel="stylesheet" href="/assets/vendor/bootstrap/css/bootstrap.min.css">
  <link rel="stylesheet" href="/assets/vendor/bootstrap-icons/bootstrap-icons.css">
  <link rel="stylesheet" href="/assets/css/appkart-salon.css">
  <link rel="stylesheet" href="/assets/css/rica-salon-theme.css?v=15">
  <link rel="icon" href="/assets/img/favicon.png">
  <script src="/assets/js/rica-attribution.js" defer></script>
</head>
<body class="salon lato-font salon-treatment">
  <header class="salon-main-header shop rica-guest-header">
    <div class="custom-container rica-guest-bar">
      <a class="rica-guest-icon d-none d-md-inline-flex" href="/#services" aria-label="Back to treatments"><i class="bi bi-arrow-left" aria-hidden="true"></i></a>
      <a class="rica-guest-icon d-md-none" href="/mobile/?browse=1" aria-label="Back to treatments"><i class="bi bi-arrow-left" aria-hidden="true"></i></a>
      <div class="rica-guest-brand"><img src="/assets/img/logo.png" alt="" width="30" height="30"><span>Treatments</span></div>
      <a class="rica-guest-icon rica-help-glow" href="/front-desk/" aria-label="Open Rica Concierge"><i class="bi bi-question-lg" aria-hidden="true"></i></a>
    </div>
  </header>
  <main>
    <div class="p-0 salon-shop-banner-section">
      <img class="img-fluid" src="${escape(entry.image)}" alt="">
    </div>
    <section class="p-0 salon-shop-details-section" aria-labelledby="treatment-title">
      <div class="custom-container2">
        <div class="salon-shop-title">
          <h1 id="treatment-title">${service}</h1>
          <p>Rica Spa &middot; Westlands, Nairobi</p>
          <ul class="status-item">
            <li><strong>${escape(entry.price)}</strong></li>
            <li><i class="bi bi-clock" aria-hidden="true"></i> Daily, 08:00&ndash;00:00</li>
          </ul>
        </div>
        <ul class="sharing-option" aria-label="Contact Rica Spa">
          <li><a href="/front-desk/" aria-label="Rica Concierge"><i class="bi bi-chat-dots" aria-hidden="true"></i></a>Rica Concierge</li>
          <li><a href="https://wa.me/254703274416" aria-label="WhatsApp"><i class="bi bi-whatsapp" aria-hidden="true"></i></a>WhatsApp</li>
          <li><a href="/mobile/find-us" aria-label="Find Rica Spa"><i class="bi bi-geo-alt" aria-hidden="true"></i></a>Find us</li>
        </ul>
        <div class="salon-course-tab">
          <div class="salon-benefit">
            <h2>Why choose it?</h2>
            <p>${escape(entry.benefit)}</p>
          </div>
          <h2>What to expect</h2>
          <p>${escape(summary)}</p>
          <a class="btn salon-reserve d-none d-md-inline-block" href="${escape(reserve)}">Request a reservation</a>
          <a class="btn salon-reserve d-md-none" href="${escape(mobileReserve)}">Request a reservation</a>
          <p class="mt-3">Choose your preferred time and leave your contact details. The spa will confirm availability.</p>
        </div>
      </div>
    </section>
    <nav class="custom-container2 salon-treatment-stories d-md-none" aria-label="Explore treatment categories">
      <h2>Explore treatments</h2>
      <ul class="salon-story-list">
        <li><a href="/mobile/?browse=1&amp;category=massage"><img src="/assets/img/restaurant/swedish.png" width="44" height="44" alt=""><span>Massage</span></a></li>
        <li><a href="/mobile/?browse=1&amp;category=facial"><img src="/catalog-images/facial.png" width="44" height="44" alt=""><span>Facials</span></a></li>
        <li><a href="/mobile/?browse=1&amp;category=waxing"><img src="/catalog-images/waxing-treatment.png" width="44" height="44" alt=""><span>Waxing</span></a></li>
        <li><a href="/mobile/?browse=1&amp;category=spa"><img src="/assets/img/restaurant/moroccan3.png" width="44" height="44" alt=""><span>Spa rituals</span></a></li>
        <li><a href="/mobile/?browse=1&amp;category=nails"><img src="/catalog-images/manicure.png" width="44" height="44" alt=""><span>Nail care</span></a></li>
        <li><a href="/mobile/?browse=1&amp;category=clean"><img src="/catalog-images/massage-scrub-steam-bath-facial.png" width="44" height="44" alt=""><span>Clean Chic</span></a></li>
        <li><a href="/mobile/?browse=1&amp;category=couples"><img src="/catalog-images/moroccan-bath.png" width="44" height="44" alt=""><span>Couples</span></a></li>
      </ul>
    </nav>
  </main>
  <nav class="bottom-navbar rica-mobile-dock" aria-label="Mobile Spa navigation" data-rica-dock></nav>
  <script src="/assets/js/mobile-dock.js" defer></script>
</body>
</html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
