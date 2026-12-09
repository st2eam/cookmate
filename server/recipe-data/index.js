const catalog = require('./catalog.json');
const shopping = require('./shopping.json');
const recipes = require('./recipes.json');
const ingredients = require('./ingredients.json');
const { revision } = require('./revision.json');

exports.main = async ({ resource, id } = {}) => {
  switch (resource) {
    case 'catalog':
      return { revision, data: catalog };
    case 'shopping':
      return { revision, data: shopping };
    case 'entry':
      if (typeof id === 'string' && /^[a-z0-9-]+$/.test(id)) {
        if (Object.hasOwn(recipes.entries, id)) return { revision, data: recipes.entries[id] };
        if (Object.hasOwn(ingredients.entries, id)) return { revision, data: ingredients.entries[id] };
      }
      return { revision, data: null };
    default:
      return { error: 'UNKNOWN_RESOURCE' };
  }
};
