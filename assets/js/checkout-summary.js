import { treatments } from "./treatment-catalog.js";

const summary = document.querySelector("[data-checkout-summary]");
const form = summary.closest("form");
const byName = new Map(Object.values(treatments).map(item => [item.name, item]));
const service = form.querySelector('select[name="service"], #serviceSelect');
const preview = form.querySelector("[data-voucher-thumbnail]");
const amount = form.querySelector("#valueInput");
const image = summary.querySelector("img");
const title = summary.querySelector("[data-summary-title]");
const price = summary.querySelector("[data-summary-price]");
const description = summary.querySelector("[data-summary-description]");

function updateSummary() {
  const isAmount = amount && form.querySelector('[data-type="amount"]').classList.contains("active");
  const treatment = isAmount ? null : byName.get(service.value);
  const gift = isAmount ? Number(amount.value) : 0;
  summary.hidden = !treatment && !(gift >= 500);
  form.classList.toggle("has-checkout-summary", !summary.hidden);
  image.hidden = !treatment;
  if (preview) {
    preview.hidden = !treatment;
    if (treatment) preview.src = treatment.image;
  }
  if (treatment) {
    title.textContent = treatment.name;
    price.textContent = treatment.price;
    description.textContent = treatment.description || treatment.benefit;
    image.src = treatment.image;
  } else if (gift >= 500) {
    title.textContent = "Gift voucher";
    price.textContent = "KES " + gift.toLocaleString("en-KE");
    description.textContent = "The recipient can put this value toward a Rica Spa treatment.";
  }
}

service.addEventListener("change", updateSummary);
amount?.addEventListener("input", updateSummary);
form.addEventListener("click", event => {
  if (event.target.closest("[data-type]")) updateSummary();
});
document.addEventListener("DOMContentLoaded", updateSummary);
