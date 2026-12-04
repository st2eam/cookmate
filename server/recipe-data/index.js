const catalog = require('./catalog.json');
const shopping = require('./shopping.json');
const recipes = require('./recipes.json');
const ingredients = require('./ingredients.json');

exports.main = async ({ resource, id } = {}) => {
  switch (resource) {
    case 'catalog':
      return { data: catalog };
    case 'shopping':
      return { data: shopping };
    case 'entry':
      if (typeof id === 'string' && /^[a-z0-9-]+$/.test(id)) {
        if (Object.hasOwn(recipes.entries, id)) return { data: recipes.entries[id] };
        if (Object.hasOwn(ingredients.entries, id)) return { data: ingredients.entries[id] };
      }
      return { data: null };
    default:
      return { error: 'UNKNOWN_RESOURCE' };
  }
};
