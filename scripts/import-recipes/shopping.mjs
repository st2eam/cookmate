import { shoppingAliases } from './shopping-aliases.mjs';

const amountPattern = String.raw`(\d+(?:\.\d+)?)\s*(毫克|千克|毫升|公斤|克|升|kg|mg|ml|g|l|颗|个|枚|只|袋|包|盒|罐|片|根|块|串|份)`;
const exactAmount = new RegExp(`^${amountPattern}\\s*(.+)$`, 'i');
const amountFollowingName = new RegExp(`^(.+?)\\s*${amountPattern}$`, 'i');
const condition = /^(每\s*\d+(?:\.\d+)?\s*(?:kg|g|ml|l|千克|克|毫升|升)\s*[^用，。；：:]{1,16}?)\s*用\s*/i;
const introducesAmount = /(?:下入|倒入|加入|放入|淋入|淋上|撒入|撒上|配入|混合|称取|撒|放|用|取|将)\s*(?=\d)/g;
const amountStart = new RegExp(amountPattern, 'gi');
const preparationPrefix = /(?:泡发好的|完全解冻冲洗的|解冻后的|焯水后的|焯水后|加热后的)\s*$/u;
const afterIngredient = /^(?:$|(?:和|与|及|或|and|&)(?:泡发好的|焯水后的?)?\d|和煸炒好的|用|在(?:\d|沸水)|中浸泡|倒入|放入|放置|加入|下入|中加入|加热|烧|过油|汆烫|焯|炒|煸|翻|腌|炖|煮|炸|蒸|拌匀|混匀|调匀|搅|冲调|爆炒|爆香|收汁|去皮|沥干|切片|切段|清洗|拆袋|平铺|置于|点缀|出品|磨制|进行|首尾|上$|[()+])/u;
const beforeIngredient = /^(?:已经混合均匀的|混合均匀的|解冻完全的|解冻好的|热的?|的(?:\d+[-~～至]\d+°c)?)(?=\p{Script=Han})/u;
const trailingAmountCue = /^(?:再)?(?:下入|倒入|加入|放入|淋入|撒入|配入|放|用|取|将)\s*/u;
const servingWeight = new RegExp(`^每份(.+?)标准重量为\\s*${amountPattern}$`, 'i');
const startsCooking = /(?:焯水|炒制|煸炒|翻炒|炒熟|炒至|炒成|烧至|混合|腌制|搅拌|一同|加热|烫制|放在|点缀|出品|装盘|拌匀|备用).*$/u;

const canonicalUnit = new Map([
  ['mg', ['g', 0.001]], ['毫克', ['g', 0.001]], ['g', ['g', 1]], ['克', ['g', 1]],
  ['kg', ['g', 1000]], ['千克', ['g', 1000]], ['公斤', ['g', 1000]],
  ['ml', ['mL', 1]], ['毫升', ['mL', 1]], ['l', ['mL', 1000]], ['升', ['mL', 1000]],
]);

function clean(value) {
  return value.normalize('NFKC').trim();
}

function nameKey(name) {
  return clean(name).replace(/\s+/g, '').toLowerCase();
}

function readItems(section) {
  return section.blocks.flatMap((block) => {
    if (block.type === 'list') return block.items.filter(({ text }) => text.trim());
    return block.type === 'text' ? [block] : [];
  });
}

function readQuantity(raw, rawUnit) {
  const [unit, multiplier] = canonicalUnit.get(rawUnit.toLowerCase()) ?? [rawUnit, 1];
  return { amount: `${raw}${/^[a-z]+$/i.test(rawUnit) ? ' ' : ''}${rawUnit}`, quantity: Number(raw) * multiplier, unit };
}

function readMeasure(text) {
  const leading = text.match(exactAmount);
  if (leading) return { name: leading[3].trim(), ...readQuantity(leading[1], leading[2]) };
  const trailing = text.match(amountFollowingName);
  if (trailing && !/[-~～至]$/.test(trailing[1].trim())) {
    return { name: trailing[1].trim(), ...readQuantity(trailing[2], trailing[3]) };
  }
}

function ingredientName(text) {
  return clean(text).replace(/\s*\((?:[^()]|\([^()]*\))*\)$/, '').trim();
}

