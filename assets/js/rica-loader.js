(() => {
  const root = document.documentElement;
  if (root.dataset.ricaRouting === "mobile" || document.readyState !== "loading") return;
  const referrer = document.referrer ? new URL(document.referrer) : null;
  // A redirect from the desktop entry still counts as the initial visit.
  if (referrer?.origin === location.origin && !(location.pathname === "/mobile/" && referrer.pathname === "/")) return;
  try {
    if (sessionStorage.getItem("rica-loader-seen")) return;
    sessionStorage.setItem("rica-loader-seen", "1");
  } catch {
    // Referrer-based suppression still works without session storage.
  }

  const dismiss = () => root.classList.remove("rica-loading");
  root.classList.add("rica-loading");
  document.addEventListener("DOMContentLoaded", dismiss, { once: true });
  window.addEventListener("pagehide", dismiss, { once: true });
  setTimeout(dismiss, 1800);
})();
