(() => {
  if (!window.matchMedia("(max-width: 767px)").matches) return;
  const url = new URL(window.location.href);
  if (url.searchParams.get("view") === "desktop") return;

  const booking = ["#reservation-form", "#book-a-session", "#book-a-table"].includes(url.hash);
  if (booking || url.searchParams.has("service") || url.searchParams.has("occasion")) {
    url.pathname = "/mobile/book";
    url.hash = "";
  } else if (["#services", "#menu", "#packages"].includes(url.hash)
      || (!url.hash && /service/.test(url.pathname))) {
    url.pathname = "/mobile/";
    url.searchParams.set("browse", "1");
    url.hash = "";
  } else if (["#location", "#contact"].includes(url.hash)) {
    url.pathname = "/mobile/find-us";
    url.hash = "";
  } else if (!url.hash || url.hash === "#hero") {
    url.pathname = "/mobile/";
    url.hash = "";
  } else {
    return;
  }
  window.location.replace(url.toString());
})();
