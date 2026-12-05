(() => {
  const dock = document.querySelector("[data-rica-dock]");
  const locationPath = location.pathname;
  const catalogue = new URLSearchParams(location.search).has("browse");
  const active = locationPath.startsWith("/mobile/book") ? "Book"
    : locationPath.startsWith("/front-desk") ? "Concierge"
    : locationPath.startsWith("/vouchers") ? "Vouchers"
    : locationPath.startsWith("/treatments/") || catalogue ? "Treatments"
    : locationPath === "/mobile/" ? "Home" : "";

  const items = [
    ["Home", "/mobile/", "house"],
    ["Treatments", "/mobile/?browse=1", "search"],
    ["Book", "/mobile/book", "calendar2-check"],
    ["Concierge", "/front-desk/", "dice-5"],
    ["Vouchers", "/vouchers", "gift"]
  ];
  const list = document.createElement("ul");
  for (const [label, href, icon] of items) {
    const item = document.createElement("li");
    item.classList.toggle("active", label === active);
    const link = document.createElement("a");
    link.className = "icon";
    link.href = href;
    if (label === active) link.setAttribute("aria-current", "page");
    link.innerHTML = `<i class="bi bi-${icon}" aria-hidden="true"></i><span>${label}</span>`;
    item.append(link);
    list.append(item);
  }
  dock.replaceChildren(list);
})();
