export interface EntryLink {
  label: string;
  targetId?: string;
  url?: string;
}

export interface EntryImage {
  url: string;
  caption: string;
}

interface EntryText {
  text: string;
  links?: EntryLink[];
}

type EntryBlock =
  | ({ type: 'text' } & EntryText)
  | { type: 'list'; ordered: boolean; items: ({ depth: number; images?: EntryImage[] } & EntryText)[] }
  | { type: 'table'; columns: string[]; rows: string[][] };

export interface EntrySection {
  kind: string;
  headings: string[];
  blocks: EntryBlock[];
  images?: (EntryImage & { beforeBlock: number })[];
}

interface BaseEntry {
  id: string;
  name: string;
  titleLinks?: EntryLink[];
  sections: EntrySection[];
  source: { path: string; url: string };
}

type Recipe = BaseEntry & { type: 'recipe'; hasMethod: boolean };
type Ingredient = BaseEntry & { type: 'ingredient'; componentsStatus: 'partially-documented' | 'undisclosed' };

export type Entry = Recipe | Ingredient;
