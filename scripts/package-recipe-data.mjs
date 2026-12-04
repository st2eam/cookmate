import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [target] = process.argv.slice(2);
if (!['h5', 'cloudbase'].includes(target)) throw new Error('Expected target: h5 or cloudbase');

const names = ['catalog', 'shopping', 'recipes', 'ingredients'];
const snapshots = await Promise.all(names.map(async (name) =>
  JSON.parse(await readFile(`data/recipes/${name}.json`, 'utf8')),
));
const [catalog, shopping, recipes, ingredients] = snapshots;
const { schemaVersion, source } = catalog;
if (schemaVersion !== 1 || !source.commit || snapshots.some((snapshot) =>
  snapshot.schemaVersion !== schemaVersion || snapshot.source.commit !== source.commit
)) {
  throw new Error('Recipe files must use the same schema and source commit');
}

const details = [...Object.entries(recipes.entries), ...Object.entries(ingredients.entries)];
const detailIds = new Set(details.map(([id]) => id));
const recipeIds = new Set(catalog.recipes.map(({ id }) => id));
if (detailIds.size !== details.length ||
  details.some(([id, entry]) => id !== entry.id || !/^[a-z0-9-]+$/.test(id)) ||
  recipeIds.size !== catalog.recipes.length ||
  Object.keys(recipes.entries).length !== recipeIds.size ||
  Object.keys(shopping.entries).length !== recipeIds.size ||
  [...recipeIds].some((id) => !Object.hasOwn(recipes.entries, id) || !Object.hasOwn(shopping.entries, id))) {
  throw new Error('Recipe and shopping IDs must match the catalog, and detail IDs must be unique');
}

for (const [, entry] of details) {
  const blocks = entry.sections.flatMap(({ blocks }) => blocks);
  const links = [
    ...(entry.titleLinks ?? []),
    ...blocks.flatMap((block) => block.type === 'list'
      ? block.items.flatMap(({ links }) => links ?? [])
      : block.links ?? []),
  ];
  for (const { targetId } of links) {
    if (targetId && !detailIds.has(targetId)) throw new Error(`Unknown detail target: ${targetId}`);
  }
}
for (const uses of Object.values(shopping.entries)) {
  if (uses.some(({ archiveId }) => archiveId && !Object.hasOwn(ingredients.entries, archiveId))) {
    throw new Error('Unknown shopping ingredient archive');
  }
}

const serialized = snapshots.map((snapshot) => JSON.stringify(snapshot));
const revision = createHash('sha256').update(serialized.join('\n')).digest('hex').slice(0, 16);

if (target === 'h5') {
  const root = join('dist/h5/recipe-data/v1', revision);
  await mkdir(join(root, 'entry'), { recursive: true });
  await Promise.all([
    writeFile(join(root, 'catalog.json'), serialized[0]),
    writeFile(join(root, 'shopping.json'), serialized[1]),
    ...details.map(([id, entry]) => writeFile(join(root, 'entry', `${id}.json`), JSON.stringify(entry))),
  ]);
  await writeFile('dist/h5/recipe-data/v1/current.json', JSON.stringify({ revision }));
} else {
  const root = 'dist/cloudbase/recipe-data';
  await mkdir(root, { recursive: true });
  await Promise.all([
    copyFile('server/recipe-data/index.js', join(root, 'index.js')),
    ...names.map((name, index) => writeFile(join(root, `${name}.json`), serialized[index])),
  ]);
}
