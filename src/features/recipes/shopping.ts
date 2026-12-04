import shopping from '../../data/generated/shopping.json';
import { recipeDisplayName, searchRecipes } from './catalog';

interface IngredientUse {
  name: string;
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

const recipes = new Map(searchRecipes().map((recipe) => [recipe.id, recipe]));
const entries: Record<string, IngredientUse[]> = shopping.entries;

function normalizeIngredient(name: string) {
  return name.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}

function displayQuantity(quantity: number, unit: string) {
  const rounded = Number(quantity.toFixed(6));
  return `${rounded}${/^[a-z]+$/i.test(unit) ? ' ' : ''}${unit}`;
}

function getTotal(uses: DishUse[]) {
  const unit = uses[0]?.unit;
  if (!unit || uses.length < 2 || new Set(uses.map(({ recipeId }) => recipeId)).size !== uses.length) return;

  let total = 0;
  for (const use of uses) {
    if (!use.perServing || use.basis !== '每份成品' || use.unit !== unit || use.quantity === undefined) return;
    total += use.quantity;
  }
  return displayQuantity(total, unit);
}

export function formatIngredientAmount(use: IngredientUse) {
  return use.amount ?? (use.uncertain ? '用量待核对' : '原文未注明用量');
}

export function validShoppingSelection(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === 'string' && recipes.has(id)))];
}

export function getShoppingList(selectedIds: readonly string[]) {
  const dishes = [...new Set(selectedIds)].flatMap((id) => {
    const recipe = recipes.get(id);
    return recipe ? [{ id, name: recipeDisplayName(recipe) }] : [];
  });
  const groups = new Map<string, IngredientGroup>();

  for (const dish of dishes) {
    for (const use of entries[dish.id] ?? []) {
      const name = normalizeIngredient(use.name);
      // These generic names identify a preparation within a dish.
      const key = use.archiveId ?? (/^(?:固形物|汤汁|酱汁|调料|肉馅)$/.test(name) ? `${dish.id}:${name}` : name);
      const group = groups.get(key) ?? { key, name: use.name, archiveId: use.archiveId, uses: [] };
      group.uses.push({ ...use, recipeId: dish.id, recipeName: dish.name });
      groups.set(key, group);
    }
  }

  const ingredients = [...groups.values()].map((group) => ({ ...group, total: getTotal(group.uses) }));
  const preview = dishes.length === 1 ? ingredients.map(({ name, uses }) => ({
    name, use: uses.find(({ amount }) => amount !== undefined) ?? uses[0],
  })).sort((left, right) => Number(Boolean(right.use.amount)) - Number(Boolean(left.use.amount))).slice(0, 2) : [];

  return { dishes, ingredients, preview };
}
