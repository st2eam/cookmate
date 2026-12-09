import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const output = 'dist/h5';
const groups = ['js', 'chunk', 'css'];
const files = ['index.html'];
for (const dir of groups) {
  for (const name of await readdir(join(output, dir)).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  })) {
    if (/\.(?:js|css)$/.test(name)) files.push(`${dir}/${name}`);
  }
}
files.sort();
const hash = createHash('sha256');
for (const path of files) hash.update(path).update(await readFile(join(output, path)));
const worker = await readFile('src/offline-worker.js', 'utf8');
hash.update(worker);
const fingerprint = hash.digest('hex').slice(0, 16);
await writeFile(join(output, 'offline-worker.js'),
  `const build = ${JSON.stringify(fingerprint)};\nconst files = ${JSON.stringify(files)};\n${worker}`);
