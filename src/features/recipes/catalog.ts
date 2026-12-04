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

function normalize(value: string) {
  return value.normalize('NFKC').trim().toLowerCase();
}

export function createCatalog({ categories, recipes, featuredRecipeIds = [] }: CatalogData) {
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

  function recommendRecipes(day = new Date()) {
    const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
    const featured = featuredRecipeIds.flatMap((id) => {
      const recipe = byId.get(id);
      return recipe ? [recipe] : [];
    });
    const calendarDay = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000;
    const start = featured.length ? ((calendarDay % featured.length) + featured.length) % featured.length : 0;
    const ranked = [...featured.slice(start), ...featured.slice(0, start)];
    if (ranked.length < 3) {
      ranked.push(...recipes.filter(({ id }) => !featuredRecipeIds.includes(id)).slice(0, 3 - ranked.length));
    }

    return ranked.slice(0, 3);
  }

  const ingredientNamesById = new Map(recipes.map(({ id, ingredientNames }) => [id, ingredientNames]));
  return { categories, namesById, ingredientNamesById, searchRecipes, recommendRecipes };
}
