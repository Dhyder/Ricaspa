(() => {
  const banner = document.querySelector("[data-seasonal]");
  if (!banner) return;

  const home = banner.dataset.seasonal === "home";
  const desktop = home && !location.pathname.startsWith("/mobile/");
  const shopLink = banner.querySelector("[data-season-primary]");
  const secondLink = banner.querySelector("[data-season-secondary]");

  const localUrl = (path) => {
    const url = new URL(path, location.origin);
    return url.origin === location.origin ? url : null;
  };
  const booking = desktop ? "/#reservation-form" : "/mobile/book";
  if (home) secondLink.href = booking;

  function render(config) {
    const today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date());
    const campaigns = config.enabled ? config.campaigns.filter(entry => entry.enabled) : [];
    const active = campaigns.find(entry => entry.id === config.override)
      || campaigns.filter(entry => entry.startDate <= today && today <= entry.endDate)
        .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))[0]
      || config.evergreen;
    banner.querySelector("h2").textContent = active.headline;
    banner.querySelector("p").textContent = home ? active.copy : active.voucherPromotion || active.copy;
    if (home) {
      const primaryUrl = localUrl(active.primaryCta.destination);
      if (primaryUrl) {
        const promotesBooking = primaryUrl.pathname === "/mobile/book";
        shopLink.href = promotesBooking ? booking : primaryUrl.href;
        shopLink.lastElementChild.textContent = active.primaryCta.label;
        secondLink.href = promotesBooking ? "/vouchers" : booking;
        secondLink.lastElementChild.textContent = promotesBooking ? "Explore gift vouchers" : "Book a Session";
        secondLink.firstElementChild.className = promotesBooking ? "bi bi-gift" : "bi bi-calendar2-check";
        shopLink.firstElementChild.className = promotesBooking ? "bi bi-calendar2-check" : "bi bi-gift";
      }
      const list = banner.querySelector("[data-season-treatments]");
      list.replaceChildren();
      for (const treatment of active.featuredTreatments || []) {
        const url = localUrl(treatment.destination);
        if (!url) continue;
        const link = document.createElement("a");
        link.href = url.href;
        link.textContent = treatment.label;
        list.append(link);
      }
      list.hidden = !list.childElementCount;
    }
    if (active.image && localUrl(active.image)) {
      const image = document.createElement("img");
      image.className = "rica-seasonal__art";
      image.src = active.image;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      banner.prepend(image);
    }
    const offer = banner.querySelector("[data-season-offer]");
    if (offer) {
      offer.hidden = !active.approvedPromotion;
      offer.textContent = active.approvedPromotion || "";
    }
    banner.dispatchEvent(new Event("rica-season-changed", { bubbles: true }));
    banner.dataset.seasonId = active.id || "evergreen";
  }

  fetch("/config/seasonal-campaigns.json")
    .then(response => response.ok ? response.json() : Promise.reject())
    .then(render)
    .catch(() => { /* The static evergreen banner remains usable. */ });
})();
