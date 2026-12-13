import { SERVICES } from "./voucher-services.js";

// Rica Spa — Voucher form logic
(function () {
  const formView = document.getElementById('voucherFormView');
  const statusView = document.getElementById('paymentStatusView');
  if (!formView) return; // section not on this page

  // --- Returning from IntaSend checkout? Poll for completion instead of
  //     showing the form. ------------------------------------------------
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');

  if (ref) {
    formView.style.display = 'none';
    statusView.style.display = '';
    pollOrderStatus(ref);
  }

  async function pollOrderStatus(ref, attempt = 0) {
    const textEl = document.getElementById('paymentStatusText');
    try {
      const res = await fetch('/api/order-status?ref=' + encodeURIComponent(ref));
      const data = await res.json();

      if (data.status === 'completed') {
        textEl.textContent = data.emailWarning
          ? 'Payment confirmed and your voucher was created, but the email may not have sent. Contact us with your reference if it does not arrive shortly.'
          : 'Payment confirmed. Your voucher has been emailed — check your inbox.';

        // Fire the Ads/Pixel conversions once per ref (guards against
        // re-firing on page refresh, since this success page is reachable
        // again via the same ?ref= URL).
        const firedKey = 'rica:voucher-conversion-fired:' + ref;
        if (data.revenueEligible === true && data.value > 0 && !sessionStorage.getItem(firedKey)) {
          if (typeof gtag === 'function') {
            gtag('event', 'conversion', {
              // Relabeled 2026-08-30 when the conversion action was recreated
              // in Google Ads (old label DsrWCL3e1OgcEMLDr50_ is now deleted).
              'send_to': 'AW-16973029826/e4s4COneseocEMLDr50_',
              // Real order amount/currency, not a flat placeholder — Google
              // Ads converts to account currency for ROAS reporting itself,
              // same as the fbq call just below.
              'value': typeof data.value === 'number' ? data.value : 0,
              'currency': 'KES',
              'transaction_id': ref,
            });
          }
          if (typeof fbq === 'function') {
            fbq('track', 'Purchase', {
              value: typeof data.value === 'number' ? data.value : 0,
              currency: 'KES',
              content_type: 'product',
              content_name: 'Rica Spa Gift Voucher',
            });
          }
          sessionStorage.setItem(firedKey, '1');
        }
        return;
      }
      if (data.status === 'failed') {
        textEl.textContent = 'This payment did not go through. No voucher was created. You can try again below.';
        setTimeout(() => {
          statusView.style.display = 'none';
          formView.style.display = '';
        }, 4000);
        return;
      }
      if (data.status === 'unknown') {
        textEl.textContent = 'We could not find this order — it may have expired. Please start again below.';
        setTimeout(() => {
          statusView.style.display = 'none';
          formView.style.display = '';
        }, 4000);
        return;
      }
      // still pending — keep polling for up to ~30s
      if (attempt < 15) {
        setTimeout(() => pollOrderStatus(ref, attempt + 1), 2000);
      } else {
        textEl.textContent = "Still confirming with IntaSend — this can take a minute. Refresh this page shortly to check again.";
      }
    } catch {
      textEl.textContent = 'Could not check payment status. Refresh this page to try again.';
    }
  }

  // --- Normal form flow ---------------------------------------------------
  const form = document.getElementById('voucherForm');

  let currentType = 'amount';

  const serviceSelect = document.getElementById('serviceSelect');
  Object.entries(SERVICES).forEach(([name, price]) => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.dataset.price = price;
    opt.textContent = name + " — KES " + price.toLocaleString("en-KE");
    serviceSelect.appendChild(opt);
  });

  function updateServicePriceDisplay() {
    const opt = serviceSelect.selectedOptions[0];
    document.getElementById('servicePriceDisplay').textContent = opt
      ? 'Voucher value: KES ' + Number(opt.dataset.price).toLocaleString()
      : '';
  }
  serviceSelect.addEventListener('change', updateServicePriceDisplay);

  const amount = document.getElementById('valueInput');
  const gift = document.getElementById('giftOthers');
  const status = document.getElementById('voucherStatus');
  const submit = document.getElementById('voucherSubmitBtn');

  let pending = false;

  form.querySelectorAll('.rv-type').forEach(btn => {
    btn.addEventListener('click', () => {
      form.querySelectorAll('.rv-type').forEach(option => {
        option.classList.toggle('active', option === btn);
        option.setAttribute('aria-pressed', String(option === btn));
      });
      currentType = btn.dataset.type;
      const isAmount = currentType === 'amount';
      amount.disabled = !isAmount;
      serviceSelect.disabled = isAmount;
      document.getElementById('amountField').hidden = !isAmount;
      document.getElementById('serviceField').style.display = isAmount ? 'none' : '';
      updateServicePriceDisplay();
    });
  });
  serviceSelect.disabled = true;
  updateServicePriceDisplay();

  function showError(message) {
    status.textContent = message;
    status.className = 'status-msg error';
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    const token = new FormData(form).get('cf-turnstile-response');
    if (!token) {
      showError('Complete the verification check first. If it does not load, reload the page or use the help link below.');
      return;
    }

    pending = submit.disabled = true;
    status.textContent = 'Verifying your request…';
    status.className = 'status-msg';
    try {
      const res = await fetch('/api/voucher-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          type: currentType,
          value: currentType === 'service' ? serviceSelect.value : amount.value,
          gift: gift.checked,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const data = await res.json();
      if (!res.ok) {
        showError(data.error || 'Could not verify your request. Please try again.');
        return;
      }
      const link = new URL(data.whatsappUrl);
      if (link.origin !== 'https://wa.me' || link.pathname !== '/254703274416') throw new Error('Unexpected destination');
      window.location.assign(link.href);
      status.textContent = 'Review and send your request in WhatsApp. Our team will confirm payment and delivery.';
    } catch {
      showError('Could not open WhatsApp. Please try again or use the help link below.');
    } finally {
      pending = submit.disabled = false;
      try { window.turnstile?.reset(); } catch { /* Widget may not have loaded. */ }
    }
  });
  submit.disabled = false;
})();
