import { bookingWindow } from "./booking-hours.js";

const form = document.getElementById("experience-form");
const date = form.elements.date;
const range = bookingWindow();
date.min = range.today;
date.max = range.lastDay;

form.addEventListener("submit", event => {
  event.preventDefault();
  const values = new FormData(form);
  const parameters = new URLSearchParams();
  for (const key of ["occasion", "guests", "date"]) {
    if (values.get(key)) parameters.set(key, values.get(key));
  }
  const idea = document.getElementById("experience-idea").value.trim();
  try {
    if (idea) sessionStorage.setItem("rica-experience-idea", idea);
    else sessionStorage.removeItem("rica-experience-idea");
  } catch {
    // Booking still works when storage is unavailable.
  }
  const mobile = matchMedia("(max-width: 767px)").matches;
  location.assign((mobile ? "/mobile/book?" : "/?") + parameters + (mobile ? "" : "#reservation-form"));
});
