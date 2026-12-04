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

// User-confirmed correction. Match the full source step so a later edit is not overwritten.
const methodCorrections = new Map([
  ['炒菜/红烧茄子.md', new Map([
    ['下入 30g 大豆油、30g 鸡油、100g 蒜子、30g 剁椒，炒出香味；',
      '下入 30g 熟猪油、30g 鸡油、100g 蒜子、30g 剁椒，炒出香味；'],
  ])],
]);

const featuredDescriptions = new Map([
  ['stir-fried-820754635e23e730', '西红柿和鸡蛋一起炒，适合配米饭。'],
  ['steamed-80001dfc1006bb25', '鸡蛋蒸至凝固，再搭配清酱汁。'],
  ['stewed-aebffe596da3e4a1', '大白菜和豆腐一起炖，想吃热乎的可以选它。'],
  ['stir-fried-1bc3e8993d570c4c', '米饭配鸡蛋、香肠和三色杂菜，一盘就是一餐。'],
  ['cold-dishes-4b47576491361228', '莴笋切丝，搭配红椒和芝麻香油。'],
  ['stir-fried-ca7177e65883f0a6', '鸡腿肉配干红椒和花生米，想吃点辣时可以选。'],
  ['staples-a71d28eab053dc2e', '鸡丝、黄瓜和面条拌在一起，换个口味吃主食。'],
  ['soup-cd1b6c05ee3dd67f', '老母鸡搭配山药、莲子和红枣，给饭桌添一道汤。'],
]);

const recipeStyles = new Map([
  ['stir-fried', '一道家常炒菜'], ['steamed', '一道蒸菜'], ['stewed', '一道炖菜'],
  ['clay-pot', '一道砂锅菜'], ['soup', '一道汤品'], ['braised', '一道卤味'],
  ['blanched', '一道烫菜'], ['cold-dishes', '一道凉拌小菜'], ['hot-pot', '一道煮锅菜'],
  ['roasted', '一道烤制菜品'], ['fried', '一道炸制小吃'], ['staples', '一份主食'],
  ['breakfast', '一款早餐'], ['drinks', '一款饮品'],
]);
const staplesAndSeasonings = /^(?:水|清水|开水|冷水|热水|冰水|盐|食盐|食用盐|白糖|鸡精|味精|酱油|生抽|老抽|[\p{Script=Han}]{0,5}油|固形物|汤汁|调料)$/u;

