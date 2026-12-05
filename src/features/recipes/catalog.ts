interface CatalogRecipe {
  id: string;
  categoryId: string;
  name: string;
  aliases: string[];
  ingredientNames: string[];
  description?: string;
  imageUrl?: string;
}

export interface CatalogData {
  schemaVersion: number;
  categories: { id: string; name: string }[];
  recipes: CatalogRecipe[];
  featuredRecipeIds?: string[];
}

interface CatalogQuery {
  categoryId?: string;
  keyword?: string;
}

const recommendationSize = 3;

function normalize(value: string) {
  return value.normalize('NFKC').trim().toLowerCase();
}

export function createCatalog({ categories, recipes }: CatalogData) {
  const recipeNames = new Map<string, number>();
  for (const { name } of recipes) {
    recipeNames.set(name, (recipeNames.get(name) ?? 0) + 1);
  }

  const namesById = new Map(recipes.map(({ id, name, aliases }) => [
    id, (recipeNames.get(name) ?? 0) > 1 ? (aliases[0] ?? name) : name,
  ]));

  function searchRecipes({ categoryId, keyword = '' }: CatalogQuery = {}) {
    const query = normalize(keyword);
    const rows = categoryId ? recipes.filter((recipe) => recipe.categoryId === categoryId) : recipes;

    if (!query) return rows;

    const byName: CatalogRecipe[] = [];
    const byAlias: CatalogRecipe[] = [];
    const byIngredient: CatalogRecipe[] = [];
    const matches = (value: string) => normalize(value).includes(query);

    for (const recipe of rows) {
      if (matches(recipe.name)) byName.push(recipe);
      else if (recipe.aliases.some(matches)) byAlias.push(recipe);
      else if (recipe.ingredientNames.some(matches)) byIngredient.push(recipe);
    }

    return [...byName, ...byAlias, ...byIngredient];
  }

  function recommendRecipes(previousIds: readonly string[] = []) {
    const previous = new Set(previousIds);
    const fresh: CatalogRecipe[] = [];
    const recent: CatalogRecipe[] = [];
    for (const recipe of recipes) {
      (previous.has(recipe.id) ? recent : fresh).push(recipe);
    }

    const picks: CatalogRecipe[] = [];
    const count = Math.min(recommendationSize, recipes.length);
    for (let i = 0; i < count; i++) {
      // Reuse a previous pick only if there aren't enough alternatives.
      const pool = fresh.length ? fresh : recent;
      const index = Math.floor(Math.random() * pool.length);
      picks.push(pool[index]);
      pool[index] = pool[pool.length - 1];
      pool.pop();
    }
    return picks;
  }

  const ingredientNamesById = new Map(recipes.map(({ id, ingredientNames }) => [id, ingredientNames]));
  return { categories, namesById, ingredientNamesById, searchRecipes, recommendRecipes };
}
