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
  const submitLabel = submit.querySelector('span');
  const details = document.getElementById('voucherCheckoutDetails');
  const recipient = document.getElementById('recipientFields');
  const recipientName = document.getElementById('toName');
  let online = false;

  function updateGiftMode() {
    recipient.hidden = !gift.checked;
    recipientName.required = gift.checked;
    for (const input of recipient.querySelectorAll('input')) input.disabled = !gift.checked;
  }
  gift.addEventListener('change', updateGiftMode);
  updateGiftMode();

  const label = () => online ? 'Continue to IntaSend' : 'Request on WhatsApp';
  let checkoutSdk;
  function loadCheckoutSdk() {
    checkoutSdk ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/intasend-inlinejs-sdk@4.0.5/build/intasend-inline.js';
      script.onload = () => {
        if (typeof window.IntaSend === 'function') resolve();
        else { script.remove(); reject(new Error('IntaSend checkout could not load.')); }
      };
      script.onerror = () => { script.remove(); reject(new Error('IntaSend checkout could not load.')); };
      document.head.append(script);
    }).catch(error => { checkoutSdk = undefined; throw error; });
    return checkoutSdk;
  }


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
    if (submit.disabled) return;
    const amountText = amount.value;
    const number = Number(amountText);
    if (currentType === 'amount' && (!/^\d{1,12}(?:\.\d{1,2})?$/.test(amountText) || number < 500)) {
      showError('Enter a valid gift amount of at least KES 500.');
      return;
    }
    const selection = currentType === 'amount'
      ? 'KES ' + number.toLocaleString('en-KE')
      : serviceSelect.value;
    if (!selection || (currentType === 'service' && !Object.hasOwn(SERVICES, selection))) {
      showError('Choose a treatment.');
      return;
    }
    if (online) {
      submit.disabled = true;
      submitLabel.textContent = 'Opening IntaSend…';
      status.textContent = '';
      try {
        await loadCheckoutSdk();
        const buyerName = document.getElementById('buyerName').value.trim();
        const payload = {
          type: currentType,
          value: currentType === 'amount' ? amountText : selection,
          buyerName,
          buyerEmail: document.getElementById('buyerEmail').value,
          buyerPhone: document.getElementById('buyerPhone').value,
          giftingOthers: gift.checked,
          toName: gift.checked ? recipientName.value : buyerName,
          recipientEmail: gift.checked ? document.getElementById('recipientEmail').value : '',
          fromName: gift.checked ? buyerName : 'Rica Spa',
          message: gift.checked ? document.getElementById('voucherMessage').value : '',
        };
        const response = await fetch('/api/initiate-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not start checkout.');
        const { redirect_url: redirectURL, ...checkout } = data.checkoutPayload;
        new window.IntaSend({ publicAPIKey: data.publishableKey, redirectURL, live: true })
          .on('COMPLETE', () => window.location.assign(redirectURL))
          .on('FAILED', () => showError('Payment did not go through. You can try again or ask us for help.'))
          .run(checkout);
        window.ttq?.track?.('InitiateCheckout', {
          value: checkout.amount,
          currency: checkout.currency,
          content_type: 'product',
          contents: [{ content_id: 'rica-spa-gift-voucher', content_name: 'Rica Spa Gift Voucher' }],
        });
      } catch (error) {
        showError(error.message || 'Could not start checkout. Please try again.');
      } finally {
        submit.disabled = false;
        submitLabel.textContent = label();
      }
      return;
    }

    const url = new URL('https://wa.me/254703274416');
    url.searchParams.set('text', "Hello Rica Spa, I'd like to request a voucher for " + selection +
      '.' + (gift.checked ? ' This is a gift for someone else.' : '') + ' Please confirm payment and delivery.');
    status.className = 'status-msg';
    status.textContent = 'Review and send your request in WhatsApp. Our team will confirm payment and delivery.';
    window.location.assign(url.href);
  });
  fetch('/api/initiate-payment', { signal: AbortSignal.timeout(5000) })
    .then(response => response.ok ? response.json() : null)
    .then(config => {
      online = config?.available === true;
      details.disabled = details.hidden = !online;
    })
    .catch(() => { /* Assisted checkout remains available. */ })
    .finally(() => {
      submitLabel.textContent = label();
      submit.disabled = false;
    });
})();
