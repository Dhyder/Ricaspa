(() => {
  const id = "conferbot-js";
  if (document.getElementById(id)) return;

  const script = document.createElement("script");
  script.id = id;
  script.async = true;
  script.src = "https://cdn.conferbot.com/dist/v1/widget.min.js";
  script.charset = "UTF-8";
  script.addEventListener("load", () => {
    if (typeof window.ConferbotWidget !== "function") return;
    const widget = window.ConferbotWidget("6affd0a8bbad567d63bf89fa", "live_chat");
    if (widget && document.querySelector(".bottom-navbar")) keepLauncherAboveDock(widget);
  }, { once: true });
  document.head.append(script);

  function keepLauncherAboveDock(widget) {
    let attempts = 0;
    const timer = setInterval(() => {
      if (++attempts >= 60) clearInterval(timer);
      const root = widget.shadowRoot;
      if (!root) return;
      clearInterval(timer);
      const styles = new CSSStyleSheet();
      styles.replaceSync(`
        #open-chatbot, #chat-cta {
          bottom: calc(4.2rem + env(safe-area-inset-bottom)) !important;
        }
        #open-chatbot {
          width: 43px !important;
          height: 43px !important;
          min-width: 43px !important;
          min-height: 43px !important;
        }
        @media (max-width: 480px) {
          .live_chat__chat__screen, .live_chat__chat__screen.left {
            inset: auto .6rem calc(7.25rem + env(safe-area-inset-bottom)) auto !important;
            width: min(23rem, calc(100vw - 1.2rem)) !important;
            max-width: none !important;
            height: min(26rem, calc(100dvh - 8.5rem)) !important;
            max-height: none !important;
          }
        }
        @media (max-width: 360px) {
          #chat-cta { display: none !important; }
        }
      `);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, styles];
    }, 250);
  }
})();
