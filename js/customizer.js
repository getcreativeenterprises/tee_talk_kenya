// Live garment preview. Colors, fonts and defaults come from js/shop-config.js.
const state = {
  garment: "tee",
  base: BASE_COLORS[0].name,
  textColor: TEXT_COLORS[0].name,
  font: FONTS[0].key,
  text: "DOGS OR CATS? CONVINCE ME.",
  qrOn: true,
};


const byName = (list, name) => list.find((c) => c.name === name) || list[0];
const fontByKey = (key) => FONTS.find((f) => f.key === key) || FONTS[0];

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const previewUrl = typeof SITE_URL !== "undefined" ? SITE_URL : location.origin;
const card = document.getElementById("cz-card");
function showSide(back) {
  card.classList.toggle("flipped", back);
  document.getElementById("cz-show-front").className = "btn small" + (back ? " ghost" : "");
  document.getElementById("cz-show-back").className = "btn small" + (back ? "" : " ghost");
}
document.getElementById("cz-show-front").addEventListener("click", () => showSide(false));
document.getElementById("cz-show-back").addEventListener("click", () => showSide(true));
card.addEventListener("click", () => showSide(!card.classList.contains("flipped")));

function render() {
  const base = byName(BASE_COLORS, state.base);
  const ink = byName(TEXT_COLORS, state.textColor);
  const opts = { color: base.hex, ink: ink.hex, text: state.text || " ", url: previewUrl,
                 font: fontByKey(state.font).css, qr: state.qrOn, upper: true };
  if (state.garment === "cap") {
    document.getElementById("cz-front").innerHTML = Mockup.cap(opts);
    document.getElementById("cz-back").innerHTML = Mockup.cap(opts);
    document.querySelector(".cz-side-btns").style.display = "none";
    showSide(false);
  } else {
    document.getElementById("cz-front").innerHTML = Mockup.tee({ ...opts, side: "front" });
    document.getElementById("cz-back").innerHTML = Mockup.tee({ ...opts, side: "back" });
    document.querySelector(".cz-side-btns").style.display = "flex";
  }

  document.getElementById("base-chip").style.background = base.hex;
  document.getElementById("text-chip").style.background = ink.hex;
  document.getElementById("cz-warn").style.display = contrast(base.hex, ink.hex) < 3 ? "block" : "none";
}

function fillSelect(id, list, selected) {
  const sel = document.getElementById(id);
  sel.innerHTML = "";
  list.forEach((c) => {
    const o = document.createElement("option");
    o.value = o.textContent = c.name;
    if (c.name === selected) o.selected = true;
    sel.appendChild(o);
  });
  return sel;
}

fillSelect("cz-base", BASE_COLORS, state.base).addEventListener("change", (e) => { state.base = e.target.value; render(); });
fillSelect("cz-textcolor", TEXT_COLORS, state.textColor).addEventListener("change", (e) => { state.textColor = e.target.value; render(); });

const fontBox = document.getElementById("font-options");
FONTS.forEach((f) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "font-option" + (f.key === state.font ? " active" : "");
  b.textContent = f.name;
  b.style.fontFamily = f.css;
  b.addEventListener("click", () => {
    fontBox.querySelectorAll(".font-option").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    state.font = f.key;
    render();
  });
  fontBox.appendChild(b);
});

document.querySelectorAll("[data-garment]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-garment]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.garment = btn.dataset.garment;
    render();
  });
});

const textInput = document.getElementById("cz-text");
const countEl = document.getElementById("cz-count");
textInput.addEventListener("input", () => {
  state.text = textInput.value.toUpperCase();
  countEl.textContent = textInput.value.length;
  render();
});

const qrToggle = document.getElementById("qr-toggle");
qrToggle.addEventListener("click", () => {
  state.qrOn = !state.qrOn;
  qrToggle.classList.toggle("on", state.qrOn);
  render();
});

function updatePriceLabel() {
  const el = document.getElementById("cz-price");
  el.dataset.price = state.garment;
  el.textContent = fmtKsh(PRICES[state.garment] ?? PRICE_FALLBACK[state.garment]);
}
document.querySelectorAll("[data-garment]").forEach((btn) => btn.addEventListener("click", updatePriceLabel));
pricesReady.then(updatePriceLabel);

document.getElementById("cz-order").addEventListener("click", () => {
  if (!state.text.trim()) { textInput.focus(); return; }
  openCheckout({
    garment: state.garment,
    base: state.base,
    textColor: state.textColor,
    font: fontByKey(state.font).name,
    text: state.text,
    qr: state.qrOn,
  });
});

textInput.value = state.text;
countEl.textContent = state.text.length;
render();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
