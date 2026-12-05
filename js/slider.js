// Home page hero slider. Slides are listed in js/shop-config.js (SLIDES).
// Each tee flips to its back on hover (computer) or tap (phone).
// Needs: shop-config.js, site-config.js, vendor/qrcode.js, qr-render.js, mockups.js
(function () {
  const root = document.getElementById("hero-slider");
  if (!root || !Array.isArray(SLIDES) || SLIDES.length === 0) return;

  const hexOf = (list, name, fallback) => (list.find((c) => c.name === name) || { hex: fallback }).hex;
  const fontCss = (key) => (FONTS.find((f) => f.key === key) || FONTS[0]).css;
  const qrUrl = typeof SITE_URL !== "undefined" ? SITE_URL : location.origin;

  function flipCard(front, back, label) {
    const card = document.createElement("div");
    card.className = "flip-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", label + ". Tap to see the back.");
    card.innerHTML = `<div class="flip-inner"><div class="face front">${front}</div><div class="face back">${back}</div></div>`;
    const toggle = () => card.classList.toggle("flipped");
    card.addEventListener("click", toggle);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    return card;
  }

  const redraw = [];
  const track = document.createElement("div");
  track.className = "slider-track";
  SLIDES.forEach((s, i) => {
    const slide = document.createElement("div");
    slide.className = "slide" + (i === 0 ? " active" : "");
    if (s.image) {
      const img = document.createElement("img");
      img.src = s.image; img.alt = s.alt || "Tee Talk shirt"; img.loading = i === 0 ? "eager" : "lazy";
      const wrap = document.createElement("div"); wrap.className = "slide-photo"; wrap.appendChild(img);
      slide.appendChild(wrap);
    } else {
      const opts = {
        color: hexOf(BASE_COLORS, s.color, "#FFFFFF"),
        ink: hexOf(TEXT_COLORS, s.ink, "#1A1A1A"),
        text: s.text || "",
        url: qrUrl,
        font: fontCss(s.font),
        upper: !!s.caps,
      };
      const card = flipCard(Mockup.tee({ ...opts, side: "front" }), Mockup.tee({ ...opts, side: "back" }), `${s.color} tee: ${s.text}`);
      redraw.push(() => {
        card.querySelector(".face.front").innerHTML = Mockup.tee({ ...opts, side: "front" });
        card.querySelector(".face.back").innerHTML = Mockup.tee({ ...opts, side: "back" });
      });
      slide.appendChild(card);
    }
    if (s.caption) {
      const cap = document.createElement("p");
      cap.className = "slide-caption";
      cap.textContent = s.caption;
      slide.appendChild(cap);
    }
    track.appendChild(slide);
  });
  root.appendChild(track);

  const hint = document.createElement("div");
  hint.className = "flip-hint";
  hint.textContent = window.matchMedia && window.matchMedia("(hover: hover)").matches ? "↻ hover to see the back" : "↻ tap to flip";
  root.appendChild(hint);

  const dots = document.createElement("div");
  dots.className = "slider-dots";
  SLIDES.forEach((_, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", "Show slide " + (i + 1));
    if (i === 0) b.classList.add("active");
    b.addEventListener("click", (e) => { e.stopPropagation(); go(i); restart(); });
    dots.appendChild(b);
  });
  root.appendChild(dots);

  let index = 0, timer = null;
  const slides = track.children;
  function go(i) {
    slides[index].classList.remove("active"); dots.children[index].classList.remove("active");
    const card = slides[index].querySelector(".flip-card"); if (card) card.classList.remove("flipped");
    index = (i + slides.length) % slides.length;
    slides[index].classList.add("active"); dots.children[index].classList.add("active");
  }
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function restart(delay = 5000) {
    clearInterval(timer);
    if (!calm && slides.length > 1) timer = setInterval(() => go(index + 1), delay);
  }
  root.addEventListener("mouseenter", () => clearInterval(timer));
  root.addEventListener("mouseleave", () => restart());
  root.addEventListener("click", () => restart(8000)); // a tap to flip gives people time to look

  // Swipe on phones
  let x0 = null;
  root.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); restart(); }
  });
  restart();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => redraw.forEach((f) => f()));
})();
