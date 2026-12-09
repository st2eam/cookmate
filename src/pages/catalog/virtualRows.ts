export class VirtualRows {
  private readonly measured: Float64Array;
  private readonly deltas: Float64Array;
  private readonly highestBit: number;

  constructor(readonly count: number, private readonly estimate: number) {
    this.measured = new Float64Array(count);
    this.deltas = new Float64Array(count + 1);
    this.highestBit = count ? 2 ** Math.floor(Math.log2(count)) : 0;
  }

  offset(index: number): number {
    let sum = index * this.estimate;
    for (let i = index; i > 0; i -= i & -i) sum += this.deltas[i];
    return sum;
  }

  rowAt(offset: number): number {
    let index = 0;
    let remaining = Math.max(0, offset);
    // Each Fenwick node stores the difference from the estimated block height.
    for (let bit = this.highestBit; bit > 0; bit >>= 1) {
      const next = index + bit;
      if (next > this.count) continue;
      const height = bit * this.estimate + this.deltas[next];
      if (height > remaining) continue;
      index = next;
      remaining -= height;
    }
    return Math.max(0, Math.min(index, this.count - 1));
  }

  measure(index: number, height: number): boolean {
    if (index < 0 || index >= this.count || !Number.isInteger(index) || !(height > 0)) return false;
    const delta = height - (this.measured[index] || this.estimate);
    if (Math.abs(delta) < 0.01) return false;
    this.measured[index] = height;
    for (let i = index + 1; i <= this.count; i += i & -i) this.deltas[i] += delta;
    return true;
  }

  window(top: number, height: number, buffer: number) {
    return this.count ? {
      start: this.rowAt(top - buffer),
      end: this.rowAt(top + height + buffer) + 1,
    } : { start: 0, end: 0 };
  }
}

export interface RecipeScrollAnchor { id: string; inset: number }

export function recipeScrollTop(rows: VirtualRows, columns: number, items: readonly { id: string }[], saved?: RecipeScrollAnchor) {
  if (!saved) return undefined;
  const index = items.findIndex(({ id }) => id === saved.id);
  if (index < 0) return undefined;
  const row = Math.floor(index / columns);
  const offset = rows.offset(row);
  return offset + Math.max(0, Math.min(saved.inset, rows.offset(row + 1) - offset - 1));
}
