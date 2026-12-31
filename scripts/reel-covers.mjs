// Makes the small images for /links/ from the Reel covers in the videos project.
// Run: node scripts/reel-covers.mjs ../videos falsifiable [more topics]
// A cover from somewhere else: node scripts/reel-covers.mjs ../videos tellframe=../path/to/cover.jpg
import { mkdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const [dir, ...topics] = process.argv.slice(2);
if (!dir || !topics.length) throw new Error('Usage: node scripts/reel-covers.mjs <videos folder> <topic> [topic...]');
mkdirSync('public/links', { recursive: true });

// Covers are 1080x1920. The top holds a status bar and the bottom is left empty for the apps' own buttons.
const crops = {
  wide: { left: 0, top: 300, width: 1080, height: 520 }, // the headline, for the latest Reel
  tall: { left: 0, top: 290, width: 1080, height: 1300 }, // headline and picture, for the others
};
for (const arg of topics) {
  const [topic, cover = resolve(dir, 'topics', topic, 'out/thumbnail.jpg')] = arg.split('=');
  for (const [name, box] of Object.entries(crops)) {
    const out = `public/links/${topic}-${name}.webp`;
    await sharp(cover).extract(box).resize({ width: name === 'wide' ? 1000 : 400 }).webp({ quality: 80 }).toFile(out);
    console.log(out, `${Math.round(statSync(out).size / 1024)} KB`);
  }
}
