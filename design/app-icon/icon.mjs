// Andernet Weather — app icon source + renderer.
//
// One parametric SVG drives every platform variant (iOS light/dark/tinted,
// widget, Android legacy + adaptive + themed). Edit the artwork here, then:
//
//   NODE_PATH=$(npm root -g) node design/app-icon/icon.mjs
//
// Needs Playwright with Chromium (`npm i -g playwright && npx playwright install chromium`).

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** @typedef {'light' | 'dark' | 'tinted' | 'mono'} Theme */

const PALETTES = {
  light: {
    sky: ['#2E8BFF', '#3C6CF0', '#5B3FD6'],
    glow: '#9FE3FF',
    sunCore: '#FFF8D6', sunMid: '#FFCF3F', sunEdge: '#FF8A2B',
    ray: '#FFD45C',
    cloudTop: '#FFFFFF', cloudBottom: '#D9E8FF', cloudAlpha: 0.92, shadow: '#0A1A5C',
    drop: ['#B8F1FF', '#38C6FF'],
    stars: 0,
  },
  dark: {
    sky: ['#0F1E46', '#141B3C', '#1E0F38'],
    glow: '#3B4FD9',
    sunCore: '#FFF3C4', sunMid: '#FFB938', sunEdge: '#FF6A1F',
    ray: '#FFB938',
    cloudTop: '#F2F5FF', cloudBottom: '#AEB9E8', cloudAlpha: 0.86, shadow: '#05081F',
    drop: ['#9BE7FF', '#2FA8FF'],
    stars: 0.85,
  },
  // Tinted / monochrome: grayscale artwork the OS recolours.
  tinted: {
    sky: ['#000000', '#000000', '#000000'],
    glow: '#000000',
    sunCore: '#FFFFFF', sunMid: '#D8D8D8', sunEdge: '#9A9A9A',
    ray: '#BDBDBD',
    cloudTop: '#FFFFFF', cloudBottom: '#B5B5B5', cloudAlpha: 0.95, shadow: '#000000',
    drop: ['#E6E6E6', '#9A9A9A'],
    stars: 0,
  },
  mono: {
    sky: ['#000000', '#000000', '#000000'],
    glow: '#000000',
    sunCore: '#FFFFFF', sunMid: '#FFFFFF', sunEdge: '#FFFFFF',
    ray: '#FFFFFF',
    cloudTop: '#FFFFFF', cloudBottom: '#FFFFFF', cloudAlpha: 1, shadow: '#000000',
    drop: ['#FFFFFF', '#FFFFFF'],
    stars: 0,
  },
};

// Cloud silhouette, in 1024-unit artwork space. Circles + a pill are unioned
// via clipPath, so overlapping translucency never shows seams.
const CLOUD = `
  <circle cx="372" cy="598" r="128"/>
  <circle cx="548" cy="520" r="176"/>
  <circle cx="726" cy="612" r="118"/>
  <rect x="214" y="590" width="640" height="170" rx="85"/>`;

const SUN = { cx: 664, cy: 372, r: 150 };

// Artwork bbox is ~214..896 x 110..940; nudge it to the optical centre and
// keep the drops clear of the iOS corner mask.
const FRAME = { dx: -36, dy: -6, scale: 0.9 };

function rays(color) {
  const count = 12;
  const inner = SUN.r + 46;
  const outer = SUN.r + 98;
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const long = i % 2 === 0;
    const r2 = long ? outer : outer - 26;
    const p = (r) => [SUN.cx + Math.cos(a) * r, SUN.cy + Math.sin(a) * r].map((n) => n.toFixed(1));
    const [x1, y1] = p(inner);
    const [x2, y2] = p(r2);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${long ? 26 : 20}" stroke-linecap="round"/>`;
  }).join('');
}

