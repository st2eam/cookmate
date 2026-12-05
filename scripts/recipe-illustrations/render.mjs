import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { savory } from './savory.mjs';
import { staplesAndDrinks } from './staples-drinks.mjs';

const [browser] = process.argv.slice(2);
if (!browser) throw new Error('Pass the path to a local Chromium-based browser (Chrome or Edge).');
const root = new URL('../../', import.meta.url);
const directory = fileURLToPath(new URL('data/recipes/illustrations/', root));
const { recipes } = JSON.parse(await readFile(new URL('data/recipes/catalog.json', root), 'utf8'));
const missing = new Set(recipes.filter(({ coverPath }) => !coverPath).map(({ id }) => id));
const compositions = [...Object.entries(savory), ...Object.entries(staplesAndDrinks)];
for (const [id] of compositions) {
  if (!missing.delete(id)) throw new Error(`Unused or duplicate illustration composition: ${id}`);
}
if (missing.size) throw new Error(`Missing illustration compositions: ${[...missing].join(', ')}`);
if (compositions.length === 0) process.exit(0);

const work = await mkdtemp(join(tmpdir(), 'cookmate-art-'));
try {
  const page = join(work, 'render.html');
  const art = await readFile(new URL('art.mjs', import.meta.url), 'utf8');
  const specs = JSON.stringify(compositions).replaceAll('<', '\\u003c');
  await writeFile(page, `<!doctype html><meta charset="utf-8"><pre id="result"></pre>
    <script type="module">
    ${art}
    const result = document.getElementById('result');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 480;
      const assets = ${specs}.map(([id, spec]) => {
        drawRecipe(canvas, id, spec);
        const data = canvas.toDataURL('image/webp', .82);
        if (!data.startsWith('data:image/webp;base64,')) throw new Error('Browser did not encode WebP');
        return data.split(',')[1];
      });
      result.textContent = JSON.stringify(assets);
    } catch (error) {
      result.textContent = String(error);
    }
    </script>`);
  const { stdout } = await promisify(execFile)(browser, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--user-data-dir=${join(work, 'profile')}`, '--dump-dom', pathToFileURL(page).href,
  ], { maxBuffer: 32 * 1024 * 1024, timeout: 60_000 });
  const payload = stdout.match(/<pre id="result">([^<]*)<\/pre>/u)?.[1];
  if (!payload?.startsWith('[')) throw new Error(payload || 'Browser produced no illustration output');
  const assets = JSON.parse(payload);
  if (assets.length !== compositions.length) throw new Error('Browser did not render every composition');
  const images = assets.map((data) => Buffer.from(data, 'base64'));
  if (images.some((image) => image.toString('ascii', 8, 12) !== 'WEBP')) throw new Error('Invalid render output');
  await mkdir(directory, { recursive: true });
  await Promise.all(compositions.map(([id], index) => writeFile(join(directory, `${id}.webp`), images[index])));
  console.log(`Rendered ${compositions.length} recipe illustrations (${Math.round(images.reduce((sum, image) => sum + image.length, 0) / 1024)} KiB).`);
} finally {
  await rm(work, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
}
