import { SERVICES } from "../../assets/js/voucher-services.js";
import { recordEmailEvent } from "./ledger.js";

// Shared voucher logic: service catalog, code generation, email templates,
// and the "finalize" step (save to KV + send emails) used by both the
// test-mode endpoint and the real IntaSend payment flow.

export function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let code = "RICA-";
  for (let i = 0; i < 8; i++) {
    if (i === 4) code += "-";
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

export function generateRef() {
  // Merchant reference for Pesapal orders — must be unique, kept short.
  return "RS" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
}

// --- QR signing ---------------------------------------------------------
//
// The QR embeds `CODE.SIGNATURE` instead of the bare code. SIGNATURE is an
// HMAC-SHA256 over the code, truncated to 10 hex chars, keyed by
// env.VOUCHER_SIGNING_SECRET. This doesn't make the QR rotate over time —
// it's a static image in an already-sent email — but it does mean nobody
// can hand-craft or edit a QR payload without the server secret: the staff
// scanner independently recomputes the signature and rejects a mismatch
// before ever touching KV, so a doctored/fabricated QR fails even if its
// "code" portion happens to collide with something real.
//
// Requires (Cloudflare Pages > Settings > Environment variables):
//   VOUCHER_SIGNING_SECRET — any long random string, separate from other keys
//
// If the secret isn't set, signing/verification is skipped entirely (QR
// falls back to the bare code) rather than breaking voucher issuance —
// same "degrade, don't block" pattern as the D1 ledger.
let cachedSigningKey = null;
let cachedSigningKeySecret = null;

async function getSigningKey(env) {
  const secret = env.VOUCHER_SIGNING_SECRET;
  if (!secret) return null;
  if (cachedSigningKey && cachedSigningKeySecret === secret) return cachedSigningKey;
  cachedSigningKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  cachedSigningKeySecret = secret;
  return cachedSigningKey;
}

export async function signVoucherCode(env, code) {
  const key = await getSigningKey(env);
  if (!key) return null;
  const sigBytes = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(code));
  const hex = [...new Uint8Array(sigBytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.slice(0, 10);
}

// Returns true/false, or null if signing isn't configured (caller decides
// how to treat "not configured" — the staff endpoint treats it as "skip
// the check, fall back to code-only lookup" so unsigned legacy vouchers
// and deployments without the secret set still work).
export async function verifyVoucherSignature(env, code, signature) {
  if (!env.VOUCHER_SIGNING_SECRET) return null;
  const expected = await signVoucherCode(env, code);
  if (!expected) return null;
  return expected === String(signature || "").toLowerCase();
}

// Validates + resolves a submitted voucher payload into a clean order shape.
// Returns { error } or { order }.
export function resolveVoucherOrder(body) {
  const {
    type, value, buyerName, buyerEmail, buyerPhone,
    giftingOthers, toName, recipientEmail, fromName, message,
  } = body || {};

  if (!buyerEmail || !buyerName || !value || !type) {
    return { error: "Missing required fields" };
  }
  const validEmail = address => typeof address === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
  if (typeof buyerName !== "string" || !buyerName.trim() || !validEmail(buyerEmail)) {
    return { error: "Enter a name and a valid email for the buyer." };
  }
  if (giftingOthers && recipientEmail && !validEmail(recipientEmail)) {
    return { error: "Enter a valid recipient email." };
  }
  if (type === "discount") {
    return { error: "Discount vouchers aren't available yet" };
  }
  if (type !== "amount" && type !== "service") {
    return { error: "Invalid voucher type" };
  }

  let resolvedValue = value;
  if (type === "service") {
    // Accept the original base-price Aromatherapy voucher from older checkout pages.
    const price = value === "Aromatherapy Massage" ? 5000
      : Object.hasOwn(SERVICES, value) ? SERVICES[value] : undefined;
    if (price === undefined) return { error: "Unknown service selected" };
    resolvedValue = String(price);
  } else {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric < 500 || !/^\d+(?:\.\d{1,2})?$/.test(String(value))) {
      return { error: "Enter a valid voucher amount" };
    }
    resolvedValue = String(numeric);
  }

  if (giftingOthers && (typeof toName !== "string" || !toName.trim())) {
    return { error: "Recipient name is required for gifts" };
  }

  return {
    order: {
      type,
      value: resolvedValue,
      serviceName: type === "service" ? value : null,
      buyerName,
      buyerEmail,
      buyerPhone: buyerPhone || "",
      giftingOthers: Boolean(giftingOthers),
      toName: giftingOthers ? toName : buyerName,
      recipientEmail: giftingOthers ? (recipientEmail || null) : null,
      fromName: giftingOthers ? (fromName || buyerName) : "Rica Spa",
      message: message || "",
    },
  };
}

// Generates the code, stores the voucher in KV, and emails it out.
// `order` is the shape returned by resolveVoucherOrder(). `ref` is optional
// for test-mode callers; real payment finalization passes the IntaSend ref so
// retries can reuse the same voucher instead of minting another one.
export async function finalizeVoucher(env, order, ref = null) {
  let code = null;
  let record = null;

  // Idempotency anchor: once a real payment has been assigned a voucher code,
  // keep that mapping forever in KV. A later webhook retry can then reuse the
  // same code even if the previous attempt failed during email delivery.
  if (ref) {
    const existingCode = await env.VOUCHERS.get(`voucher-ref:${ref}`);
    if (existingCode) {
      code = existingCode;
      const existingRaw = await env.VOUCHERS.get(code);
      if (existingRaw) record = JSON.parse(existingRaw);
    }
  }

  if (!record) {
    code = code || generateCode();
    const expires = new Date();
    expires.setMonth(expires.getMonth() + 6);
    const expiresDisplay = expires.toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric",
    });

    record = {
      code,
      ...order,
      status: "unredeemed",
      createdAt: new Date().toISOString(),
      expiresAt: expires.toISOString(),
    };

    await env.VOUCHERS.put(code, JSON.stringify(record));
    if (ref) {
      await env.VOUCHERS.put(`voucher-ref:${ref}`, code);
    }
  }

  const expiresDisplay = new Date(record.expiresAt).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  });

  // Sign once and reuse the same payload for every email tied to this
  // voucher (including a finalization retry) — recomputing is cheap and
  // deterministic (same code + same secret = same signature), so a retry
  // naturally produces an identical QR rather than a second one.
  const signature = await signVoucherCode(env, code);
  const qrPayload = signature ? `${code}.${signature}` : code;

  const html = buildVoucherEmail({
    type: record.type,
    value: record.value,
    serviceName: record.serviceName,
    toName: record.toName,
    fromName: record.fromName,
    message: record.message,
    code,
    qrPayload,
    expiresDisplay,
  });

  const recipients =
    record.giftingOthers && record.recipientEmail
      ? [record.recipientEmail]
      : [record.buyerEmail];

  let emailRes;
  try {
    emailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Rica Spa <vouchers@ricaspa.beauty>",
        to: recipients,
        subject: "Your Rica Spa voucher is here",
        html,
      }),
    });
  } catch (err) {
    await recordEmailEvent(env, ref, "voucher", recipients.join(","), "failed", null, String(err));
    throw new Error("Voucher saved but email request failed: " + String(err));
  }

  if (!emailRes.ok) {
    const detail = await emailRes.text();
    await recordEmailEvent(env, ref, "voucher", recipients.join(","), "failed", null, detail);
    throw new Error("Voucher saved but email failed to send: " + detail);
  }

  let voucherProviderId = null;
  try {
    const result = await emailRes.clone().json();
    voucherProviderId = result?.id || null;
  } catch {}
  await recordEmailEvent(env, ref, "voucher", recipients.join(","), "sent", voucherProviderId, null);

  const wentToRecipientOnly = record.giftingOthers && record.recipientEmail;
  let emailWarning = null;
  if (wentToRecipientOnly) {
    try {
      const confirmHtml = buildConfirmationEmail({
        buyerName: record.buyerName,
        toName: record.toName,
        recipientEmail: record.recipientEmail,
        type: record.type,
        value: record.value,
        serviceName: record.serviceName,
        code,
      });

      const confirmRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Rica Spa <vouchers@ricaspa.beauty>",
          to: [record.buyerEmail],
          subject: `Your gift to ${record.toName} is on its way`,
          html: confirmHtml,
        }),
      });

      if (!confirmRes.ok) {
        const detail = await confirmRes.text();
        emailWarning = "Buyer confirmation email failed: " + detail;
        await recordEmailEvent(env, ref, "buyer_confirmation", record.buyerEmail, "failed", null, detail);
      } else {
        let providerId = null;
        try {
          const result = await confirmRes.clone().json();
          providerId = result?.id || null;
        } catch {}
        await recordEmailEvent(env, ref, "buyer_confirmation", record.buyerEmail, "sent", providerId, null);
      }
    } catch (err) {
      emailWarning = "Buyer confirmation email failed: " + String(err);
      await recordEmailEvent(env, ref, "buyer_confirmation", record.buyerEmail, "failed", null, String(err));
    }
  }

  return { code, record, emailWarning };
}