function recipeDescription({ id, name, categoryId, sections }, ingredients, hasMethod) {
  if (featuredDescriptions.has(id)) return featuredDescriptions.get(id);

  const words = [...new Set(ingredients.flatMap((ingredient) => {
    const main = ingredient.split(/[（(]/u, 1)[0].trim();
    if (/来自|产地|供应商|说明外/u.test(main)) return [];
    return main.split(/[、，,]/u).map((value) => value.trim());
  }).filter((value) => value && value !== name && value.length <= 16))];
  const defining = words.filter((value) => !staplesAndSeasonings.test(value) && !/基料|调味料/u.test(value));
  const candidates = defining.length ? defining : words;
  const namedIngredients = new Set(candidates.filter((value) => value.length > 1 && name.includes(value)));
  const picks = [...namedIngredients, ...candidates.filter((value) => !namedIngredients.has(value))].slice(0, 3);
  const style = recipeStyles.get(categoryId) ?? '一道菜品';
  const descriptor = sections.some(({ kind }) => kind === 'varieties') ? '品类有' : '配料有';

  return picks.length
    ? `${style}，${descriptor}${picks.join('、')}。`
    : `${style}，详情附${hasMethod ? '配料和做法' : '配料说明'}。`;
}

// These upstream photos match a dish or variant by filename but are not linked in its Markdown.
const additionalPhotos = new Map([
  ['蒸菜/剁椒鱼头（白鲢鱼头版）.md', ['剁椒鱼头（白鲢鱼头版）.png']],
  ['炒菜/小炒黄牛肉.md', ['小炒黄牛肉（香芹段版）.jpg']],
  ['炒菜/农家小炒肉（玉耳版本）.md', ['农家小炒肉（玉耳版本）.png']],
  ['炒菜/农家小炒肉（鸡蛋干版本）.md', ['农家小炒肉(鸡蛋干版本).png']],
  ['早餐/现熬豆粥.md', ['现熬豆粥2.png']],
  ['炸品/糖糕（红糖馅）.md', ['糖糕.png']],
  ['早餐/老面小笼包.md', ['老面小笼包.png']],
  ['早餐/饭团.md', ['饭团2.png', '饭团3.png']],
  ['早餐/馒头.md', ['馒头2.png', '馒头3.png', '馒头4.png', '馒头5.png']],
  ['早餐/鸡汁辣糊汤.md', ['鸡汁辣糊汤.png']],
]);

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

function placeSectionPhotos({ blocks, ...section }) {
  const content = [];
  const images = [];
  for (const block of blocks) {
    if (block.type === 'image') {
      images.push({ path: block.path, caption: block.caption, beforeBlock: content.length });
    } else {
      content.push(block);
    }
  }
  return { ...section, blocks: content, ...(images.length ? { images } : {}) };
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

  const corrections = methodCorrections.get(path);
  if (corrections) {
    for (const { kind, blocks } of sections) {
      if (kind !== 'method') continue;
      for (const block of blocks) {
        const items = block.type === 'list' ? block.items : [block];
        for (const item of items) {
          const corrected = corrections.get(item.text);
          if (corrected) item.text = corrected;
        }
      }
    }
  }

  if (unheadedIngredients.has(path) && sections[0]?.headings.length === 0) {
    sections[0].kind = 'ingredients';
  }
  const extraPhotos = (additionalPhotos.get(path) ?? []).flatMap((file) => {
    const imagePath = `images/${file}`;
    if (!trackedPaths.has(imagePath) || media.some((item) => item.path === imagePath)) return [];
    const caption = posix.basename(file, posix.extname(file)).replace(/(\D)(\d+)$/u, '$1（图 $2）');
    media.push({ type: 'image', label: caption, path: imagePath, headings: [] });
    return [{ type: 'image', path: imagePath, caption }];
  });
  if (extraPhotos.length) {
    if (sections[0]?.headings.length !== 0) sections.unshift({ kind: 'notes', headings: [], blocks: [] });
    const { blocks } = sections[0];
    blocks.splice(blocks.findLastIndex(({ type }) => type === 'image') + 1, 0, ...extraPhotos);
  }

  const filename = posix.basename(path, '.md');
  const aliases = filename === name ? [] : [filename];
  const entry = {
    ...record, name, aliases, titleLinks, sections: sections.map(placeSectionPhotos),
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
  const coverPath = entry.sections.flatMap(({ images }) => images ?? [])[0]?.path;
  catalog.push({
    id: record.id, categoryId: record.categoryId, name, aliases, ingredientNames: names,
    description: recipeDescription(entry, names, hasMethod),
    ...(coverPath ? { coverPath } : {}),
  });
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

const featuredRecipeIds = [...featuredDescriptions.keys()].filter((id) => Object.hasOwn(details, id));
await writeJson('data/recipes/catalog.json', { ...metadata, categories: categoryIndex, featuredRecipeIds, recipes: catalog });
await writeJson('data/recipes/shopping.json', { ...metadata, entries: buildShoppingIndex(details) });
await writeJson('data/recipes/recipes.json', { ...metadata, entries: details });
await writeJson('data/recipes/ingredients.json', { ...metadata, entries: ingredients });
await writeJson('scripts/import-recipes/import-report.json', {
  commit, recipes: catalog.length, ingredientArchives: Object.keys(ingredients).length,
  entriesWithoutMethod, issues,
});
console.log(`Imported ${catalog.length} recipes and ${Object.keys(ingredients).length} ingredient archives from ${commit.slice(0, 7)}.`);
console.log(`${entriesWithoutMethod.length} entries have no published method. ${issues.length} import issues.`);
