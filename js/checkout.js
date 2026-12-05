// Checkout with Paystack.
// 1. Customer fills the form -> start-payment (server sets the price, saves the order)
// 2. Paystack popup opens (M-Pesa or card)
// 3. On success -> confirm-payment (server double-checks with Paystack, creates the tee page)
// 4. "Payment received" screen: WhatsApp button (PAID message) + private edit link
// Needs: supabase-config.js, site-config.js, shop-config.js, site-common.js, Paystack inline.js

const FN_URL = SUPABASE_URL + "/functions/v1/";
const PENDING_KEY = "tt_pending_payment";

const ui = {
  overlay: document.getElementById("order-overlay"),
  form: document.getElementById("order-form"),
  wait: document.getElementById("order-wait"),
  success: document.getElementById("order-success"),
  err: document.getElementById("order-err"),
  pay: document.getElementById("order-pay"),
  summary: document.getElementById("order-summary"),
};
let design = null;

function show(view) {
  ui.form.style.display = view === "form" ? "block" : "none";
  ui.wait.style.display = view === "wait" ? "block" : "none";
  ui.success.style.display = view === "success" ? "block" : "none";
}

function openCheckout(d) {
  design = d;
  const price = PRICES[d.garment] ?? PRICE_FALLBACK[d.garment];
  ui.pay.innerHTML = "Pay " + fmtKsh(price);
  ui.summary.textContent = (d.garment === "cap" ? "Cap" : "T-shirt") + ` · ${d.base} · "${d.text}"`;
  ui.err.textContent = "";
  show("form");
  ui.overlay.classList.add("open");
}

function closeCheckout() { ui.overlay.classList.remove("open"); }
document.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", closeCheckout));
ui.overlay.addEventListener("click", (e) => { if (e.target === ui.overlay && ui.form.style.display === "block") closeCheckout(); });

async function callFn(name, body) {
  try {
    const r = await fetch(FN_URL + name, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify(body),
    });
    return await r.json();
  } catch (e) {
    return { ok: false, error: "network" };
  }
}

const FIELD_MSG = {
  name: "Please enter your name.",
  email: "Please enter a valid email (Paystack sends your receipt there).",
  phone: "Please enter a valid phone number, e.g. 0712 345 678.",
  address: "Please enter a delivery address or town.",
  text: "Please add the text for your shirt.",
};
const ERROR_MSG = {
  network: "We couldn't reach our server. Check your connection and try again.",
  paystack_init: "Paystack didn't respond. Please try again in a minute.",
  no_price: "Something's wrong on our side (price missing). Please message us on WhatsApp.",
  not_configured: "Payments aren't switched on yet. Please message us on WhatsApp.",
};

const val = (id) => document.getElementById(id).value.trim();

ui.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  ui.err.textContent = "";
  const customer = {
    name: val("order-name"),
    email: val("order-email"),
    phone: val("order-phone"),
    address: val("order-address"),
    finish: (document.querySelector('input[name="finish"]:checked') || {}).value || "DTF Print",
  };
  // Quick checks here for speed. The server checks everything again.
  if (!customer.name) return (ui.err.textContent = FIELD_MSG.name);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email)) return (ui.err.textContent = FIELD_MSG.email);
  if (!/^\+?[0-9 ]{9,16}$/.test(customer.phone)) return (ui.err.textContent = FIELD_MSG.phone);
  if (customer.address.length < 3) return (ui.err.textContent = FIELD_MSG.address);

  ui.pay.disabled = true;
  const label = ui.pay.innerHTML;
  ui.pay.textContent = "Starting payment…";

  const start = await callFn("start-payment", { ...design, ...customer });
  ui.pay.disabled = false;
  ui.pay.innerHTML = label;

  if (!start.ok) {
    if (start.error === "invalid" && Array.isArray(start.fields)) ui.err.textContent = FIELD_MSG[start.fields[0]] || "Please check your details.";
    else ui.err.textContent = ERROR_MSG[start.error] || "Something went wrong. Please try again.";
    return;
  }

  const pending = {
    order_id: start.order_id,
    reference: start.reference,
    claim_token: start.claim_token,
    amount_kes: start.amount_kes,
    design,
    customer,
    at: Date.now(),
  };
  try { localStorage.setItem(PENDING_KEY, JSON.stringify(pending)); } catch (err) {}

  if (typeof PaystackPop === "undefined") {
    ui.err.textContent = "The payment window didn't load. Refresh the page and try again.";
    return;
  }
  const popup = new PaystackPop();
  popup.resumeTransaction(start.access_code, {
    onSuccess: () => confirmPayment(pending),
    onCancel: () => { ui.err.textContent = "Payment cancelled. You haven't been charged. Tap Pay to try again."; },
    onError: () => { ui.err.textContent = "The payment window had a problem. Please try again."; },
  });
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function confirmPayment(p) {
  show("wait");
  ui.overlay.classList.add("open");
  document.getElementById("wait-title").textContent = "Confirming your payment…";
  document.getElementById("wait-sub").textContent = "This takes a few seconds. Please don't close this page or pay again.";
  document.getElementById("wait-actions").style.display = "none";

  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await callFn("confirm-payment", { reference: p.reference, claim_token: p.claim_token });
    if (res.ok) return showSuccess(p, res);
    const stillGoing = res.error === "not_paid" && ["ongoing", "pending", "processing", "queued"].includes(res.status);
    if (!stillGoing && res.error !== "network" && res.error !== "verify_failed") break;
    await sleep(2500);
  }

  document.getElementById("wait-title").textContent = "We're still waiting for confirmation";
  document.getElementById("wait-sub").textContent =
    `Order #${p.order_id}. If money left your account, don't pay again: tap "Check again" in a minute, or message us with your order number.`;
  document.getElementById("wait-wa").href = "https://wa.me/" + STORE_WHATSAPP_NUMBER + "?text=" +
    encodeURIComponent(`Hi Tee Talk, I paid for order #${p.order_id} but the site didn't confirm it.`);
  document.getElementById("wait-actions").style.display = "flex";
  document.getElementById("wait-retry").onclick = () => confirmPayment(p);
}

