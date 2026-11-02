import sharp from "sharp";

const svg = `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1e3a8a" />
      <stop offset="100%" stop-color="#0f172a" />
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)" />
  <rect x="72" y="88" width="168" height="50" rx="8" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.25" />
  <text x="156" y="122" text-anchor="middle" font-family="Liberation Sans, Arial, sans-serif" font-size="26" font-weight="700" fill="#ffffff">KBBI VI</text>
  <text x="72" y="250" font-family="Liberation Sans, Arial, sans-serif" font-size="74" font-weight="700" fill="#ffffff">Kamus Besar</text>
  <text x="72" y="340" font-family="Liberation Sans, Arial, sans-serif" font-size="74" font-weight="700" fill="#ffffff">Bahasa Indonesia</text>
  <text x="72" y="410" font-family="Liberation Sans, Arial, sans-serif" font-size="34" fill="#c7d2fe">Edisi Keenam · 194.000+ entri</text>
  <text x="72" y="500" font-family="Liberation Sans, Arial, sans-serif" font-size="24" fill="#93c5fd">Arti kata, ejaan baku, etimologi, morfologi, dan rima</text>
  <rect x="72" y="554" width="1056" height="2" fill="#ffffff" fill-opacity="0.18" />
  <text x="72" y="596" font-family="Liberation Sans, Arial, sans-serif" font-size="24" fill="#bfdbfe">kamusdaring.web.id</text>
</svg>
`;

await sharp(Buffer.from(svg)).png().toFile("public/og.png");
console.log("Wrote public/og.png");
