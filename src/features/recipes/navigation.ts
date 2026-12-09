import { openHomeSection } from '../together/sections';
import { openTaskDraft } from '../together/taskDraft';
import type { Entry } from '../../package-recipe/entries';

let catalogIntent: { recipeId?: string; keyword?: string } | undefined;

export function scheduleRecipe(entry: Entry) {
  return openTaskDraft({ title: entry.name, recipeId: entry.id, taskSource: 'recipe' });
}

export async function openCatalog(intent: NonNullable<typeof catalogIntent>) {
  catalogIntent = intent;
  await openHomeSection('catalog');
}

export function takeCatalogIntent() {
  const next = catalogIntent;
  catalogIntent = undefined;
  return next;
}