function readIngredient(item) {
  const archive = item.links?.find(({ targetId }) => targetId?.startsWith('ingredients-'));
  const text = clean(item.text);
  const measure = readMeasure(text);
  const explicit = measure && /^[\p{Script=Han}A-Za-z]/u.test(measure.name) ? measure : undefined;
  const plainName = ingredientName(text);
  const note = text.slice(plainName.length).trim();
  const supplierNote = /^\((?:产地[:：]|供应商[:：]|.*(?:中央厨房|有限责任公司|有限公司))/u.test(note);
  const name = archive?.label || explicit?.name || (supplierNote ? plainName : item.text);
  return { ...explicit, name, ...(archive ? { archiveId: archive.targetId } : {}) };
}

function hasUncertainQuantity(fragment, name) {
  const key = nameKey(name);
  return key && nameKey(fragment).includes(key) && /\d\s*(?:斤|两|勺|杯|撮|克|千克|毫升|kg|mg|g|ml|l)|[半一二三四五六七八九十几]\s*(?:勺|杯|撮|个|袋|包|只)/i.test(fragment);
}

function* methodFragments(section, item, dishName) {
  let stage = clean(section.headings.at(-1) ?? '').replace(/^[\d. ]+|:$/g, '');
  if (stage === '步骤') stage = clean(section.headings.at(-2) ?? '');
  let basis = stage || '工艺用量';
  let perServing = false;
  const namedServing = `每份${clean(dishName)}出品时`;

  // A named preparation applies through the step. An explicit ratio applies to its clause.
  // Split numbered steps before NFKC turns a circled numeral into a quantity digit.
  const text = item.text.replace(/[①-⑳]/gu, ';').replace(/(?<=\p{Script=Han})\r?\n(?=\p{Script=Han})/gu, '');
  for (const clause of clean(text).split(/[;；。\n]/u)) {
    let content = clause.trim().replace(/^\(\d+\)\s*/u, '');
    if (!content) continue;
    const named = content.match(/^([^:,，、]{1,28}):\s*/u);
    if (named) {
      stage = named[1];
      basis = /\(\s*1\s*份\s*\)$|^1\s*份/.test(stage) && /调料|调味汁|酱汁|料汁|汤底/.test(stage)
        ? '每份调料' : stage;
      perServing = /^(?:每份成品|成品每份|每份菜品|单份成品)$|\(单份出品\)$/.test(stage);
      content = content.slice(named[0].length);
    }
    const ratio = content.match(condition);
    const serving = !ratio && (content.match(/^(?:每份成品|成品每份|每份菜品|单份成品)\s*(?:用|加入|放入|需要)?\s*/u)?.[0]
      || (content.startsWith(namedServing) ? namedServing : ''));
    const exactServing = !ratio && Boolean(serving || perServing);
    const assembly = !stage && /出品|装配|装盒/.test(clause);
    const usageBasis = ratio ? ratio[1].replace(/(\d)\s*(kg|g|ml|l)\s*/i, '$1 $2 ')
      : exactServing ? '每份成品' : assembly ? '出品用量' : basis;
    if (ratio || serving) content = content.slice((ratio?.[0] || serving).length);

    for (const fragment of content.split(/[,、，]|(?:\(\d+\))/u)) {
      if (fragment.trim()) yield { text: fragment.trim(), basis: usageBasis, stage, exactServing };
    }
  }
}

function ingredientStem(name) {
  return nameKey(name).split('(', 1)[0];
}

function indexIngredients(id, ingredients) {
  const indexed = new Map(ingredients.map((ingredient) => [nameKey(ingredient.name), ingredient]));
  const aliases = new Map();
  for (const [key, ingredient] of indexed) {
    for (const alias of new Set([nameKey(ingredientName(ingredient.name)), ingredientStem(ingredient.name)])) {
      if (!alias || indexed.has(alias)) continue;
      aliases.set(alias, aliases.has(alias) ? undefined : ingredient);
    }
  }
  if (indexed.has('水') && !indexed.has('纯净水')) aliases.set('纯净水', indexed.get('水'));
  for (const [methodName, declaredName, sourceName] of shoppingAliases[id] ?? []) {
    const target = nameKey(declaredName);
    const ingredient = indexed.get(target) ?? aliases.get(target);
    if (ingredient && !indexed.has(nameKey(methodName))) {
      aliases.set(nameKey(methodName), sourceName ? { ...ingredient, sourceName } : ingredient);
    }
  }
  return new Map([...aliases, ...indexed].filter(([, ingredient]) => ingredient));
}

function withBasis(ingredient, quantity, fragment) {
  return { ...ingredient, ...quantity, basis: fragment.basis, ...(fragment.exactServing ? { perServing: true } : {}) };
}

function resolveMeasure(fragment, indexed, known) {
  const cue = [...fragment.text.matchAll(introducesAmount)].at(-1);
  const measure = readMeasure(cue ? fragment.text.slice(cue.index + cue[0].length) : fragment.text);
  if (!measure) return;

  const { name: original, ...quantity } = measure;
  const direct = indexed.get(nameKey(original));
  const name = direct ? original : original.replace(/^(?:焯水后的|焯水)/u, '').replace(startsCooking, '').trim();
  const ingredient = direct || indexed.get(nameKey(name));
  const prepared = /(?:调料|酱汁|料汁|汤底)$/.test(name) && (cue || fragment.stage.startsWith(name));
  const simpleName = /^[\p{Script=Han}]{1,14}$/u.test(name);
  if (!(ingredient || known.has(nameKey(name)) || (simpleName && (fragment.exactServing || prepared)))) return;
  return withBasis(ingredient, { ...quantity, name: ingredient?.name ?? name }, fragment);
}

function matchLeadingIngredient(text, indexed) {
  for (const [name, ingredient] of indexed) {
    if (!text.startsWith(name)) continue;
    const suffix = text.slice(name.length);
    if (afterIngredient.test(suffix) && !/^\([^)]*\+/u.test(suffix)) return ingredient;
  }
}

function* resolveDeclaredMeasures(fragment, indexed) {
  const text = fragment.text;
  const standard = text.match(servingWeight);
  const servingIngredient = standard && indexed.get(nameKey(standard[1]));
  if (servingIngredient?.sourceName) {
    yield withBasis(servingIngredient, readQuantity(standard[2], standard[3]), { basis: '出品用量' });
  }

  const unannotated = text.replace(/(?<=\d[gG])\s*\([一二两三四][块颗片]\).*$/u, '');
  const trailing = ingredientName(unannotated.replace(trailingAmountCue, '')).match(amountFollowingName);
  const ingredient = trailing && indexed.get(nameKey(trailing[1]));
  if (ingredient) yield withBasis(ingredient, readQuantity(trailing[2], trailing[3]), fragment);

  for (const match of text.matchAll(amountStart)) {
    const before = text.slice(0, match.index);
    if (/[\d.~～至到-]\s*$/u.test(before)) continue;
    const after = nameKey(text.slice(match.index + match[0].length));
    const prefix = before.match(preparationPrefix)?.[0].trim();
    const prepared = prefix && matchLeadingIngredient(prefix + after, indexed);
    const declared = prepared || (prefix ? undefined : (
      matchLeadingIngredient(after, indexed) ?? matchLeadingIngredient(after.replace(beforeIngredient, ''), indexed)
    ));
    if (declared) yield withBasis(declared, readQuantity(match[1], match[2]), fragment);
  }
}

const ingredientLists = {
  'drinks-f2dcc81bce8ba70d': '黄豆、水',
  'breakfast-21c09aa7c1b25ddf': '红豆、豆沙、小元宵、藕粉、冰糖',
};

export function buildShoppingIndex(details) {
  const sourceIngredients = new Map(Object.values(details).map(({ id, sections }) => [id,
    sections.filter(({ kind }) => kind === 'ingredients').flatMap(readItems).flatMap((item) =>
      item.text === ingredientLists[id]
        ? item.text.split('、').map((text) => readIngredient({ text }))
        : [readIngredient(item)]),
  ]));
  const known = new Set([...sourceIngredients.values()].flat().map(({ name }) => nameKey(name)));
  known.add('纯净水');

  return Object.fromEntries(Object.values(details).map(({ id, name: dishName, sections }) => {
    const ingredients = sourceIngredients.get(id);
    const indexed = indexIngredients(id, ingredients);
    const usages = new Map();
    const uncertain = new Set();

    for (const section of sections.filter(({ kind }) => kind === 'method')) {
      for (const [step, item] of readItems(section).entries()) {
        for (const fragment of methodFragments(section, item, dishName)) {
          const direct = resolveMeasure(fragment, indexed, known);
          const resolved = [...resolveDeclaredMeasures(fragment, indexed)];
          if (direct && (direct.sourceName || !resolved.some((record) =>
            record.name === direct.name && record.amount === direct.amount && record.sourceName))) {
            resolved.push(direct);
          }
          if (!resolved.length) {
            for (const ingredient of ingredients) {
              if (hasUncertainQuantity(fragment.text, ingredientName(ingredient.name))) uncertain.add(ingredient);
            }
          }
          for (const record of resolved) {
            const records = usages.get(record.name) ?? new Map();
            records.set(JSON.stringify([section.headings, step, record.amount, record.basis, record.sourceName]), record);
            usages.set(record.name, records);
          }
        }
      }
    }

    const listed = new Set();
    const rows = ingredients.flatMap((ingredient) => {
      const key = JSON.stringify([ingredient.name, ingredient.archiveId, ingredient.amount]);
      const repeated = listed.has(key);
      listed.add(key);
      const records = usages.get(ingredient.name);
      usages.delete(ingredient.name);
      const standalone = ingredient.amount ? [{ ...ingredient, basis: '配料表' }] : [];
      if (records) return [...standalone, ...records.values()];
      if (repeated) return [];
      if (standalone.length) return standalone;
      return [{ ...ingredient, ...(uncertain.has(ingredient) ? { uncertain: true } : {}) }];
    });
    rows.push(...[...usages.values()].flatMap((records) => [...records.values()]));
    return [id, rows];
  }));
}
