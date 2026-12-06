(() => {
  const url = new URL(window.location.href);
  const preference = url.searchParams.get("view");
  let desktop = preference === "desktop";
  try {
    if (preference === "desktop") localStorage.setItem("rica-view", "desktop");
    if (preference === "auto") localStorage.removeItem("rica-view");
    desktop ||= localStorage.getItem("rica-view") === "desktop";
  } catch {
    // The explicit URL still works when storage is unavailable.
  }
  if (desktop || !["/", "/index", "/index.html"].includes(url.pathname)) return;
  const narrow = matchMedia("(max-width: 767px)").matches;
  const smallTouchTablet = matchMedia("(max-width: 820px) and (pointer: coarse)").matches
    && navigator.maxTouchPoints > 0;
  if (!narrow && !smallTouchTablet) return;

  const booking = ["#reservation-form", "#book-a-session", "#book-a-table"].includes(url.hash);
  if (booking || url.searchParams.has("service") || url.searchParams.has("occasion")) {
    url.pathname = "/mobile/book";
    url.hash = "";
  } else if (["#services", "#menu", "#packages"].includes(url.hash)
  ) {
    url.pathname = "/mobile/";
    url.searchParams.set("browse", "1");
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
