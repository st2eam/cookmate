import { readFile } from 'node:fs/promises';
import { matchesStepManifest, recipeSteps } from './recipe-steps.mjs';

const root = new URL('../data/recipes/', import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const [{ entries }, manifest] = await Promise.all([
  readJson('recipes.json'),
  readJson('step-images/manifest.json'),
]);

const missing = [];
let totalRecipes = 0;
let totalSteps = 0;
let coveredSteps = 0;

for (const recipe of Object.values(entries)) {
  const steps = recipeSteps(recipe);
  if (!recipe.hasMethod && !steps.length) continue;
  if (!recipe.hasMethod || !steps.length) throw new Error(`Inconsistent recipe method: ${recipe.id}`);
  totalRecipes++;
  totalSteps += steps.length;

  const references = manifest[recipe.id];
  const complete = matchesStepManifest(steps, references) && (await Promise.all(references.map(async ({ description }, index) => {
    if (!description?.trim()) return false;
    const path = `step-images/${recipe.id}-${index + 1}.webp`;
    const bytes = await readFile(new URL(path, root)).catch((error) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    return bytes?.length >= 16 && bytes.toString('ascii', 0, 4) === 'RIFF'
      && bytes.toString('ascii', 8, 12) === 'WEBP' && bytes.readUInt32LE(4) + 8 === bytes.length;
  }))).every(Boolean);

  if (complete) coveredSteps += steps.length;
  else missing.push({ id: recipe.id, name: recipe.name, steps });
}

const summary = { totalRecipes, coveredRecipes: totalRecipes - missing.length, totalSteps, coveredSteps };
console.log(JSON.stringify(process.argv.includes('--backlog') ? { ...summary, missing } : summary, null, 2));
if (process.argv.includes('--complete') && missing.length) process.exitCode = 1;
