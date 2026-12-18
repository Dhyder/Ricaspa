import { bookingTimes, bookingWindow } from "./booking-hours.js";
import { treatments } from "./treatment-catalog.js";
import { bookingReference, reservationLink } from "./whatsapp-reservation.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector('form[action="/api/book-session"]');
  if (!form) return;

  const date = form.querySelector('[name="date"]');
  const time = form.querySelector('select[name="time"]');
  const service = form.querySelector('select[name="service"]');
  const thumbnail = form.querySelector("[data-service-thumbnail]");
  const whatsapp = document.querySelector("[data-booking-whatsapp]");
  const guests = form.querySelector("[data-booking-guests]");
  const catalog = new Map(Object.values(treatments).map(item => [item.name, item]));
  let reference;
  let submitted = false;

  function showWhatsApp(scroll = false) {
    if (!whatsapp || submitted) return;
    reference ??= bookingReference();
    const treatment = service.value === "Not sure yet" ? "" : service.value;
    whatsapp.href = reservationLink({
      treatment,
      price: catalog.get(treatment)?.price,
      date: date.value,
      time: time.value,
      guests: guests?.value || (treatment.startsWith("Couples ") ? "2" : "1"),
      reference,
    });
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
    if ([...time.options].map(option => option.value).join() !== ["", ...options].join()
      || time.options[0]?.textContent !== placeholder) {
      time.replaceChildren(new Option(placeholder, ""), ...options.map(slot => new Option(slot, slot)));
    }
    if (options.includes(selected)) time.value = selected;
    if (thumbnail) {
      const image = service.selectedOptions[0]?.dataset.image;
      thumbnail.hidden = !image;
      if (image) thumbnail.src = image;
    }
    if (guests || (whatsapp && !whatsapp.hidden)) showWhatsApp();
  }

  for (const field of [date, service]) field.addEventListener("change", refresh);
  time.addEventListener("change", () => showWhatsApp());
  guests?.addEventListener("change", () => showWhatsApp());
  service.addEventListener("change", () => {
    if (guests && service.value.startsWith("Couples ") && guests.value === "1") {
      guests.value = "2";
      showWhatsApp();
    }
  });
  if (guests && service.value.startsWith("Couples ") && guests.value === "1") guests.value = "2";
  window.addEventListener("pageshow", refresh);
  form.addEventListener("rica:form-error", () => showWhatsApp(true));
  form.addEventListener("invalid", () => showWhatsApp(), true);
  form.addEventListener("rica:form-success", () => {
    submitted = true;
    if (whatsapp) whatsapp.hidden = true;
  });
  form.addEventListener("submit", (event) => {
    refresh();
    if (!form.reportValidity()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  refresh();
});
