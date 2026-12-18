(() => {
  const url = new URL(window.location.href);
  const preference = url.searchParams.get("view");
  if (preference === "desktop" || !["/", "/index", "/index.html"].includes(url.pathname)) return;
  const narrow = matchMedia("(max-width: 767px)").matches;
  if (!narrow) return;

  const booking = ["#reservation-form", "#book-a-session", "#book-a-table"].includes(url.hash);
  if (booking || url.searchParams.has("service") || url.searchParams.has("occasion")) {
    url.pathname = "/mobile/book";
    url.hash = "";
  } else if (["#services", "#menu", "#packages"].includes(url.hash)
  ) {
    url.pathname = "/mobile/";
    url.searchParams.set("browse", "1");
    if (url.hash === "#packages") url.searchParams.set("category", "spa");
    url.hash = "";
  } else if (["#location", "#contact"].includes(url.hash)) {
    url.pathname = "/mobile/find-us";
    url.hash = "";
  } else if (!url.hash || url.hash === "#hero") {
    url.pathname = "/mobile/";
  } else {
    return;
  }
  document.documentElement.dataset.ricaRouting = "mobile";
  window.location.replace(url.toString());
})();
