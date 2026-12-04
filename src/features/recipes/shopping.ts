interface IngredientUse {
  name: string;
  sourceName?: string;
  archiveId?: string;
  amount?: string;
  quantity?: number;
  unit?: string;
  basis?: string;
  perServing?: boolean;
  uncertain?: boolean;
}

interface DishUse extends IngredientUse {
  recipeId: string;
  recipeName: string;
}

interface IngredientGroup {
  key: string;
  name: string;
  archiveId?: string;
  uses: DishUse[];
}

export interface ShoppingData {
  schemaVersion: number;
  entries: Record<string, IngredientUse[]>;
}

function normalizeIngredient(name: string) {
  return name.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}

const seasoningNames = new Set([
  '盐', '食盐', '食用盐', '糖', '白糖', '白砂糖', '红糖', '冰糖', '鸡精', '鸡粉', '味精',
  '食用油', '植物油', '大豆油', '菜籽油', '花生油', '橄榄油', '起酥油', '蚝油', '麻油', '芝麻油', '糊辣油', '麻辣油',
  '葱', '葱花', '葱段', '香葱', '小葱', '大葱', '京葱', '京葱丁',
  '姜', '生姜', '姜片', '姜丝', '葱姜丝', '蒜', '大蒜', '蒜子', '拍蒜', '蒜花', '蒜末',
  '辣椒粉', '干红椒', '干红椒段', '干红辣椒', '剁椒', '混合剁椒', '泡红椒', '泡小米辣',
  '花椒', '青花椒', '干青花椒', '胡椒粉', '白胡椒粉', '黑胡椒粉', '十三香', '八角', '陈皮',
  '芝麻', '白芝麻', '熟白芝麻', '料酒', '黄酒', '花雕酒', '浓缩鸡汁', '金汤',
  '豆瓣酱', '蚕豆酱', '芝麻酱', '花生酱', '番茄酱', '泡椒酱', '剁椒酱', '蒜蓉酱', '拌面酱',
  '蒸肉酱', '毛血旺酱', '香辣爆炒酱', '果味糖醋酱', '番茄肉酱', '小炒黄牛肉汁',
  '烧肉汁', '糖醋汁', '鸡杂料', '鸡油料', '家常小炒料', '油焖茄子料', '毛豆烧鸡料',
  '小炒河虾料', '麻婆豆腐料', '剁椒鱼头料', '酱蒸白干料', '血旺料', '鸡汁辣鱼料',
  '白切鸡料', '红烧鱼块料', '卤料',
]);

const seasoningSuffix = /(?:调味[料粉酱汁]|调料|酱料|蘸料|腌料|底料|汤料|汤底|汤膏|基料粉?|风味酱|酱汁|料汁|醋|酱油|生抽|老抽|豉油(?:汁)?|红油|香油|辣椒油|[花藤]椒油|葱油|卤油|[猪牛鸡]油)$/u;

function ingredientBase(name: string) {
  return normalizeIngredient(name).split('(', 1)[0];
}

const purchaseAliases = new Map([
  ['食盐', '盐'], ['食用盐', '盐'],
  ['蒜', '大蒜'], ['蒜子', '大蒜'], ['拍蒜', '大蒜'], ['蒜花', '大蒜'], ['蒜末', '大蒜'],
  ['姜', '生姜'], ['姜片', '生姜'], ['姜丝', '生姜'],
  ['清水', '水'],
]);

const cookingWater = new Set(['水', '清水', '开水', '冷水', '热水', '冰水', '纯净水']);
const dishPreparations = new Set(['固形物', '汤汁', '酱汁', '调料', '肉馅', '调制好的汤底']);
const genericSeasonings = new Set(['调味料', '调味酱', '调味汁', '调味粉', '基料', '底料', '汤底', '汤料', '卤料']);
const sharedSauces = new Set(['豉油汁', '番茄汤膏', '葱油', '糊辣油']);
const supplierAttribution = /\s*[（(](?:来自|产地[:：]|供应商[:：])[^()（）]*[)）]\s*$/u;
const pantryStaples = /^(?:淀粉|玉米淀粉|土豆淀粉|红薯淀粉|生粉|碱粉)$/u;

