// Things that change often live in THIS file, so updates are one small upload.
// Edit the lists below on GitHub (pencil icon), commit, done.

const BRAND = "Tee Talk";

// Shirt colors shown in the customizer dropdown. name = what you see on orders.
const BASE_COLORS = [
  { name: "White",      hex: "#FFFFFF" },
  { name: "Black",      hex: "#1A1A1A" },
  { name: "Red",        hex: "#B5342B" },
  { name: "Pink",       hex: "#F2B5C4" },
  { name: "Green",      hex: "#3F7550" },
  { name: "Light Blue", hex: "#A8C8E6" },
  { name: "Beige",      hex: "#D8C6A5" },
  { name: "Brown",      hex: "#6B4A34" },
  { name: "Grey",       hex: "#9C9C99" },
];

// Text / thread / print colors.
const TEXT_COLORS = [
  { name: "Black", hex: "#1A1A1A" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Cream", hex: "#F3EBDD" },
  { name: "Red",   hex: "#B5342B" },
  { name: "Green", hex: "#2F5D3A" },
  { name: "Navy",  hex: "#1F3A5F" },
];

const FONTS = [
  { key: "mono",    name: "Typewriter",    css: "'Space Mono', monospace" },
  { key: "script",  name: "Calligraphic",  css: "'Caveat', cursive" },
  { key: "grotesk", name: "Clean Grotesk", css: "'Space Grotesk', sans-serif" },
];

// Shown on the website only. The price actually CHARGED lives in Supabase
// (Table Editor > prices). The site reads it from there; this is just the
// fallback text if that lookup is slow. Keep them the same.
const PRICE_FALLBACK = { tee: 1450, cap: 1450 };

// Hero slider, next to the intro on the home page. Each slide is a tee that
// flips to show its back (hover on a computer, tap on a phone).
//   color / ink  = names from the colour lists above
//   font         = "mono" (Typewriter), "grotesk" (Clean Grotesk) or "script" (Calligraphic)
//   caps         = true to print the text in capitals
// To use a real photo instead: { image: "assets/images/photo.jpg", alt: "...", caption: "..." }
const SLIDES = [
  { color: "Black", ink: "Cream", font: "mono",    caps: true,
    text: "Take me off the market, scan to get to know me", caption: "Meet new people as you walk." },
  { color: "Grey",  ink: "Black", font: "grotesk", caps: false,
    text: "I do some really cool stuff, check it out", caption: "Be a walking billboard for your business." },
  { color: "White", ink: "Black", font: "grotesk", caps: false,
    text: "Want to know who's behind this brand? Scan here.", caption: "Turn every team outing into brand discovery." },
  { color: "Beige", ink: "Black", font: "script",  caps: false,
    text: "I'm bringing cool people together for fun times", caption: "Promote your event as you shop at the grocery store." },
];

// Floating WhatsApp button: the message it starts with.
const WHATSAPP_FAB_MESSAGE = "Hi Tee Talk! I'd like something a bit different (e.g. my own image or design).";
