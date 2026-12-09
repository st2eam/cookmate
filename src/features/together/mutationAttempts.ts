export function createMutationAttempts(newId: () => string) {
  const keys = new Map<string, string>();
  return {
    get(signature: string) {
      const previous = keys.get(signature);
      if (previous) return previous;
      const next = newId();
      keys.set(signature, next);
      return next;
    },
    clear(signature: string) { keys.delete(signature); },
  };
}
