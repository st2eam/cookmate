import { posix } from 'node:path';
import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: true });
const sectionKinds = new Map([
  ['配料', 'ingredients'], ['原料', 'ingredients'], ['已知成分', 'components'],
  ['步骤', 'method'], ['营养成分', 'nutrition'], ['品类', 'varieties'],
  ['官方视频', 'media'],
]);

function sectionKind(headings) {
  for (const { title } of headings.toReversed()) {
    const kind = sectionKinds.get(title.replace(/[:：]\s*$/u, ''));
    if (kind) return kind;
  }
  return 'notes';
}

function readBlocks(tokens) {
  const starts = tokens.flatMap((token, index) =>
    token.level === 0 && token.nesting !== -1 ? [index] : []);
  return starts.map((start, index) => tokens.slice(start, starts[index + 1]));
}

export function parseDocument(body, sourcePath, recordsByPath, trackedPaths) {
  const sections = [];
  const media = [];
  const issues = [];
  const headings = [];
  let name = '';
  let titleLinks;
  let section;

  function report(code, token, detail) {
    const line = token.map ? token.map[0] + 1 : undefined;
    issues.push({ code, line, detail });
  }

  function resolvePath(href) {
    const encodedPath = href.split(/[?#]/u, 1)[0];
    let path = encodedPath;
    try {
      path = decodeURIComponent(encodedPath);
    } catch {
      // A literal percent sign can occur in an upstream filename.
    }
    return posix.resolve('/', posix.dirname(sourcePath), path).slice(1).normalize('NFC');
  }

  function readInline(token) {
    let text = '';
    const links = [];
    const images = [];
    let pendingLink;
    for (const child of token.children) {
      switch (child.type) {
        case 'text':
        case 'code_inline':
        case 'html_inline':
          text += child.content;
          break;
        case 'softbreak':
        case 'hardbreak':
          text += '\n';
          break;
        case 'link_open':
          pendingLink = { href: child.attrGet('href'), start: text.length };
          break;
        case 'link_close': {
          const { href, start } = pendingLink;
          const label = text.slice(start);
          if (/^https?:\/\//iu.test(href)) {
            links.push({ label, url: href });
          } else if (href && !href.startsWith('#')) {
            const path = resolvePath(href);
            const target = recordsByPath.get(path);
            if (target) links.push({ label, targetId: target.id });
            else report('unresolved-link', token, path);
          }
          pendingLink = undefined;
          break;
        }
        case 'image': {
          const path = resolvePath(child.attrGet('src'));
          const titles = headings.map(({ title }) => title);
          const label = child.content.trim();
          media.push({ type: 'image', label, path, headings: titles });
          if (trackedPaths.has(path) && /^images\/[^/]+\.(?:png|jpe?g|webp|gif|avif)$/iu.test(path)) {
            const variant = titles.at(-1);
            const caption = child.attrGet('title') || (variant && label === name ? `${label}（${variant}）` : label);
            images.push({ type: 'image', path, caption: caption || variant || name });
          } else {
            report('unresolved-image', token, path);
          }
          break;
        }
      }
    }
    return { text: text.trim(), ...(links.length ? { links } : {}), images };
  }

  function readList(tokens, ordered) {
    const items = [];
    const activeItems = [];
    for (const token of tokens) {
      if (token.type === 'list_item_open') {
        const item = { depth: activeItems.length, text: '' };
        items.push(item);
        activeItems.push(item);
      } else if (token.type === 'list_item_close') {
        activeItems.pop();
      } else if (token.type === 'inline') {
        const item = activeItems.at(-1);
        const { text, links, images } = readInline(token);
        if (images.length) item.images = [...(item.images ?? []), ...images];
        if (text) item.text = [item.text, text].filter(Boolean).join('\n');
        if (links) item.links = [...(item.links ?? []), ...links];
      }
    }
    return { type: 'list', ordered, items };
  }

  function readTable(tokens) {
    const rows = [];
    for (const token of tokens) {
      if (token.type === 'tr_open') rows.push([]);
      if (token.type === 'inline') rows.at(-1).push(readInline(token).text);
    }
    const [columns, ...values] = rows;
    return { type: 'table', columns, rows: values };
  }

  function readContent(token, tokens) {
    switch (token.type) {
      case 'paragraph_open':
      case 'blockquote_open':
        return tokens.filter(({ type }) => type === 'inline').map(readInline)
          .flatMap(({ text, links, images }) => [
            ...(text ? [{ type: 'text', text, ...(links ? { links } : {}) }] : []),
            ...images,
          ]);
      case 'bullet_list_open':
      case 'ordered_list_open':
        return [readList(tokens, token.type === 'ordered_list_open')];
      case 'table_open':
        return [readTable(tokens)];
      case 'html_block': {
        const embed = token.content.match(/^<iframe\s+[^>]*\bsrc="((?:https?:)?\/\/[^"<>]+)"[^>]*><\/iframe>\s*$/iu);
        if (embed) {
          const url = embed[1].startsWith('//') ? `https:${embed[1]}` : embed[1];
          media.push({ type: 'video', url, headings: headings.map(({ title }) => title) });
          return [];
        }
        break;
      }
      case 'hr':
        return [];
    }
    report('unrecognized-block', token, token.type);
    return [{ type: 'text', text: body.split('\n').slice(...token.map).join('\n').trim() }];
  }

  for (const tokens of readBlocks(markdown.parse(body, {}))) {
    const [token, next] = tokens;
    if (token.type === 'heading_open') {
      const level = Number(token.tag.slice(1));
      const { text: title, links } = readInline(next);
      if (level === 1 && !name) {
        name = title;
        titleLinks = links;
      } else {
        while (headings.length && headings.at(-1).level >= level) headings.pop();
        headings.push({ level, title });
      }
      section = undefined;
      continue;
    }

    const blocks = readContent(token, tokens);
    if (blocks.length === 0) continue;
    if (!section) {
      const kind = sectionKind(headings);
      section = { kind, headings: headings.map(({ title }) => title), blocks: [] };
      sections.push(section);
    }
    section.blocks.push(...blocks);
  }

  if (!name) throw new Error(`Missing recipe title: ${sourcePath}`);
  return { name, titleLinks, sections, media, issues };
}