function stars(opacity) {
  if (!opacity) return '';
  const pts = [[150, 170, 7], [270, 300, 4], [360, 130, 5], [140, 420, 4], [470, 230, 3], [900, 150, 5], [920, 820, 4], [110, 860, 5], [840, 260, 3]];
  return `<g fill="#FFFFFF" opacity="${opacity}">${pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
}

function drops([light, deep]) {
  const one = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -46 C 14 -22 30 -4 30 16 A 30 30 0 0 1 -30 16 C -30 -4 -14 -22 0 -46 Z" fill="url(#drop)"/>`;
  return `
  <linearGradient id="drop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></linearGradient>
  ${one(400, 850, 1)}${one(536, 892, 1.08)}${one(672, 850, 1)}`;
}

/**
 * @param {{ theme: Theme, background?: boolean, scale?: number, size?: number }} opts
 *   scale shrinks the artwork about the centre (Android adaptive safe zone).
 */
export function svg({ theme, background = true, scale = 1, size = 1024 }) {
  const c = PALETTES[theme];
  const flat = theme === 'mono';
  const art = `
  <g transform="translate(512 512) scale(${scale * FRAME.scale}) translate(${-512 + FRAME.dx} ${-512 + FRAME.dy})">
    <!-- sun halo -->
    ${flat ? '' : `<circle cx="${SUN.cx}" cy="${SUN.cy}" r="${SUN.r * 2.2}" fill="url(#halo)"/>`}
    <!-- mono has no shading, so carve a gap between sun and cloud to keep them legible -->
    <g mask="url(#${flat ? 'cloudGap' : 'notCloud'})">
      ${rays(c.ray)}
      <circle cx="${SUN.cx}" cy="${SUN.cy}" r="${SUN.r}" fill="url(#sun)"/>
    </g>
    ${flat ? '' : `<ellipse cx="${SUN.cx - 48}" cy="${SUN.cy - 58}" rx="62" ry="38" fill="#FFFFFF" opacity="0.45" transform="rotate(-30 ${SUN.cx - 48} ${SUN.cy - 58})"/>`}

    <!-- cloud shadow -->
    ${flat ? '' : `<g clip-path="url(#cloud)" transform="translate(0 26)" filter="url(#soft)" opacity="0.35"><rect width="1024" height="1024" fill="${c.shadow}"/></g>`}

    <!-- frosted-glass cloud: sky + blurred sun showing through a milky body -->
    <g clip-path="url(#cloud)">
      ${flat ? '' : `<circle cx="${SUN.cx}" cy="${SUN.cy}" r="${SUN.r * 1.15}" fill="${c.sunMid}" filter="url(#frost)" opacity="0.9"/>`}
      <rect width="1024" height="1024" fill="url(#cloudFill)" opacity="${c.cloudAlpha}"/>
      ${flat ? '' : `<ellipse cx="500" cy="420" rx="300" ry="120" fill="url(#sheen)"/>`}
    </g>
    ${drops(c.drop)}
  </g>`;

  const bg = background
    ? `<rect width="1024" height="1024" fill="url(#sky)"/>
       <circle cx="${SUN.cx}" cy="${SUN.cy}" r="620" fill="url(#skyGlow)"/>
       ${stars(c.stars)}`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="${c.sky[0]}"/><stop offset="0.55" stop-color="${c.sky[1]}"/><stop offset="1" stop-color="${c.sky[2]}"/>
    </linearGradient>
    <radialGradient id="skyGlow"><stop offset="0" stop-color="${c.glow}" stop-opacity="0.55"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient>
    <radialGradient id="halo"><stop offset="0.4" stop-color="${c.sunMid}" stop-opacity="0.45"/><stop offset="1" stop-color="${c.sunMid}" stop-opacity="0"/></radialGradient>
    <radialGradient id="sun" cx="0.38" cy="0.35" r="0.75">
      <stop offset="0" stop-color="${c.sunCore}"/><stop offset="0.45" stop-color="${c.sunMid}"/><stop offset="1" stop-color="${c.sunEdge}"/>
    </radialGradient>
    <linearGradient id="cloudFill" x1="0" y1="0.35" x2="0" y2="0.75">
      <stop offset="0" stop-color="${c.cloudTop}"/><stop offset="1" stop-color="${c.cloudBottom}"/>
    </linearGradient>
    <radialGradient id="sheen"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.7"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
    <clipPath id="cloud">${CLOUD}</clipPath>
    <mask id="notCloud" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><g fill="#000000">${CLOUD}</g></mask>
    <mask id="cloudGap" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><g fill="#000000" stroke="#000000" stroke-width="56">${CLOUD}</g></mask>
    <filter id="frost" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="46"/></filter>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter>
  </defs>
  ${bg}
  ${art}
</svg>`;
}

// ---------------------------------------------------------------- outputs --

const IOS_SETS = ['weather/Assets.xcassets/AppIcon.appiconset', 'Andernet Weather Widget/Assets.xcassets/AppIcon.appiconset'];

const ANDROID_DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

/** @returns {Array<{ path: string, size: number, opts: Parameters<typeof svg>[0], round?: boolean, rounded?: boolean }>} */
function jobs() {
  const out = [];
  for (const set of IOS_SETS) {
    out.push({ path: join(set, 'AppIcon.png'), size: 1024, opts: { theme: 'light' } });
    out.push({ path: join(set, 'AppIcon-Dark.png'), size: 1024, opts: { theme: 'dark' } });
    out.push({ path: join(set, 'AppIcon-Tinted.png'), size: 1024, opts: { theme: 'tinted' } });
  }
  const res = 'android-app/app/src/main/res';
  for (const [d, k] of Object.entries(ANDROID_DENSITIES)) {
    const legacy = Math.round(48 * k);
    const adaptive = Math.round(108 * k);
    // Legacy (pre-26 launchers / fallbacks): artwork slightly inset on a rounded square / circle.
    out.push({ path: `${res}/mipmap-${d}/ic_launcher.png`, size: legacy, opts: { theme: 'light' }, rounded: true });
    out.push({ path: `${res}/mipmap-${d}/ic_launcher_round.png`, size: legacy, opts: { theme: 'light' }, round: true });
    // Adaptive layers: 108dp canvas, launcher masks to the inner ~72dp.
    out.push({ path: `${res}/mipmap-${d}/ic_launcher_background.png`, size: adaptive, opts: { theme: 'light', scale: 0 } });
    out.push({ path: `${res}/mipmap-${d}/ic_launcher_foreground.png`, size: adaptive, opts: { theme: 'light', background: false, scale: 0.6 } });
    out.push({ path: `${res}/mipmap-${d}/ic_launcher_monochrome.png`, size: adaptive, opts: { theme: 'mono', background: false, scale: 0.6 } });
  }
  out.push({ path: 'design/app-icon/preview-light.png', size: 1024, opts: { theme: 'light' } });
  out.push({ path: 'design/app-icon/preview-dark.png', size: 1024, opts: { theme: 'dark' } });
  out.push({ path: 'design/app-icon/preview-tinted.png', size: 1024, opts: { theme: 'tinted' } });
  return out;
}

function page(job) {
  const radius = job.round ? '50%' : job.rounded ? '18%' : '0';
  return `<!doctype html><html><body style="margin:0;background:transparent">
    <div style="width:${job.size}px;height:${job.size}px;border-radius:${radius};overflow:hidden">${svg({ ...job.opts, size: job.size })}</div>
  </body></html>`;
}

async function main() {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ deviceScaleFactor: 1 });
  const tab = await ctx.newPage();
  for (const job of jobs()) {
    await tab.setViewportSize({ width: job.size, height: job.size });
    await tab.setContent(page(job));
    const file = join(repoRoot, job.path);
    mkdirSync(dirname(file), { recursive: true });
    // iOS rejects icons with alpha; everything with a full-bleed background is opaque.
    const transparent = job.opts.background === false || job.round || job.rounded;
    await tab.screenshot({ path: file, omitBackground: transparent, clip: { x: 0, y: 0, width: job.size, height: job.size } });
    console.log('wrote', job.path);
  }
  writeFileSync(join(repoRoot, 'design/app-icon/icon-light.svg'), svg({ theme: 'light' }));
  writeFileSync(join(repoRoot, 'design/app-icon/icon-dark.svg'), svg({ theme: 'dark' }));
  await browser.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
