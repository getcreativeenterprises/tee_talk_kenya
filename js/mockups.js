// Draws tee and cap mockups as SVG with shading, fabric grain and a real QR code.
// Needs qr-render.js (buildQr). Used by the home-page slider.
const Mockup = (() => {
  let uid = 0;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function lum(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function shade(hex, amt) { // amt -1..1 : darker..lighter
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const out = c.map((v) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt));
    return "#" + out.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
  }
  // Measures text with the real font, so lines never run into the QR code.
  const ctx = (typeof document !== "undefined") ? document.createElement("canvas").getContext("2d") : null;
  function measure(str, fs, font, weight) {
    if (!ctx) return str.length * fs * 0.62;
    ctx.font = `${weight} ${fs}px ${font}`;
    return ctx.measureText(str).width;
  }
  function fitLines(text, maxW, fs, font, weight, maxLines) {
    let size = fs;
    for (let tries = 0; tries < 16; tries++) {
      const lines = []; let cur = ""; let tooWide = false;
      String(text).split(/\s+/).filter(Boolean).forEach((w) => {
        const test = cur ? cur + " " + w : w;
        if (measure(test, size, font, weight) > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
        if (measure(cur, size, font, weight) > maxW) tooWide = true;
      });
      if (cur) lines.push(cur);
      if (lines.length <= maxLines && !tooWide) return { lines, size };
      size *= 0.9;
    }
    return { lines: wrap(text, 14), size };
  }
  function wrap(text, max) {
    const lines = []; let cur = "";
    String(text).split(/\s+/).forEach((w) => {
      if ((cur + " " + w).trim().length > max) { if (cur) lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 4);
  }

  // QR as one path, placed at (x,y) with size s. Light "patch" behind it like a printed DTF square.
  function qrGroup(url, x, y, s, ink, patch) {
    const q = buildQr(url);
    const n = q.modules, cell = s / n;
    // Drawn in whole-module units, then scaled as one piece, with each row's dark runs
    // merged, so squares stay even at any size (phone cameras need even squares).
    let d = "";
    for (let r = 0; r < n; r++) {
      let c = 0;
      while (c < n) {
        if (!q.isDark(r, c)) { c++; continue; }
        let len = 0; while (c + len < n && q.isDark(r, c + len)) len++;
        d += `M${c} ${r}h${len}v1.02h-${len}z`;
        c += len;
      }
    }
    const pad = 2; // quiet zone in modules
    return `<g transform="translate(${x} ${y}) scale(${cell.toFixed(4)})">` +
      (patch ? `<rect x="${-pad}" y="${-pad}" width="${n + 2 * pad}" height="${n + 2 * pad}" rx="0.8" fill="${patch}"/>` : "") +
      `<path d="${d}" fill="${ink}"/></g>`;
  }

  function defs(id, fill) {
    return `<defs>
      <filter id="grain${id}" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/>
        <feColorMatrix in="n" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.10"/></feComponentTransfer>
        <feComposite in2="SourceGraphic" operator="in"/>
      </filter>
      <filter id="soft${id}"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="shadow${id}" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
      <linearGradient id="side${id}" x1="0" x2="1">
        <stop offset="0" stop-color="#000" stop-opacity="0.22"/>
        <stop offset="0.18" stop-color="#000" stop-opacity="0"/>
        <stop offset="0.55" stop-color="#fff" stop-opacity="${lum(fill) < 0.2 ? 0.07 : 0.10}"/>
        <stop offset="0.85" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity="0.24"/>
      </linearGradient>
      <linearGradient id="top${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="${lum(fill) < 0.2 ? 0.06 : 0.12}"/>
        <stop offset="0.4" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity="0.12"/>
      </linearGradient>
    </defs>`;
  }

  // Tee in a 400 x 480 box. side: "front" | "back"
  function tee({ color, ink, text, url, side = "front", font = "'Space Mono', monospace", qr: showQr = true, upper = true }) {
    const id = ++uid;
    const fill = color, dark = lum(fill) < 0.25;
    const seam = dark ? shade(fill, 0.22) : shade(fill, -0.18);
    const body = "M128 46 C150 40 168 36 172 34 C182 52 218 52 228 34 C232 36 250 40 272 46 L346 78 C356 82 362 90 364 100 L384 176 C386 184 381 191 373 193 L320 206 L316 196 L314 430 C314 440 306 446 296 446 L104 446 C94 446 86 440 86 430 L84 196 L80 206 L27 193 C19 191 14 184 16 176 L36 100 C38 90 44 82 54 78 Z";
    const neckFront = "M172 34 C180 70 220 70 228 34";
    const neckBack = "M172 34 C184 46 216 46 228 34";
    const neck = side === "front" ? neckFront : neckBack;

    // Chest print: text block + QR beside it. Back print is the same layout, a bit larger.
    const big = side === "back";
    const script = /Caveat/.test(font);
    const weight = script ? 600 : 700;
    const shown = upper ? String(text).toUpperCase() : String(text);
    const qs = showQr ? (big ? 62 : 44) : 0;  // QR size in px (relative to a ~400px shirt)
    const blockW = showQr ? (big ? 128 : 100) : (big ? 170 : 140);
    const gap = showQr ? 12 : 0;
    const totalW = blockW + gap + qs;
    const x0 = 200 - totalW / 2;
    const yTop = big ? 112 : 128;
    const fit = fitLines(shown, blockW, (big ? 13 : 10.5) * (script ? 1.45 : 1), font, weight, 5);
    const lines = fit.lines, fs = fit.size, lh = fs * (script ? 1.05 : 1.3);
    const textH = lines.length * lh;
    const ty = yTop + Math.max(0, ((showQr ? qs : 40) - textH) / 2) + fs * 0.85;
    const textSvg = lines.map((l, i) =>
      `<text x="${showQr ? x0 : 200}" y="${(ty + i * lh).toFixed(1)}" text-anchor="${showQr ? "start" : "middle"}" font-family="${esc(font)}" font-size="${fs.toFixed(1)}" font-weight="${weight}" fill="${ink}" letter-spacing="${script ? 0 : 0.3}">${esc(l)}</text>`).join("");
    const qr = showQr ? qrGroup(url, x0 + blockW + gap, yTop, qs, dark ? "#111" : ink, dark ? "#F3EBDD" : null) : "";

    return `<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(side)} of tee: ${esc(text)}">
      ${defs(id, fill)}
      <ellipse cx="200" cy="458" rx="150" ry="12" fill="#000" opacity="0.18" filter="url(#shadow${id})"/>
      <path d="${body}" fill="${fill}"/>
      <path d="${body}" fill="${fill}" filter="url(#grain${id})"/>
      <path d="${body}" fill="url(#side${id})"/>
      <path d="${body}" fill="url(#top${id})"/>
      <g opacity="${dark ? 0.32 : 0.11}" fill="none" stroke="#000" stroke-linecap="round" filter="url(#soft${id})">
        <path d="M120 250 C140 300 130 360 140 420" stroke-width="10"/>
        <path d="M282 240 C266 300 276 360 262 420" stroke-width="10"/>
        <path d="M96 205 C120 214 132 226 140 250" stroke-width="7"/>
      </g>
      <path d="${neck}" fill="none" stroke="${seam}" stroke-width="7" stroke-linecap="round"/>
      <path d="${neck}" fill="none" stroke="${dark ? shade(fill, 0.35) : shade(fill, -0.3)}" stroke-width="1" stroke-dasharray="2 2" transform="translate(0 5)"/>
      <path d="M84 196 L80 206 M316 196 L320 206" stroke="${seam}" stroke-width="2"/>
      <path d="M86 432 L314 432" stroke="${seam}" stroke-width="1.2" stroke-dasharray="3 2.5" opacity="0.8"/>
      <path d="M28 186 L80 198 M372 186 L320 198" stroke="${seam}" stroke-width="1.2" stroke-dasharray="3 2.5" opacity="0.8"/>
      <g opacity="0.94">${textSvg}${qr}</g>
      <path d="${body}" fill="none" stroke="${dark ? shade(fill, 0.12) : shade(fill, -0.12)}" stroke-width="1.5"/>
    </svg>`;
  }

  // Cap, front view, in a 400 x 480 box (same box as the tee so slides line up).
  function cap({ color, ink, text, url, font = "'Caveat', cursive", qr: showQr = true, upper = false }) {
    const id = ++uid;
    const fill = color, dark = lum(fill) < 0.25;
    const seam = dark ? shade(fill, 0.22) : shade(fill, -0.18);
    const crown = "M58 300 C58 196 128 146 200 146 C272 146 342 196 342 300 Z";
    const brim = "M58 298 C120 284 280 284 342 298 C372 318 372 352 330 368 C260 350 140 350 70 368 C28 352 28 318 58 298 Z";
    const qs = showQr ? 42 : 0, blockW = showQr ? 140 : 190, gap = showQr ? 10 : 0;
    const x0 = 200 - (blockW + gap + qs) / 2, yTop = 206;
    const fit = fitLines(upper ? String(text).toUpperCase() : text, blockW, 15.5, font, 600, 3);
    const lines = fit.lines, fs = fit.size, lh = fs * 1.05;
    const ty = yTop + Math.max(0, ((showQr ? qs : 30) - lines.length * lh) / 2) + fs * 0.85;
    const textSvg = lines.map((l, i) =>
      `<text x="${showQr ? x0 : 200}" y="${(ty + i * lh).toFixed(1)}" text-anchor="${showQr ? "start" : "middle"}" font-family="${esc(font)}" font-size="${fs.toFixed(1)}" font-weight="600" fill="${ink}">${esc(l)}</text>`).join("");
    const qr = showQr ? qrGroup(url, x0 + blockW + gap, yTop, qs, ink, null) : "";
    return `<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cap: ${esc(text)}">
      ${defs(id, fill)}
      <ellipse cx="200" cy="384" rx="170" ry="12" fill="#000" opacity="0.18" filter="url(#shadow${id})"/>
      <path d="${crown}" fill="${fill}"/>
      <path d="${crown}" fill="${fill}" filter="url(#grain${id})"/>
      <path d="${crown}" fill="url(#side${id})"/>
      <path d="${crown}" fill="url(#top${id})"/>
      <path d="M200 146 L200 296 M132 166 C116 210 112 256 114 296 M268 166 C284 210 288 256 286 296" stroke="${seam}" stroke-width="1.4" fill="none" opacity="0.7"/>
      <circle cx="200" cy="147" r="7" fill="${seam}"/>
      <path d="${brim}" fill="${shade(fill, dark ? 0.05 : -0.06)}"/>
      <path d="${brim}" fill="${fill}" filter="url(#grain${id})" opacity="0.8"/>
      <path d="M62 306 C110 294 290 294 338 306" stroke="${seam}" stroke-width="1.2" stroke-dasharray="3 2.5" fill="none"/>
      <path d="M70 300 C130 288 270 288 330 300" stroke="#000" stroke-opacity="0.18" stroke-width="5" fill="none" filter="url(#soft${id})"/>
      <g opacity="0.93">${textSvg}${qr}</g>
    </svg>`;
  }

  return { tee, cap };
})();