function isDishSpecific(name: string) {
  return dishPreparations.has(ingredientBase(name)) || genericSeasonings.has(normalizeIngredient(name));
}

function getCategory(name: string, archiveId?: string) {
  const base = ingredientBase(name);
  if (cookingWater.has(base) || (!archiveId && dishPreparations.has(base))) return 'preparation';
  if (seasoningNames.has(base) || seasoningSuffix.test(base) || pantryStaples.test(base)) return 'pantry';
  return 'main';
}

function displayQuantity(quantity: number, unit: string) {
  const rounded = Number(quantity.toFixed(6));
  return `${rounded}${/^[a-z]+$/i.test(unit) ? ' ' : ''}${unit}`;
}

function getPurchaseAmount(uses: DishUse[]) {
  const unit = uses[0]?.unit;
  if (!unit || new Set(uses.map(({ recipeId }) => recipeId)).size !== uses.length) return;

  let total = 0;
  for (const use of uses) {
    if (!use.perServing || use.basis !== '每份成品' || use.unit !== unit || use.uncertain || use.sourceName ||
      use.quantity === undefined || !Number.isFinite(use.quantity) || use.quantity <= 0) return;
    total += use.quantity;
  }
  return Number.isFinite(total) ? displayQuantity(total, unit) : undefined;
}

export function formatIngredientAmount(use: IngredientUse) {
  return use.amount ?? (use.uncertain ? '用量待核对' : '原文未注明用量');
}

export function validShoppingSelection(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === 'string'))];
}

export function getShoppingList(
  selectedIds: readonly string[],
  namesById: ReadonlyMap<string, string>,
  entries?: ShoppingData['entries'],
  ingredientNamesById?: ReadonlyMap<string, readonly string[]>,
) {
  const dishes = [...new Set(selectedIds)].flatMap((id) => {
    const name = namesById.get(id);
    return name === undefined ? [] : [{ id, name }];
  });
  const missingDishes = entries ? dishes.filter(({ id }) => !entries[id]?.length) : [];
  const groups = new Map<string, IngredientGroup>();

  for (const dish of dishes) {
    const declared = new Set(ingredientNamesById?.get(dish.id)?.map(ingredientBase));
    const liquidFromEggs = declared.has('鸡蛋') && !declared.has('鸡蛋液') && !declared.has('蛋液');
    for (const use of entries?.[dish.id] ?? []) {
      const withoutSupplier = use.name.replace(supplierAttribution, '');
      const base = ingredientBase(withoutSupplier);
      const normalized = normalizeIngredient(withoutSupplier);
      // When the recipe calls for whole eggs, egg liquid in its steps is a preparation of that ingredient.
      const wholeEgg = base === '鸡蛋' || (normalized === '鸡蛋液' && liquidFromEggs);
      const name = wholeEgg ? '鸡蛋' : purchaseAliases.get(normalized) ?? withoutSupplier;
      const local = isDishSpecific(withoutSupplier);
      // Distinct named sauces can share a shopping item while their source links stay on individual uses.
      const archiveKey = sharedSauces.has(normalized) ? undefined : use.archiveId;
      const key = archiveKey ?? (local ? `${dish.id}:${normalized}` : normalizeIngredient(name));
      const group: IngredientGroup = groups.get(key) ?? { key, name, uses: [] };
      group.archiveId ??= use.archiveId;
      group.uses.push({ ...use, recipeId: dish.id, recipeName: dish.name });
      groups.set(key, group);
    }
  }

  const ingredients = [...groups.values()].map((group) => ({
    ...group,
    category: getCategory(group.name, group.archiveId),
    amount: getPurchaseAmount(group.uses),
    recipeLabel: isDishSpecific(group.name) && group.uses.every((use) => use.recipeId === group.uses[0].recipeId)
      ? group.uses[0].recipeName : undefined,
    checkVersion: JSON.stringify(group.uses.map((use) => JSON.stringify([
      use.recipeId, use.name, use.amount, use.basis, use.quantity, use.unit, use.perServing, use.uncertain,
      ...(use.sourceName ? [use.sourceName] : []),
    ])).sort()),
  }));

  return { dishes, ingredients, missingDishes };
}
