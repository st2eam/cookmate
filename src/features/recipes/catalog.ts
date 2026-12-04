interface CatalogRecipe {
  id: string;
  categoryId: string;
  name: string;
  aliases: string[];
  ingredientNames: string[];
}

export interface CatalogData {
  schemaVersion: number;
  categories: { id: string; name: string }[];
  recipes: CatalogRecipe[];
}

interface CatalogQuery {
  categoryId?: string;
  keyword?: string;
}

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

  return { categories, namesById, searchRecipes };
}
