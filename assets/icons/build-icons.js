// Builds the Medusa Heads icon set from the micro-mark SVG.
// Usage: node build-icons.js <source.svg> <outDir>
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const pngToIcoMod = require('png-to-ico');
const pngToIco = pngToIcoMod.default || pngToIcoMod;

// ---- design tokens ----
const MARK = '#F2A766';      // mark colour (unchanged from source)
const BG = '#11191d';        // site --bg, used for the email dark tile
const FAV_BG = '#000000';    // favicon / app icon tile (black-background mark)
const [src, out] = process.argv.slice(2);

const raw = fs.readFileSync(src, 'utf8');
const d = raw.match(/<path[^>]*\sd="([^"]+)"/)[1];

// Clean, square SVG: no C2PA metadata, 772x776 padded to 776x776, centred.
const svg = (pathFill = MARK, bg = null) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 0 776 776"><title>Medusa Heads</title>` +
  (bg ? `<rect x="-2" y="0" width="776" height="776" fill="${bg}"/>` : '') +
  `<path fill="${pathFill}" fill-rule="evenodd" d="${d}"/></svg>`;

fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(path.join(out, 'email'), { recursive: true });
fs.writeFileSync(path.join(out, 'favicon.svg'), svg(MARK, FAV_BG) + '\n');

async function render(size, file, { bg = null, scale = 1 } = {}) {
  const inner = Math.round(size * scale);
  const mark = await sharp(Buffer.from(svg()), { density: Math.max(72, (inner / 776) * 72 * 4) })
    .resize(inner, inner, { kernel: 'lanczos3' })
    .png()
    .toBuffer();
  const off = Math.round((size - inner) / 2);
  const base = sharp({
    create: { width: size, height: size, channels: 4, background: bg || { r: 0, g: 0, b: 0, alpha: 0 } },
  });
  const buf = await base.composite([{ input: mark, top: off, left: off }]).png({ compressionLevel: 9 }).toBuffer();
  if (file) fs.writeFileSync(path.join(out, file), buf);
  return buf;
}

(async () => {
  // Browser tabs: black tile, mark full bleed (matches the black-background source).
  const fav = { bg: FAV_BG };
  await render(16, 'favicon-16x16.png', fav);
  await render(32, 'favicon-32x32.png', fav);
  const ico = await pngToIco([await render(16, null, fav), await render(32, null, fav), await render(48, null, fav)]);
  fs.writeFileSync(path.join(out, 'favicon.ico'), ico);

  // Apple touch icon: black tile; iOS rounds the corners.
  await render(180, 'apple-touch-icon.png', { bg: FAV_BG, scale: 0.8 });

  // Android / PWA "any" icons: black tile.
  await render(192, 'icon-192.png', fav);
  await render(512, 'icon-512.png', fav);
  // Maskable: black background, mark inside the 80% safe zone.
  await render(512, 'icon-maskable-512.png', { bg: FAV_BG, scale: 0.72 });

  // Email footer: PNG only (Gmail/Outlook do not render SVG). Shown at 48px, supplied at 2x and 3x.
  await render(96, 'email/medusa-mark-96.png');
  await render(144, 'email/medusa-mark-144.png');
  await render(96, 'email/medusa-mark-dark-tile-96.png', { bg: BG, scale: 0.78 });

  console.log('done');
})();
