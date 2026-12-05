const field = document.getElementById("treatment-search");
const results = document.querySelector("[data-search-results]");
const status = results.querySelector("[data-search-status]");
const more = results.querySelector("[data-show-more]");
const items = [...results.querySelectorAll("li")];
const storyLinks = [...document.querySelectorAll("[data-story-category]")];
const reset = document.querySelector("[data-story-reset]");
const params = new URLSearchParams(location.search);
const browse = params.has("browse");
const categories = {
  massage: /massage|reflexology/,
  facial: /facial/,
  waxing: /waxing/,
  spa: /moroccan|hydrotherapy|body-scrub|steam-bath/,
  nails: /manicure|pedicure/,
  clean: /\/treatments\/swedish-massage-body-scrub.*steam-bath/,
  couples: /\/treatments\/couples-/
};
const batchSize = 8;
let limit = batchSize;
let category = Object.hasOwn(categories, params.get("category")) ? params.get("category") : "";

function updateResults() {
  const words = field.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const catalogue = browse || words.length > 0;
  document.body.classList.toggle("salon-browse", catalogue);
  results.hidden = !catalogue;
  reset.textContent = catalogue ? "All treatments" : "See All";
  for (const link of storyLinks) {
    if (catalogue && link.dataset.storyCategory === category) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  let count = 0;
  let visible = 0;
  for (const item of items) {
    const title = item.querySelector(".salon-result-name").textContent.toLocaleLowerCase();
    const withinCategory = !category || categories[category].test(item.querySelector("a").pathname);
    const match = withinCategory && words.every(word => title.includes(word));
    if (match) count++;
    item.hidden = !match || count > limit;
    if (!item.hidden) visible++;
  }
  more.hidden = count <= visible;
  status.textContent = count ? "Showing " + visible + " of " + count + (count === 1 ? " treatment" : " treatments") : "No treatments found";
}

for (const link of [...storyLinks, reset]) {
  link.addEventListener("click", event => {
    if (!document.body.classList.contains("salon-browse")) return;
    event.preventDefault();
    category = link.dataset.storyCategory || "";
    field.value = "";
    limit = batchSize;
    updateResults();
  });
}
field.addEventListener("input", () => {
  limit = batchSize;
  updateResults();
});
more.addEventListener("click", () => {
  const before = new Set(items.filter(item => !item.hidden));
  limit += batchSize;
  updateResults();
  items.find(item => !item.hidden && !before.has(item))?.querySelector("a").focus({preventScroll: true});
});
if (browse && location.hash === "#treatment-search") {
  history.replaceState(history.state, "", location.pathname + location.search);
  requestAnimationFrame(() => window.scrollTo(0, 0));
}
updateResults();

const rail = document.querySelector("[data-service-stories]");
const dots = [...document.querySelectorAll("[data-story-page]")];
const pause = document.querySelector("[data-stories-pause]");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let playing = true;

function currentPage() {
  const travel = rail.scrollWidth - rail.clientWidth;
  return travel > 0 ? Math.round(rail.scrollLeft / travel * (dots.length - 1)) : 0;
}

function updateDots() {
  for (const [index, dot] of dots.entries()) {
    dot.setAttribute("aria-current", String(index === currentPage()));
  }
}

function moveStories(index) {
  const travel = rail.scrollWidth - rail.clientWidth;
  rail.scrollTo({ left: travel * index / (dots.length - 1), behavior: reduced.matches ? "instant" : "smooth" });
}

for (const [index, dot] of dots.entries()) dot.addEventListener("click", () => moveStories(index));
rail.addEventListener("scroll", updateDots, { passive: true });
window.addEventListener("resize", updateDots);
pause.addEventListener("click", () => {
  playing = !playing;
  pause.setAttribute("aria-label", playing ? "Pause treatment carousel" : "Play treatment carousel");
  pause.firstElementChild.className = playing ? "bi bi-pause-fill" : "bi bi-play-fill";
});
function updateMotionControl() { pause.hidden = reduced.matches; }
reduced.addEventListener("change", updateMotionControl);
updateMotionControl();
updateDots();
setInterval(() => {
  const rect = rail.getBoundingClientRect();
  if (playing && !reduced.matches && !document.hidden && rect.top > 0 && rect.bottom < innerHeight
      && !rail.matches(":hover, :focus-within")) moveStories((currentPage() + 1) % dots.length);
}, 6500);
