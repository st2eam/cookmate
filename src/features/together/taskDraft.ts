import { openHomeSection } from './sections';
import type { Plan } from './plans';

type Draft = Pick<Plan, 'title' | 'recipeId' | 'taskSource'>;
let draft: Draft | undefined;

export async function openTaskDraft(value: Draft) {
  draft = value;
  await openHomeSection('plans');
}

export function takeTaskDraft() {
  const value = draft;
  draft = undefined;
  return value;
}
