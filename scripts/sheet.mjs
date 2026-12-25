/**
 * Packs the posters and logos that hang in the islands into one small picture for phones, so a phone fetches one file
 * and not sixty. Run it again after adding or changing a picture in public/prints or public/logos:
 *   npm i --no-save sharp && node scripts/sheet.mjs
 * A picture that is not on the sheet still works: it is fetched on its own.
 */
import { readdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const root = new URL('../public/', import.meta.url).pathname,
  WIDTH = 1024,
  files = [
    ...readdirSync(root + 'prints')
      .filter((f) => f.endsWith('-s.webp'))
      .map((f) => ['prints/' + f, 128]),
    ...readdirSync(root + 'logos').map((f) => ['logos/' + f, 88]),
  ],
  spots = {},
  parts = [];
let x = 0,
  y = 0,
  row = 0;
for (const [f, size] of files) {
  const { data, info } = await sharp(root + f, { density: 200 })
    .resize(size, size, { fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  if (x + info.width > WIDTH) {
    x = 0;
    y += row;
    row = 0;
  }
  spots[f] = [x, y, info.width, info.height];
  parts.push({ input: data, left: x, top: y });
  x += info.width;
  row = Math.max(row, info.height);
}
const picture = await sharp({ create: { width: WIDTH, height: y + row, channels: 4, background: '#0000' } })
  .composite(parts)
  .webp({ quality: 78, alphaQuality: 80, effort: 6 })
  .toFile(root + 'signs.webp');
writeFileSync(new URL('../src/world/sheet.json', import.meta.url), JSON.stringify(spots) + '\n');
console.log(`${files.length} pictures, ${Math.round(picture.size / 1024)} KB`);
