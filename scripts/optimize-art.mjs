// Shrinks the pictures in src/assets/art to the size the game shows them at and saves them as WebP.
// Full-size originals are moved to art-originals/ so nothing is lost. Safe to run again and again.
//   npm run art
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const artDir = join(root, 'src', 'assets', 'art');
const keepDir = join(root, 'art-originals');
const FIGURE_HEIGHT = 720;   // shown at most ~260 px tall, times a phone's 3x pixel density
const SCENE_WIDTH = 1400;    // shown at most 760 px wide, times 2x density, with a little spare for the full view
const kb = n => `${Math.round(n / 1024)} kB`;

let before = 0, after = 0, changed = 0;
for (const file of readdirSync(artDir)) {
  const { name, ext } = parse(file);
  if (!/^\.(png|jpe?g|webp|avif)$/i.test(ext)) continue;
  const src = join(artDir, file);
  // Read the file into memory first: on Windows an open file cannot be moved.
  const data = readFileSync(src);
  const size = data.length;
  const figure = name.startsWith('figure-');
  const meta = await sharp(data).metadata();
  const small = figure ? meta.height <= FIGURE_HEIGHT : meta.width <= SCENE_WIDTH;
  if (ext.toLowerCase() === '.webp' && small) { before += size; after += size; continue; }

  let img = sharp(data);
  // Figures: cut away the empty margin so the figure fills its box, then size by height.
  if (figure) img = sharp(await img.trim({ threshold: 12 }).toBuffer()).resize({ height: FIGURE_HEIGHT, withoutEnlargement: true });
  else img = img.resize({ width: SCENE_WIDTH, withoutEnlargement: true });
  const out = await img.webp(figure ? { quality: 84, alphaQuality: 90, effort: 5 } : { quality: 78, effort: 5 }).toBuffer();

  mkdirSync(keepDir, { recursive: true });
  const kept = join(keepDir, file);
  if (existsSync(kept)) unlinkSync(kept);
  renameSync(src, kept);
  writeFileSync(join(artDir, `${name}.webp`), out);
  before += size; after += out.length; changed++;
  console.log(`${file}: ${kb(size)} -> ${kb(out.length)}`);
}
console.log(changed ? `Optimised ${changed} picture(s). Whole set: ${kb(before)} -> ${kb(after)}. Originals are in art-originals/.` : `Nothing to do. Whole set: ${kb(after)}.`);