// QR image for the voucher code, rendered server-side via a hosted QR
// generator (no bundler/canvas dependency needed in the Workers runtime).
// `payload` is `code` or `code.signature` (see signVoucherCode above) —
// nothing else is encoded, so the QR carries no more information than the
// text already printed next to it, and it does not perform redemption by
// itself. Reception scans it at /staff-vouchers.html (passphrase-gated),
// which fills the lookup field with the decoded value; redemption still
// requires the explicit staff action, unchanged from before.
export function qrCodeImageUrl(payload, size = 220) {
  const data = encodeURIComponent(payload);
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=10&data=${data}`;
}

function labelFor(type) {
  if (type === "amount") return "Voucher value";
  return "Included treatment";
}

function displayValue(type, value, serviceName) {
  if (type === "amount") return `KES ${Number(value).toLocaleString()}`;
  return serviceName || value;
}

export function buildVoucherEmail({ type, value, serviceName, toName, fromName, message, code, qrPayload, expiresDisplay }) {
  const valueLabel = labelFor(type);
  const valueText = displayValue(type, value, serviceName);
  const subText = type === "service"
    ? `Worth KES ${Number(value).toLocaleString()}`
    : null;

  return `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background:#EDE4CF;font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" style="max-width:600px;margin:0 auto;" cellpadding="0" cellspacing="0">
    <tr>
      <td style="background:#16241C;border-radius:12px;padding:0;overflow:hidden;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:32px 32px 8px;">
              <div style="color:#B9924A;font-size:13px;letter-spacing:3px;text-transform:uppercase;">Rica Spa</div>
              <div style="color:rgba(248,243,230,0.6);font-size:11px;letter-spacing:1px;margin-top:2px;">Westlands, Nairobi</div>
              <div style="color:#F8F3E6;font-size:26px;font-weight:bold;margin-top:20px;line-height:1.3;">
                A gift, waiting for ${escapeHtml(toName)}
              </div>
              <div style="color:rgba(248,243,230,0.82);font-size:14px;line-height:1.6;margin-top:12px;">
                ${escapeHtml(message || "A little pause, on us. Redeemable at Rica Spa, Westlands.")}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1F3327;border-radius:8px;">
                <tr>
                  <td style="padding:20px;text-align:center;">
                    <div style="color:rgba(248,243,230,0.5);font-size:10px;letter-spacing:2px;text-transform:uppercase;">${valueLabel}</div>
                    <div style="color:#B9924A;font-size:28px;font-weight:bold;margin-top:6px;">${escapeHtml(valueText)}</div>
                    ${subText ? `<div style="color:rgba(248,243,230,0.6);font-size:12px;margin-top:2px;">${escapeHtml(subText)}</div>` : ""}
                    <div style="margin-top:14px;display:inline-block;background:rgba(248,243,230,0.08);border:1px solid rgba(248,243,230,0.2);border-radius:5px;padding:8px 14px;color:#F8F3E6;font-family:monospace;font-size:15px;letter-spacing:1px;">
                      ${code}
                    </div>
                    <div style="margin-top:16px;">
                      <img src="${qrCodeImageUrl(qrPayload || code)}" width="160" height="160" alt="QR code for voucher ${code}" style="display:inline-block;background:#F8F3E6;padding:10px;border-radius:8px;">
                    </div>
                    <div style="color:rgba(248,243,230,0.45);font-size:10px;margin-top:8px;">Show this code or QR at reception</div>
                    <div style="color:rgba(248,243,230,0.55);font-size:11px;margin-top:10px;">Valid until ${expiresDisplay}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 28px;">
              <div style="color:rgba(248,243,230,0.5);font-size:11px;">From ${escapeHtml(fromName)}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 12px;text-align:center;color:#7a715c;font-size:11px;line-height:1.6;">
        Present this code at reception or quote it when booking via WhatsApp.<br>
        Non-refundable. Not exchangeable for cash. One voucher per visit.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildConfirmationEmail({ buyerName, toName, recipientEmail, type, value, serviceName, code }) {
  const valueText = type === "amount"
    ? `KES ${Number(value).toLocaleString()}`
    : `${escapeHtml(serviceName || value)} (worth KES ${Number(value).toLocaleString()})`;

  return `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background:#EDE4CF;font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" style="max-width:520px;margin:0 auto;" cellpadding="0" cellspacing="0">
    <tr>
      <td style="background:#ffffff;border-radius:12px;padding:32px;border:1px solid #ddd2b6;">
        <div style="color:#B9924A;font-size:12px;letter-spacing:2px;text-transform:uppercase;">Rica Spa</div>
        <div style="color:#16241C;font-size:22px;font-weight:bold;margin-top:14px;">
          Delivered to ${escapeHtml(toName)}
        </div>
        <div style="color:#4a4436;font-size:14px;line-height:1.6;margin-top:12px;">
          Hi ${escapeHtml(buyerName)}, your voucher for ${escapeHtml(toName)} has been emailed directly to
          ${escapeHtml(recipientEmail)}.
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;background:#EDE4CF;border-radius:8px;">
          <tr>
            <td style="padding:16px 18px;">
              <div style="color:#7a715c;font-size:11px;text-transform:uppercase;letter-spacing:1px;">Voucher</div>
              <div style="color:#16241C;font-size:16px;font-weight:bold;margin-top:4px;">${valueText}</div>
              <div style="color:#7a715c;font-size:12px;margin-top:6px;font-family:monospace;">${code}</div>
            </td>
          </tr>
        </table>
        <div style="color:#7a715c;font-size:12px;margin-top:18px;">
          Keep this for your records. No action needed on your end.
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
