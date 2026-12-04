import recipes from './data/recipes.json';
import ingredients from './data/ingredients.json';

export interface EntryLink {
  label: string;
  targetId?: string;
  url?: string;
}

interface EntryText {
  text: string;
  links?: EntryLink[];
}

type EntryBlock =
  | ({ type: 'text' } & EntryText)
  | { type: 'list'; ordered: boolean; items: ({ depth: number } & EntryText)[] }
  | { type: 'table'; columns: string[]; rows: string[][] };

export interface EntrySection {
  kind: string;
  headings: string[];
  blocks: EntryBlock[];
}

interface Entry {
  id: string;
  name: string;
  titleLinks?: EntryLink[];
  sections: EntrySection[];
  source: { path: string; url: string };
}

type Recipe = Entry & { type: 'recipe'; hasMethod: boolean };
type Ingredient = Entry & { type: 'ingredient'; componentsStatus: 'partially-documented' | 'undisclosed' };

const recipeEntries = recipes.entries as Record<string, Recipe>;
const ingredientEntries = ingredients.entries as Record<string, Ingredient>;

export function getEntry(id: string): Recipe | Ingredient | undefined {
  if (Object.prototype.hasOwnProperty.call(recipeEntries, id)) return recipeEntries[id];
  if (Object.prototype.hasOwnProperty.call(ingredientEntries, id)) return ingredientEntries[id];
  return undefined;
}
