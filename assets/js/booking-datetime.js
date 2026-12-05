import { bookingTimes, bookingWindow } from "./booking-hours.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector('form[action="/api/book-session"]');
  if (!form) return;

  const date = form.querySelector('[name="date"]');
  const time = form.querySelector('select[name="time"]');
  const service = form.querySelector('select[name="service"]');
  const thumbnail = form.querySelector("[data-service-thumbnail]");
  const whatsapp = form.querySelector("[data-booking-whatsapp]");

  function showWhatsApp(scroll = false) {
    const details = [service.value, date.value, time.value].filter(Boolean);
    const message = "Hi Rica Spa, I'd like help booking a session." +
      (details.length ? "\nMy preference: " + details.join(" / ") + "." : "");
    whatsapp.href = "https://wa.me/254703274416?" + new URLSearchParams({ text: message });
    whatsapp.hidden = false;
    if (scroll) whatsapp.scrollIntoView({ block: "nearest" });
  }

  function refresh() {
    const now = new Date();
    const { today, lastDay } = bookingWindow(now);
    date.min = today;
    date.max = lastDay;
    const options = bookingTimes(date.value, service.value, now);
    const selected = time.value;
    const placeholder = !date.value ? "Pick a date"
      : options.length ? "Select time" : "No times";
    time.replaceChildren(new Option(placeholder, ""), ...options.map(slot => new Option(slot, slot)));
    if (options.includes(selected)) time.value = selected;
    if (thumbnail) {
      const image = service.selectedOptions[0]?.dataset.image;
      thumbnail.hidden = !image;
      if (image) thumbnail.src = image;
    }
  }

  for (const field of [date, service]) field.addEventListener("change", refresh);
  window.addEventListener("pageshow", refresh);
  form.addEventListener("rica:form-error", () => showWhatsApp(true));
  form.addEventListener("invalid", () => showWhatsApp(), true);
  form.addEventListener("rica:form-success", () => { whatsapp.hidden = true; });
  form.addEventListener("submit", (event) => {
    refresh();
    if (!form.reportValidity()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  refresh();
});
