(() => {
  const controls = document.querySelector("[data-app-install]");
  const button = controls.querySelector("button");
  const help = controls.querySelector("p");
  const standalone = window.matchMedia("(display-mode: standalone)");
  const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let installPrompt;

  function refresh() {
    controls.hidden = standalone.matches || navigator.standalone === true
      || (!installPrompt && !isAppleMobile);
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    refresh();
  });

  button.addEventListener("click", async () => {
    if (!installPrompt) {
      help.textContent = "In Safari, tap Share, then Add to Home Screen. If you see Open as Web App, turn it on and tap Add.";
      help.hidden = false;
      button.setAttribute("aria-expanded", "true");
      return;
    }

    const prompt = installPrompt;
    installPrompt = undefined;
    button.disabled = true;
    try {
      await prompt.prompt();
    } catch (error) {
      console.warn("Rica Spa install prompt could not open", error);
    } finally {
      button.disabled = false;
      refresh();
    }
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = undefined;
    controls.hidden = true;
  });
  standalone.addEventListener("change", refresh);
  refresh();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/mobile/sw.js").catch((error) => {
      console.warn("Rica Spa offline page could not be registered", error);
    });
  }
})();
