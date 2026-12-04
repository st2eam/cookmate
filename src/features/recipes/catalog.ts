import catalog from '../../data/generated/catalog.json';

type CatalogRecipe = (typeof catalog.recipes)[number];
const recipeNameCounts = new Map<string, number>();
for (const { name } of catalog.recipes) {
  recipeNameCounts.set(name, (recipeNameCounts.get(name) ?? 0) + 1);
}

export function recipeDisplayName({ name, aliases }: CatalogRecipe) {
  return (recipeNameCounts.get(name) ?? 0) > 1 ? (aliases[0] ?? name) : name;
}

interface CatalogQuery {
  categoryId?: string;
  keyword?: string;
}

function normalize(value: string) {
  return value.normalize('NFKC').trim().toLowerCase();
}

export function listCategories() {
  return catalog.categories;
}

export function searchRecipes({ categoryId, keyword = '' }: CatalogQuery = {}) {
  const query = normalize(keyword);
  const rows = categoryId
    ? catalog.recipes.filter((recipe) => recipe.categoryId === categoryId)
    : catalog.recipes;

  if (!query) return rows;

  const byName: typeof rows = [];
  const byAlias: typeof rows = [];
  const byIngredient: typeof rows = [];
  const matches = (value: string) => normalize(value).includes(query);

  for (const recipe of rows) {
    if (matches(recipe.name)) byName.push(recipe);
    else if (recipe.aliases.some(matches)) byAlias.push(recipe);
    else if (recipe.ingredientNames.some(matches)) byIngredient.push(recipe);
  }

  return [...byName, ...byAlias, ...byIngredient];
}