function showSuccess(p, res) {
  const d = p.design, c = p.customer;
  const lines = [
    `✅ PAID ORDER: ${BRAND}`,
    "",
    `📦 Order ID: #${res.order_id}`,
    `💰 Paid: ${fmtKsh(res.amount_kes)} (Paystack ref ${res.order_id})`,
    `👕 Item: ${d.garment === "cap" ? "Custom Cap" : "Custom T-Shirt"} (${d.base})`,
    `💬 Text: "${d.text}"`,
    `🎨 Text colour: ${d.textColor} · Font: ${d.font}`,
    `🧵 Finish: ${c.finish}`,
    `🔳 QR on back: ${d.qr ? "Yes" : "No"}`,
    `📍 Delivery: ${c.address}`,
    "",
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    `Email: ${c.email}`,
  ];
  const hasPage = res.scan_code && res.edit_key;
  if (hasPage) {
    lines.push("",
      `🔗 Scan page: ${scanUrl(res.scan_code)}`,
      `🔑 Edit link (private): ${editUrl(res.edit_key)}`,
      `🔳 QR for printing: ${qrPageUrl(res.scan_code)}`);
  }
  document.getElementById("os-id").textContent = "#" + res.order_id;
  document.getElementById("os-wa").href = "https://wa.me/" + STORE_WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
  document.getElementById("os-edit-step").style.display = hasPage ? "block" : "none";
  if (hasPage) {
    document.getElementById("os-edit").value = editUrl(res.edit_key);
    document.getElementById("os-open").href = editUrl(res.edit_key);
  }

  // Local copy for the Track Order page on this phone.
  try {
    const list = JSON.parse(localStorage.getItem("lt_orders") || "[]");
    if (!list.some((o) => o.id === res.order_id)) {
      list.push({ id: res.order_id, item: `${d.garment === "cap" ? "Custom Cap" : "Custom T-Shirt"} (${c.finish})`, status: "placed", createdAt: new Date().toISOString() });
      localStorage.setItem("lt_orders", JSON.stringify(list));
    }
    localStorage.removeItem(PENDING_KEY);
  } catch (err) {}

  ui.form.reset();
  show("success");
}

document.getElementById("os-copy").addEventListener("click", function () {
  copyLink(document.getElementById("os-edit").value, this);
});
function copyLink(text, btn) {
  const done = () => { btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Copy"), 1500); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => {});
  else { const i = document.getElementById("os-edit"); i.select(); try { document.execCommand("copy"); done(); } catch (e) {} }
}

// If the page was closed or refreshed mid-payment, pick up where we left off.
(function resumeIfPending() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PENDING_KEY) || "null"); } catch (e) {}
  if (!p || !p.reference || Date.now() - p.at > 24 * 3600 * 1000) return;
  callFn("confirm-payment", { reference: p.reference, claim_token: p.claim_token }).then((res) => {
    if (res.ok) { ui.overlay.classList.add("open"); showSuccess(p, res); }
    else if (res.error === "not_paid" && res.status !== "ongoing" && res.status !== "pending") {
      try { localStorage.removeItem(PENDING_KEY); } catch (e) {}
    }
  });
})();
