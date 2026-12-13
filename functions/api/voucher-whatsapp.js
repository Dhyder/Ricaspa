import { SERVICES } from '../../assets/js/voucher-services.js';

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ACTION = 'voucher_request';

const respond = (body, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store' },
});

export async function onRequestPost({ request, env }) {
  const retry = 'Verification is temporarily unavailable. Please try again or use the WhatsApp help link.';
  if (!env.TURNSTILE_SECRET_KEY) return respond({ error: retry }, 503);

  let input;
  try { input = await request.json(); } catch { return respond({ error: 'Invalid request.' }, 400); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return respond({ error: 'Invalid request.' }, 400);
  }
  const { token, type, value, gift } = input;
  let selection;
  if (type === 'amount' && typeof value === 'string' && /^\d{1,12}(?:\.\d{1,2})?$/.test(value) && Number(value) >= 500) {
    selection = 'KES ' + Number(value).toLocaleString('en-KE');
  } else if (type === 'service' && typeof value === 'string' && Object.hasOwn(SERVICES, value)) {
    selection = value;
  } else {
    return respond({ error: 'Choose a treatment or enter a valid gift amount of at least KES 500.' }, 400);
  }
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    return respond({ error: 'Complete the verification check and try again.' }, 400);
  }

  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetch(SITEVERIFY, { method: 'POST', body, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return respond({ error: retry }, 503);
    const proof = await res.json();
    if (proof.success !== true || proof.action !== ACTION || proof.hostname !== new URL(request.url).hostname) {
      return respond({ error: 'Verification expired or did not pass. Complete a fresh check and try again.' }, 403);
    }
  } catch {
    return respond({ error: retry }, 503);
  }

  const url = new URL('https://wa.me/254703274416');
  url.searchParams.set('text', "Hello Rica Spa, I'd like to request a voucher for " + selection +
    '.' + (gift === true ? ' This is a gift for someone else.' : '') + ' Please confirm payment and delivery.');
  return respond({ whatsappUrl: url.href });
}
