const clock = new Intl.DateTimeFormat("en-GB", {timeZone: "Africa/Nairobi", hour: "numeric", hourCycle: "h23"});
const badge = document.querySelector("[data-reservations-open]");
if (badge) {
  const update = () => { badge.hidden = Number(clock.format(new Date())) < 8; };
  update();
  setInterval(update, 30000);
}
const query = new URLSearchParams(window.location.search);
const service = document.querySelector('#reservation-form select[name="service"]');
const requested = query.get("service");
if (service && [...service.options].some(option => option.value === requested)) service.value = requested;
const message = document.querySelector('#reservation-form [name="message"]');
const occasion = query.get("occasion");
if (message && !message.value && ["Birthday", "Anniversary", "Bridal", "Group spa day", "Other celebration"].includes(occasion)) {
  const parts = ["Occasion: " + occasion + "."];
  const guests = query.get("guests");
  if (["1", "2", "3-5", "6+"].includes(guests)) {
    parts.push("Guests: " + guests + ".");
    const selector = message.form.querySelector("[data-booking-guests]");
    if (selector) selector.value = ["1", "2"].includes(guests) ? guests : "3 or more";
  }
  const date = query.get("date");
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) document.querySelector('#reservation-form [name="date"]').value = date;
  try {
    const idea = sessionStorage.getItem("rica-experience-idea");
    if (idea) parts.push("Experience idea: " + idea);
    message.form.addEventListener("rica:form-success", () => sessionStorage.removeItem("rica-experience-idea"), { once: true });
  } catch {
    // Date and occasion still carry over when storage is unavailable.
  }
  message.value = parts.join(" ");
}
