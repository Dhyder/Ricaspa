(() => {
  const form = document.querySelector(".mobile-booking-form");
  const visit = form.querySelector('[data-booking-step="visit"]');
  const contact = form.querySelector('[data-booking-step="contact"]');
  const next = form.querySelector("[data-booking-next]");
  const back = form.querySelector("[data-booking-back]");
  const progress = form.querySelector("[data-booking-progress]");
  const meter = form.querySelector("progress");
  const notes = form.querySelector(".booking-notes");
  notes.open = Boolean(notes.querySelector("textarea").value);

  function showStep(contactStep, focus = true) {
    visit.hidden = contactStep;
    contact.hidden = !contactStep;
    contact.disabled = !contactStep;
    meter.value = contactStep ? 2 : 1;
    document.body.classList.toggle("booking-contact-step", contactStep);
    progress.textContent = contactStep ? "Step 2 of 2: Contact details" : "Step 1 of 2: Your visit";
    if (focus) (contactStep ? contact : visit).querySelector("legend").focus();
  }

  function continueToContact() {
    // Reuse the booking form's field validation before showing contact details.
    if (form.reportValidity()) showStep(true);
  }

  progress.hidden = meter.hidden = next.hidden = back.hidden = false;
  showStep(false, false);
  next.addEventListener("click", continueToContact);
  back.addEventListener("click", () => showStep(false));

  form.addEventListener("submit", (event) => {
    if (!contact.hidden) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    continueToContact();
  }, true);

  form.addEventListener("rica:form-success", () => {
    visit.hidden = contact.hidden = progress.hidden = meter.hidden = true;
    contact.disabled = true;
    form.querySelector(".sent-message").scrollIntoView({ block: "nearest" });
  });
})();
