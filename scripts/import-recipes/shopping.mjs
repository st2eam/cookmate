const amountPattern = String.raw`(\d+(?:\.\d+)?)\s*(毫克|千克|毫升|公斤|克|升|kg|mg|ml|g|l|颗|个|枚|只|袋|包|片|根|块)`;
const exactAmount = new RegExp(`^${amountPattern}\\s*(.+)$`, 'i');
const amountFollowingName = new RegExp(`^(.+?)\\s*${amountPattern}$`, 'i');
const condition = /^(每\s*\d+(?:\.\d+)?\s*(?:kg|g|ml|l|千克|克|毫升|升)\s*[^用，。；：:]{1,16}?)\s*用\s*/i;
const introducesAmount = /(?:下入|倒入|加入|放入|淋入|淋上|撒入|撒上|配入|混合|称取|撒|放|用|取|将)\s*(?=\d)/g;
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
  if (stage === '步骤') stage = '';
  let basis = stage || '工艺用量';
  let perServing = false;
  const namedServing = `每份${clean(dishName)}出品时`;

  // A named preparation applies through the step. An explicit ratio applies to its clause.
  for (const clause of clean(item.text).split(/[;；。\n]/u)) {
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

function resolveMeasure(fragment, indexed, aliases, known) {
  const cue = [...fragment.text.matchAll(introducesAmount)].at(-1);
  const measure = readMeasure(cue ? fragment.text.slice(cue.index + cue[0].length) : fragment.text);
  if (!measure) return;

  const { name: original, ...quantity } = measure;
  const find = (name) => indexed.get(nameKey(name)) || aliases.get(nameKey(name));
  const direct = find(original);
  const name = direct ? original : original.replace(/^(?:焯水后的|焯水)/u, '').replace(startsCooking, '').trim();
  const ingredient = direct || find(name);
  const prepared = /(?:调料|酱汁|料汁|汤底)$/.test(name) && (cue || fragment.stage.startsWith(name));
  const simpleName = /^[\p{Script=Han}]{1,14}$/u.test(name);
  if (!(ingredient || known.has(nameKey(name)) || (simpleName && (fragment.exactServing || prepared)))) return;
  return { ...ingredient, ...quantity, name: ingredient?.name ?? name, basis: fragment.basis,
    ...(fragment.exactServing ? { perServing: true } : {}) };
}

export function buildShoppingIndex(details) {
  const sourceIngredients = new Map(Object.values(details).map(({ id, sections }) => [id,
    sections.filter(({ kind }) => kind === 'ingredients').flatMap(readItems).map(readIngredient),
  ]));
  const known = new Set([...sourceIngredients.values()].flat().map(({ name }) => nameKey(name)));
  known.add('纯净水');

  return Object.fromEntries(Object.values(details).map(({ id, name: dishName, sections }) => {
    const ingredients = sourceIngredients.get(id);
    const indexed = new Map(ingredients.map((ingredient) => [nameKey(ingredient.name), ingredient]));
    const aliases = new Map();
    for (const ingredient of ingredients) {
      const alias = nameKey(ingredientName(ingredient.name));
      if (alias !== nameKey(ingredient.name)) {
        aliases.set(alias, aliases.has(alias) ? undefined : ingredient);
      }
    }
    if (indexed.has('水') && !indexed.has('纯净水')) aliases.set('纯净水', indexed.get('水'));
    const usages = new Map();
    const uncertain = new Set();

    for (const section of sections.filter(({ kind }) => kind === 'method')) {
      for (const [step, item] of readItems(section).entries()) {
        for (const fragment of methodFragments(section, item, dishName)) {
          const record = resolveMeasure(fragment, indexed, aliases, known);
          if (!record) {
            for (const ingredient of ingredients) {
              if (hasUncertainQuantity(fragment.text, ingredientName(ingredient.name))) uncertain.add(ingredient);
            }
            continue;
          }
          const records = usages.get(record.name) ?? new Map();
          records.set(JSON.stringify([section.headings, step, record.amount, record.basis]), record);
          usages.set(record.name, records);
        }
      }
    }

    const rows = ingredients.flatMap((ingredient) => {
      const records = usages.get(ingredient.name);
      usages.delete(ingredient.name);
      const standalone = ingredient.amount ? [{ ...ingredient, basis: '配料表' }] : [];
      if (records) return [...standalone, ...records.values()];
      if (standalone.length) return standalone;
      return [{ ...ingredient, ...(uncertain.has(ingredient) ? { uncertain: true } : {}) }];
    });
    rows.push(...[...usages.values()].flatMap((records) => [...records.values()]));
    return [id, rows];
  }));
}
