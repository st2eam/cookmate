import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDocument } from './parse.mjs';
import { buildShoppingIndex } from './shopping.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const checkout = process.argv[2] ? resolve(process.argv[2]) : resolve(root, 'sources/CookLikeHOC');
const repository = 'https://github.com/Gar-b-age/CookLikeHOC';
const categories = new Map([
  ['炒菜', 'stir-fried'], ['蒸菜', 'steamed'], ['炖菜', 'stewed'], ['砂锅菜', 'clay-pot'],
  ['汤', 'soup'], ['卤菜', 'braised'], ['烫菜', 'blanched'], ['凉拌', 'cold-dishes'],
  ['煮锅', 'hot-pot'], ['烤类', 'roasted'], ['炸品', 'fried'], ['主食', 'staples'],
  ['早餐', 'breakfast'], ['饮品', 'drinks'], ['配料', 'ingredients'],
]);
const unheadedIngredients = new Set(['早餐/茶叶蛋.md', '早餐/饭团.md']);

function git(...args) {
  return execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' });
}

function makeId(categoryId, sourcePath) {
  const hash = createHash('sha256').update(sourcePath).digest('hex').slice(0, 16);
  return `${categoryId}-${hash}`;
}

function ingredientNames(sections) {
  const names = sections.filter(({ kind }) => kind === 'ingredients' || kind === 'varieties')
    .flatMap(({ blocks }) => blocks.flatMap((block) => {
      if (block.type === 'list') return block.items.map(({ text }) => text);
      return block.type === 'text' ? [block.text] : [];
    }));
  return [...new Set(names.filter(Boolean))];
}

async function writeJson(relativePath, data) {
  const path = resolve(root, relativePath);
  const stagingPath = `${path}.${randomUUID()}.tmp`;
  await mkdir(dirname(path), { recursive: true });
  try {
    await writeFile(stagingPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    await rename(stagingPath, path);
  } finally {
    await rm(stagingPath, { force: true });
  }
}

const commit = git('rev-parse', 'HEAD').trim();
if (git('status', '--porcelain', '--untracked-files=no').trim()) {
  throw new Error('Upstream checkout has tracked changes. Import from a clean snapshot.');
}

const trackedPaths = new Set(git('ls-tree', '-r', '--name-only', '-z', commit).split('\0').filter(Boolean)
  .map((path) => path.normalize('NFC')));
const recordsByPath = new Map();
const counts = new Map();
for (const sourcePath of [...trackedPaths].sort()) {
  const [directory, file, ...nested] = sourcePath.split('/');
  if (!file?.endsWith('.md') || file === 'README.md' || nested.length || /^\.?[a-z]/iu.test(directory)) continue;
  const categoryId = categories.get(directory);
  if (!categoryId) throw new Error(`Add a category mapping for ${directory}`);
  const type = categoryId === 'ingredients' ? 'ingredient' : 'recipe';
  recordsByPath.set(sourcePath, { id: makeId(categoryId, sourcePath), categoryId, type });
  counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
}
if (!recordsByPath.size) throw new Error('No CookLikeHOC documents were found.');
if (new Set([...recordsByPath.values()].map(({ id }) => id)).size !== recordsByPath.size) {
  throw new Error('Duplicate recipe ID generated.');
}

const catalog = [];
const details = {};
const ingredients = {};
const issues = [];
const entriesWithoutMethod = [];
for (const [path, record] of recordsByPath) {
  const body = await readFile(resolve(checkout, path), 'utf8');
  const parsed = parseDocument(body, path, recordsByPath, trackedPaths);
  const { name, titleLinks, sections, media } = parsed;
  issues.push(...parsed.issues.map((issue) => ({ path, ...issue })));

  if (unheadedIngredients.has(path) && sections[0]?.headings.length === 0) {
    sections[0].kind = 'ingredients';
  }
  const filename = posix.basename(path, '.md');
  const aliases = filename === name ? [] : [filename];
  const entry = {
    ...record, name, aliases, titleLinks, sections,
    ...(media.length ? { sourceMedia: media } : {}),
    source: { path, url: `${repository}/blob/${commit}/${path.split('/').map(encodeURIComponent).join('/')}` },
  };
  if (record.type === 'ingredient') {
    entry.componentsStatus = sections.some(({ kind }) => kind === 'components') ? 'partially-documented' : 'undisclosed';
    ingredients[record.id] = entry;
    continue;
  }

  const hasMethod = sections.some(({ kind }) => kind === 'method');
  const names = ingredientNames(sections);
  if (!hasMethod) entriesWithoutMethod.push(path);
  if (!names.length) issues.push({ path, code: 'missing-ingredient-section' });
  details[record.id] = { ...entry, hasMethod };
  catalog.push({ id: record.id, categoryId: record.categoryId, name, aliases, ingredientNames: names });
}

const metadata = {
  schemaVersion: 1,
  source: {
    name: 'CookLikeHOC', repository, commit,
    notes: 'CookLikeHOC 根据《老乡鸡菜品溯源报告》整理。原文可能描述门店或中央厨房工艺，产品用量与未公开配比以原文披露为准。',
    reports: [
      { title: '老乡鸡菜品溯源报告', url: 'https://www.lxjchina.com.cn/display.asp?id=4226' },
      { title: '老乡鸡菜品溯源报告 2.0', url: 'https://www.lxjchina.com.cn/info.php?class_id=102106' },
    ],
  },
};
const categoryIndex = [...categories].filter(([, id]) => id !== 'ingredients' && counts.has(id))
  .map(([name, id]) => ({ id, name, count: counts.get(id) }));
const categoryOrder = new Map(categoryIndex.map(({ id }, index) => [id, index]));
catalog.sort((a, b) => categoryOrder.get(a.categoryId) - categoryOrder.get(b.categoryId) ||
  (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

await writeJson('src/data/generated/catalog.json', { ...metadata, categories: categoryIndex, recipes: catalog });
await writeJson('src/data/generated/shopping.json', { ...metadata, entries: buildShoppingIndex(details) });
await writeJson('src/package-recipe/data/recipes.json', { ...metadata, entries: details });
await writeJson('src/package-recipe/data/ingredients.json', { ...metadata, entries: ingredients });
await writeJson('scripts/import-recipes/import-report.json', {
  commit, recipes: catalog.length, ingredientArchives: Object.keys(ingredients).length,
  entriesWithoutMethod, issues,
});
console.log(`Imported ${catalog.length} recipes and ${Object.keys(ingredients).length} ingredient archives from ${commit.slice(0, 7)}.`);
console.log(`${entriesWithoutMethod.length} entries have no published method. ${issues.length} import issues.`);
