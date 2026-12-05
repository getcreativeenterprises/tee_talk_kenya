// Shared by the public pages: price lookup and the floating WhatsApp button.
// Needs (loaded before this file): shop-config.js, supabase-config.js, site-config.js

const fmtKsh = (n) => "KSh " + Number(n).toLocaleString("en-KE");

// Reads the real prices from Supabase (the same table the payment function
// charges from), so the price shown and the price charged can't drift apart.
let PRICES = { ...PRICE_FALLBACK };
const pricesReady = (async () => {
  try {
    if (!backendConfigured) return PRICES;
    const { data, error } = await sb.from("prices").select("item, amount_kes");
    if (!error && Array.isArray(data)) data.forEach((r) => { PRICES[r.item] = r.amount_kes; });
  } catch (e) { /* keep fallback */ }
  document.querySelectorAll("[data-price]").forEach((el) => {
    el.textContent = fmtKsh(PRICES[el.dataset.price] ?? PRICE_FALLBACK.tee);
  });
  return PRICES;
})();

// Floating "Chat on WhatsApp" button, bottom-right of every public page.
(function addWhatsAppFab() {
  if (typeof STORE_WHATSAPP_NUMBER === "undefined") return;
  const a = document.createElement("a");
  a.className = "wa-fab";
  a.href = "https://wa.me/" + STORE_WHATSAPP_NUMBER + "?text=" + encodeURIComponent(WHATSAPP_FAB_MESSAGE);
  a.target = "_blank";
  a.rel = "noopener";
  a.setAttribute("aria-label", "Chat with us on WhatsApp");
  a.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" fill="currentColor"/></svg>' +
    "<span>Custom request? Chat</span>";
  document.body.appendChild(a);
})();
