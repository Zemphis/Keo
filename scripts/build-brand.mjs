// Generates the web-sized logo and favicon files from the originals in brand/.
// Run after changing a logo: npm run build:brand (outputs are committed).
//
// brand/keo-logo-dark.png   white whiskers/nose, for dark backgrounds
// brand/keo-logo-light.png  black whiskers/nose, for light backgrounds
//
// Uses Playwright's Chromium for image decoding/resizing so no extra image
// library is needed.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const SOURCES = { dark: 'brand/keo-logo-dark.png', light: 'brand/keo-logo-light.png' };
const DARK_BG = '#1e1e1e'; // matches --bg in the dark theme

const browser = await chromium.launch();
const page = await browser.newPage();

/**
 * Runs in the page: crops `src` to its visible pixels (plus padding) and draws it
 * centred on a canvas of the given size. Returns a PNG data URL.
 */
async function render(src, { width, height, square = false, pad = 0.04, background = null, radius = 0 }) {
  return page.evaluate(
    async ({ src, width, height, square, pad, background, radius }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const probe = new OffscreenCanvas(img.width, img.height).getContext('2d');
      probe.drawImage(img, 0, 0);
      const d = probe.getImageData(0, 0, img.width, img.height).data;
      let x0 = img.width,
        y0 = img.height,
        x1 = 0,
        y1 = 0;
      for (let y = 0; y < img.height; y++)
        for (let x = 0; x < img.width; x++)
          if (d[(y * img.width + x) * 4 + 3] > 8) {
            if (x < x0) x0 = x;
            if (y < y0) y0 = y;
            if (x > x1) x1 = x;
            if (y > y1) y1 = y;
          }
      const cw = x1 - x0 + 1;
      const ch = y1 - y0 + 1;
      const outW = width ?? Math.round((height * cw) / ch);
      const outH = height ?? Math.round((width * ch) / cw);
      const canvas = new OffscreenCanvas(square ? Math.max(outW, outH) : outW, square ? Math.max(outW, outH) : outH);
      const ctx = canvas.getContext('2d');
      if (background) {
        ctx.fillStyle = background;
        ctx.beginPath();
        ctx.roundRect(0, 0, canvas.width, canvas.height, radius * canvas.width);
        ctx.fill();
      }
      ctx.imageSmoothingQuality = 'high';
      const scale = Math.min((canvas.width * (1 - 2 * pad)) / cw, (canvas.height * (1 - 2 * pad)) / ch);
      const dw = cw * scale;
      const dh = ch * scale;
      ctx.drawImage(img, x0, y0, cw, ch, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      const blob = await canvas.convertToBlob({ type: 'image/png' });
      return await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.readAsDataURL(blob);
      });
    },
    { src, width, height, square, pad, background, radius },
  );
}

const dataUrl = (path) => `data:image/png;base64,${readFileSync(path).toString('base64')}`;
const toBytes = (url) => Buffer.from(url.split(',')[1], 'base64');

mkdirSync('public/brand', { recursive: true });
const icons = {};
for (const [theme, path] of Object.entries(SOURCES)) {
  const src = dataUrl(path);
  // Wide logo for the header and sign-in page; 480px wide covers 3x screens at 160px.
  writeFileSync(`public/brand/logo-${theme}.png`, toBytes(await render(src, { width: 480, pad: 0.01 })));
  // Square, tightly padded icon for the browser tab.
  icons[theme] = await render(src, { width: 64, square: true, pad: 0.02 });
}

// One SVG favicon that follows the browser's light/dark setting.
writeFileSync(
  'public/favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64">
  <style>
    .dark { display: none }
    @media (prefers-color-scheme: dark) { .light { display: none } .dark { display: inline } }
  </style>
  <image class="light" width="64" height="64" href="${icons.light}" xlink:href="${icons.light}"/>
  <image class="dark" width="64" height="64" href="${icons.dark}" xlink:href="${icons.dark}"/>
</svg>
`,
);
// PNG fallback for browsers without SVG favicons (Safari), and a home-screen icon.
writeFileSync(
  'public/favicon-32.png',
  toBytes(await render(dataUrl(SOURCES.light), { width: 32, square: true, pad: 0.02 })),
);
writeFileSync(
  'public/apple-touch-icon.png',
  toBytes(await render(dataUrl(SOURCES.dark), { width: 180, square: true, pad: 0.12, background: DARK_BG })),
);

// Web app icons (manifest.webmanifest): square tiles for the home screen and app list. The maskable one keeps the logo
// inside the central circle Android may crop the tile to.
for (const [size, pad, name] of [
  [192, 0.12, 'icon-192.png'],
  [512, 0.12, 'icon-512.png'],
  [512, 0.24, 'icon-maskable-512.png'],
]) {
  writeFileSync(
    `public/${name}`,
    toBytes(await render(dataUrl(SOURCES.dark), { width: size, square: true, pad, background: DARK_BG })),
  );
}

// Desktop app icon source (rounded tile, transparent corners). `npx tauri icon src-tauri/app-icon.png` turns it into
// the .ico/.png sizes in src-tauri/icons.
mkdirSync('src-tauri', { recursive: true });
writeFileSync(
  'src-tauri/app-icon.png',
  toBytes(
    await render(dataUrl(SOURCES.dark), { width: 1024, square: true, pad: 0.1, background: DARK_BG, radius: 0.18 }),
  ),
);

await browser.close();
console.log(
  'build-brand: wrote public/brand/logo-{dark,light}.png, favicon.svg, favicon-32.png, apple-touch-icon.png, icon-*.png, src-tauri/app-icon.png',
);
