(() => {
  const allowed = /^(utm_[a-z0-9_]+|gclid|gbraid|wbraid|gad_source|gad_campaignid|campaign_?id|adgroup_?id|creative|device|matchtype|network)$/i;
  const parameters = [...new URLSearchParams(location.search)].filter(([name]) => allowed.test(name));
  if (!parameters.length) return;

  // Pass campaign context to commercial links on this origin without storing
  // marketing identifiers or adding them to WhatsApp, analytics or form fields.
  function preserve(link) {
    if (!link?.matches("a[href]")) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !/^\/(?:mobile(?:\/|$)|treatments\/|vouchers(?:\.html)?$|experience(?:\/|$)|$)/.test(url.pathname)) return;
    for (const [name, value] of parameters) {
      if (!url.searchParams.has(name)) url.searchParams.set(name, value);
    }
    if (url.href !== link.href) link.href = url.href;
  }
  document.querySelectorAll("a[href]").forEach(preserve);
  document.addEventListener("rica-season-changed", ({ target }) => target.querySelectorAll("a[href]").forEach(preserve));
  for (const event of ["click", "auxclick", "contextmenu"]) {
    document.addEventListener(event, target => preserve(target.target.closest?.("a")), { capture: true });
  }
})();
