const frontDesk = "https://wa.me/254703274416";

export function bookingReference() {
  return "RS-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function reservationLink({ treatment, price, date, time, guests, reference }) {
  const treatmentLine = treatment
    ? `I'd like to reserve ${treatment}${price ? ` at ${price}` : ""}.`
    : "I'd like help choosing a treatment.";
  const text = [
    "Hello Rica Spa,",
    "",
    treatmentLine,
    `Duration: ${/\(([^()]+(?:Hour|Minutes))\)$/i.exec(treatment || "")?.[1] || "Please confirm"}`,
    "",
    `Preferred date: ${date || "Flexible"}`,
    `Preferred time (Nairobi): ${time || "Flexible"}`,
    `Number of guests: ${guests}`,
    "",
    "Please confirm availability and the total price.",
    `Booking reference: ${reference}`,
  ].join("\n");
  const url = new URL(frontDesk);
  url.searchParams.set("text", text);
  return url.href;
}
