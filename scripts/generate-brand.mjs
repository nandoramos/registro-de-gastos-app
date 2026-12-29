// Vector masters: original path reconstruction of the approved Biyuya reference.
// Run from the repository root: node scripts/generate-brand.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp'; // Installed by Next.js; rasterization only, never served at runtime.
const dir = 'public/brand';
await mkdir(dir, { recursive: true });
const colors = { primary: '#176B87', accent: '#FFB454', dark: '#102C3C', light: '#F0F8FA' };
// Contours traced from the approved reference, including original letter spacing.
const { default: master } = await import('./brand-paths.json', { with: { type: 'json' } });
const path = (name, fill) => `<path fill="${fill}" fill-rule="evenodd" d="${master.paths[name]}"/>`;
const wallet = (body, card, clasp) => path('cardBack', card) + path('cardFront', card) + path('body', body) + path('accent', clasp) + (clasp === colors.accent ? `<circle cx="134" cy="156" r="9" fill="${colors.light}"/>` : '');
// The accent contour includes the i dot: clip it out for standalone wallet exports.
const mark = (body, card, clasp) => `<svg width="208" height="245" viewBox="0 0 208 245" overflow="hidden">${wallet(body, card, clasp)}</svg>`;
const lettering = (ink) => path('word', ink);
const svg = (w, h, content) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}\n</svg>\n`;
for (const [name, body, ink, mono] of [
  ['light', colors.primary, colors.dark, false],
  ['dark', colors.light, colors.light, false],
  ['monochrome', colors.dark, colors.dark, true],
  ['monochrome-light', colors.light, colors.light, true],
]) {
 const symbol = mark(body, mono ? body : colors.accent, mono ? body : colors.accent);
 await writeFile(`${dir}/isotype-${name}.svg`, svg(208, 245, symbol));
 await writeFile(`${dir}/logo-${name}.svg`, svg(680, 245, wallet(body, mono ? body : colors.accent, mono ? body : colors.accent) + lettering(ink)));
}
const app = svg(512, 512, `<path fill="${colors.dark}" d="M0 0H512V512H0Z"/><g transform="translate(128 104) scale(1.2)">${mark(colors.light, colors.accent, colors.accent)}</g>`);
await writeFile(`${dir}/app-icon.svg`, app);
for (const size of [192, 512, 180]) {
 await sharp(Buffer.from(app)).resize(size, size).png().toFile(`${dir}/${size === 180 ? 'apple-touch-icon' : `icon-${size}`}.png`);
}
// Pixel-friendly favicon: solid background, two cards and a larger clasp at 16px.
const favicon = svg(32, 32, `<rect width="32" height="32" rx="7" fill="${colors.dark}"/><path fill="${colors.accent}" d="M7 9L20 4L22 8L8 11Z M8 11L24 8L25 12Z"/><path fill="${colors.light}" d="M9 12H23Q26 12 26 15V17H21Q16 17 16 21Q16 25 21 25H26Q26 28 23 28H9Q6 28 6 25V15Q6 12 9 12Z"/><rect x="19" y="19" width="9" height="4" rx="2" fill="${colors.accent}"/>`);
await writeFile(`${dir}/favicon.svg`, favicon);
const images = await Promise.all([16, 32, 48].map(size => sharp(Buffer.from(favicon)).resize(size, size).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * images.length);
header.writeUInt16LE(1, 2); header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach((data, i) => { const pos = 6 + 16 * i; header[pos] = header[pos + 1] = [16, 32, 48][i]; header.writeUInt16LE(1, pos + 4); header.writeUInt16LE(32, pos + 6); header.writeUInt32LE(data.length, pos + 8); header.writeUInt32LE(offset, pos + 12); offset += data.length; });
await writeFile('src/app/favicon.ico', Buffer.concat([header, ...images]));
