import { execFile, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const [target] = process.argv.slice(2);
if (!['h5', 'cloudbase'].includes(target)) throw new Error('Expected target: h5 or cloudbase');

const names = ['catalog', 'shopping', 'recipes', 'ingredients'];
const snapshots = await Promise.all(names.map(async (name) =>
  JSON.parse(await readFile(`data/recipes/${name}.json`, 'utf8')),
));
const [catalog, shopping, recipes, ingredients] = snapshots;
const { schemaVersion, source } = catalog;
if (schemaVersion !== 1 || !/^[a-f0-9]{40}$/.test(source.commit) || snapshots.some((snapshot) =>
  snapshot.schemaVersion !== schemaVersion || snapshot.source.commit !== source.commit
)) {
  throw new Error('Recipe files must use the same schema and source commit');
}

const details = [...Object.entries(recipes.entries), ...Object.entries(ingredients.entries)];
const detailIds = new Set(details.map(([id]) => id));
const mediaPaths = new Set();
const mediaRoot = `recipe-data/v1/media/${source.commit}/`;
// Keep the published path compatible with existing CloudBase snapshots.
const generatedCoverRoot = 'recipe-data/v1/illustrations/';
const generatedCoverSource = 'data/recipes/illustrations';
const generatedCovers = new Map();
const generatedCoverCaption = 'AI 生成示意图';

function validateImage(image) {
  if (!/^images\/[^/\\]+\.(?:png|jpe?g|webp|gif|avif)$/iu.test(image.path) ||
      typeof image.caption !== 'string' || !image.caption.trim()) {
    throw new Error(`Invalid recipe image reference: ${image.path}`);
  }
  mediaPaths.add(image.path);
}

function imageUrl(path, prefix) {
  return `${prefix}${encodeURIComponent(path.slice('images/'.length))}`;
}

function generatedCoverUrl(id, base, { version }) {
  return `${base}${generatedCoverRoot}${id}.webp?v=${version}`;
}

function catalogWithImages(base) {
  return {
    ...catalog,
    recipes: catalog.recipes.map(({ coverPath, ...recipe }) => ({
      ...recipe,
      imageUrl: generatedCoverUrl(recipe.id, base, generatedCovers.get(recipe.id)),
    })),
  };
}

function withImageUrls(entry, base) {
  const generatedCover = generatedCovers.get(entry.id);

  function withUrl(image) {
    const { path, ...metadata } = image;
    return { ...metadata, url: imageUrl(path, `${base}${mediaRoot}`) };
  }

  function withSectionImageUrl(image) {
    if (image.path === generatedCover?.sourceCoverPath) {
      return {
        url: generatedCoverUrl(entry.id, base, generatedCover),
        caption: generatedCoverCaption,
        beforeBlock: image.beforeBlock,
      };
    }
    return withUrl(image);
  }

  const sections = entry.sections.map(({ images, blocks, ...section }) => ({
    ...section,
    ...(images ? { images: images.map(withSectionImageUrl) } : {}),
    blocks: blocks.map((block) => block.type === 'list' ? {
      ...block,
      items: block.items.map(({ images: itemImages, ...item }) => ({
        ...item,
        ...(itemImages ? { images: itemImages.map(withUrl) } : {}),
      })),
    } : block),
  }));
  if (generatedCover && !generatedCover.sourceCoverPath) {
    sections.unshift({
      kind: 'notes', headings: [], blocks: [],
      images: [{ url: generatedCoverUrl(entry.id, base, generatedCover), caption: generatedCoverCaption, beforeBlock: 0 }],
    });
  }
  return { ...entry, sections };
}

async function stageImages() {
  if (!mediaPaths.size) return;
  const output = join('dist/h5', mediaRoot);
  const upstream = 'sources/CookLikeHOC';
  const git = promisify(execFile);
  const canReadGit = spawnSync('git', ['-C', upstream, 'cat-file', '-e', `${source.commit}^{commit}`],
    { stdio: 'ignore' }).status === 0;
  const raw = `https://raw.githubusercontent.com/Gar-b-age/CookLikeHOC/${source.commit}/`;
  await mkdir(output, { recursive: true });

  const paths = [...mediaPaths];
  for (let start = 0; start < paths.length; start += 8) {
    await Promise.all(paths.slice(start, start + 8).map(async (path) => {
      const file = path.slice('images/'.length);
      let contents;
      if (canReadGit) {
        ({ stdout: contents } = await git('git', ['-C', upstream, 'show', `${source.commit}:${path}`],
          { encoding: 'buffer', maxBuffer: 12 * 1024 * 1024 }));
      } else {
        const response = await fetch(`${raw}images/${encodeURIComponent(file)}`, {
          signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok || !/^image\//i.test(response.headers.get('content-type') ?? '')) {
          throw new Error(`Unable to fetch upstream recipe image: ${path} (HTTP ${response.status})`);
        }
        contents = Buffer.from(await response.arrayBuffer());
      }
      await writeFile(join(output, file), contents);
    }));
  }
}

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
  for (const section of entry.sections) {
    for (const image of section.images ?? []) {
      if (!Number.isInteger(image.beforeBlock) || image.beforeBlock < 0 || image.beforeBlock > section.blocks.length) {
        throw new Error(`Invalid image position in ${entry.id}`);
      }
      validateImage(image);
    }
    for (const block of section.blocks) {
      if (block.type !== 'list') continue;
      for (const { images } of block.items) {
        for (const image of images ?? []) validateImage(image);
      }
    }
  }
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
const generatedCoverFiles = new Set(await readdir(generatedCoverSource).catch((error) => {
  if (error.code === 'ENOENT') return [];
  throw error;
}));
for (const { id, name, coverPath } of catalog.recipes) {
  if (coverPath && !recipes.entries[id].sections.some(({ images }) => images?.some(({ path }) => path === coverPath))) {
    throw new Error(`Source cover must belong to its recipe: ${id}`);
  }
  const file = `${id}.webp`;
  if (!generatedCoverFiles.delete(file)) throw new Error(`Missing generated recipe cover: ${name} (${id})`);
  const contents = await readFile(join(generatedCoverSource, file));
  if (contents.length < 16 || contents.toString('ascii', 0, 4) !== 'RIFF' ||
      contents.toString('ascii', 8, 12) !== 'WEBP' || contents.readUInt32LE(4) + 8 !== contents.length) {
    throw new Error(`Invalid WebP generated recipe cover: ${file}`);
  }
  generatedCovers.set(id, {
    file,
    contents,
    sourceCoverPath: coverPath,
    version: createHash('sha256').update(contents).digest('hex').slice(0, 16),
  });
}
if (generatedCoverFiles.size) throw new Error(`Unused generated recipe covers: ${[...generatedCoverFiles].join(', ')}`);
for (const uses of Object.values(shopping.entries)) {
  if (uses.some(({ archiveId }) => archiveId && !Object.hasOwn(ingredients.entries, archiveId))) {
    throw new Error('Unknown shopping ingredient archive');
  }
}

const serialized = snapshots.map((snapshot) => JSON.stringify(snapshot));
const assetVersions = JSON.stringify([...generatedCovers].map(([id, { version }]) => [id, version]));
const revision = createHash('sha256').update([...serialized, assetVersions].join('\n')).digest('hex').slice(0, 16);

if (target === 'h5') {
  const root = join('dist/h5/recipe-data/v1', revision);
  const generatedCoverOutput = join('dist/h5', generatedCoverRoot);
  await Promise.all([
    mkdir(join(root, 'entry'), { recursive: true }),
    mkdir(generatedCoverOutput, { recursive: true }),
    stageImages(),
  ]);
  await Promise.all([
    ...[...generatedCovers.values()].map(({ file, contents }) => writeFile(join(generatedCoverOutput, file), contents)),
    writeFile(join(root, 'catalog.json'), JSON.stringify(catalogWithImages('./'))),
    writeFile(join(root, 'shopping.json'), serialized[1]),
    ...details.map(([id, entry]) => writeFile(join(root, 'entry', `${id}.json`), JSON.stringify(withImageUrls(entry, './')))),
  ]);
  await writeFile('dist/h5/recipe-data/v1/current.json', JSON.stringify({ revision }));
} else {
  const root = 'dist/cloudbase/recipe-data';
  const publicSite = new URL(process.env.COOKMATE_RECIPE_MEDIA_BASE_URL ?? 'https://st2eam.github.io/cookmate/');
  if (publicSite.protocol !== 'https:' || publicSite.search || publicSite.hash || publicSite.username || publicSite.password) {
    throw new Error('COOKMATE_RECIPE_MEDIA_BASE_URL must be a public HTTPS site URL');
  }
  if (!publicSite.pathname.endsWith('/')) publicSite.pathname += '/';

  await mkdir(root, { recursive: true });
  await Promise.all([
    copyFile('server/recipe-data/index.js', join(root, 'index.js')),
    ...names.map((name, index) => {
      const snapshot = snapshots[index];
      if (name === 'catalog') return writeFile(join(root, 'catalog.json'), JSON.stringify(catalogWithImages(publicSite.href)));
      const content = name === 'shopping' ? serialized[index] : JSON.stringify({
        ...snapshot,
        entries: Object.fromEntries(Object.entries(snapshot.entries).map(([id, entry]) =>
          [id, withImageUrls(entry, publicSite.href)])),
      });
      return writeFile(join(root, `${name}.json`), content);
    }),
  ]);
}
