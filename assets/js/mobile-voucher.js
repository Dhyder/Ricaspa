(() => {
  const form = document.getElementById("voucherForm");
  const phone = form.querySelector("#buyerPhone");
  const gift = form.querySelector("#giftOthers");
  const steps = [...form.querySelectorAll("[data-voucher-step]")];
  const next = form.querySelector("[data-voucher-next]");
  const back = form.querySelector("[data-voucher-back]");
  const submit = form.querySelector("#voucherSubmitBtn");
  const progress = form.querySelector("[data-voucher-progress]");
  const meter = progress.querySelector("progress");
  const status = form.querySelector("#voucherStatus");
  const width = matchMedia("(max-width: 767px)");
  let index = 0;

  function render(focus = false) {
    const mobile = width.matches;
    const total = gift.checked ? 4 : 3;
    const final = index === total - 1;
    for (const [position, step] of steps.entries()) {
      step.hidden = step.disabled = mobile && position !== index;
    }
    phone.required = mobile;
    progress.hidden = !mobile;
    back.hidden = !mobile || index === 0;
    next.hidden = !mobile || final;
    submit.hidden = mobile && !final;
    document.body.classList.toggle("voucher-contact-step", mobile && index > 0);
    meter.max = total;
    meter.value = index + 1;
    progress.querySelector("p").textContent = "Step " + (index + 1) + " of " + total;

    const email = form.querySelector("#buyerEmail").value;
    form.querySelector("[data-voucher-summary]").textContent =
      email ? "Confirmation goes to " + email + "." : "";
    if (focus) steps[index].querySelector("legend").focus();
  }

  function advance() {
    if (!form.reportValidity()) return;
    if (index === 0 && form.querySelector('[data-type="amount"]').classList.contains("active")) {
      const amount = Number(form.querySelector("#valueInput").value);
      if (!Number.isFinite(amount) || amount < 500) {
        status.textContent = "Enter a voucher amount of at least KES 500.";
        status.className = "status-msg error";
        return;
      }
    }
    status.textContent = "";
    status.className = "status-msg";
    index++;
    render(true);
  }

  next.addEventListener("click", advance);
  back.addEventListener("click", () => {
    index--;
    render(true);
  });
  gift.addEventListener("change", () => render());
  width.addEventListener("change", () => {
    index = 0;
    render();
  });

  form.addEventListener("submit", event => {
    if (!width.matches || !submit.hidden) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  }, true);
  render();
})();
