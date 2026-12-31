/**
 * A tiny Markdown renderer for our own user guides (docs/user/GUIDE.*.md), shown in the Help tab
 * (PLAN phase 11). It handles only what the guides use: headings, paragraphs, bullet and numbered
 * lists (nested by indentation), block quotes, bold, italic, code and links. All text is escaped.
 *
 * Links: external http(s) links are shown as their text followed by the address, because a link
 * would navigate the app window away. Relative links point to other files of the repository,
 * which make no sense inside the app: only their text is kept.
 */

/** One `##` section of the guide. */
export interface GuideSection {
  /** Unique element id, safe to use in the page. */
  id: string;
  /** Plain title text. */
  title: string;
  /** Rendered body, `###` headings included. */
  html: string;
  /** Plain text of the body, for the search. */
  text: string;
}

export interface Guide {
  /** The `#` title, plain text. */
  title: string;
  /** Rendered text before the first `##` heading. */
  intro: string;
  sections: GuideSection[];
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

const decodeHtml = (text: string): string =>
  text.replace(/&(amp|lt|gt|quot|#39);/g, (m) => {
    const found = Object.entries(ENTITIES).find(([, entity]) => entity === m);
    return found ? found[0] : m;
  });

/** The plain text of rendered HTML. */
export const plainText = (html: string): string =>
  decodeHtml(html.replace(/<\/?(strong|em|code|mark)>/g, '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

/** Strips Markdown inline markers from a heading, for a plain title. */
const plainInline = (text: string): string => plainText(renderInline(text));

function link(text: string, url: string): string {
  if (/^https?:\/\//i.test(url)) {
    const address = escapeHtml(url);
    return text === address ? address : `${text} (${address})`;
  }
  return text;
}

function formatText(escaped: string): string {
  return escaped
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text: string, url: string) =>
      link(text, decodeHtml(url)),
    )
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?![*\w])/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_(?!\s)([^_]+?)_(?!\w)/g, '$1<em>$2</em>');
}

/** Renders one line of inline Markdown. Code spans are kept as they are. */
export function renderInline(text: string): string {
  return text
    .split(/(`[^`]+`)/)
    .map((part, i) =>
      i % 2 === 1 ? `<code>${escapeHtml(part.slice(1, -1))}</code>` : formatText(escapeHtml(part)),
    )
    .join('');
}

interface ListItem {
  indent: number;
  ordered: boolean;
  text: string;
}

const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

function renderList(items: ListItem[], start: number): [string, number] {
  const { indent, ordered } = items[start]!;
  const tag = ordered ? 'ol' : 'ul';
  let html = `<${tag}>`;
  let i = start;
  while (i < items.length && items[i]!.indent === indent) {
    let item = renderInline(items[i]!.text);
    i++;
    if (i < items.length && items[i]!.indent > indent) {
      const [nested, next] = renderList(items, i);
      item += nested;
      i = next;
    }
    html += `<li>${item}</li>`;
  }
  return [`${html}</${tag}>`, i];
}

/** Renders Markdown blocks (no `#`/`##` handling: they are split off by `renderGuide`). */
export function renderBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = Math.min(heading[1]!.length + 1, 6);
      out.push(`<h${level}>${renderInline(heading[2]!.trim())}</h${level}>`);
      i++;
      continue;
    }
    if (line.startsWith('>')) {
      const quoted: string[] = [];
      while (i < lines.length && lines[i]!.startsWith('>'))
        quoted.push(lines[i++]!.replace(/^>\s?/, ''));
      out.push(`<blockquote>${renderBlocks(quoted.join('\n'))}</blockquote>`);
      continue;
    }
    if (LIST_ITEM.test(line)) {
      const items: ListItem[] = [];
      while (i < lines.length && lines[i]!.trim()) {
        const m = LIST_ITEM.exec(lines[i]!);
        if (m) items.push({ indent: m[1]!.length, ordered: /\d/.test(m[2]!), text: m[3]! });
        else if (/^\s/.test(lines[i]!)) items[items.length - 1]!.text += ` ${lines[i]!.trim()}`;
        else break;
        i++;
      }
      let at = 0;
      while (at < items.length) {
        const [html, next] = renderList(items, at);
        out.push(html);
        at = next;
      }
      continue;
    }
    const paragraph: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !/^(#{1,6}\s|>)/.test(lines[i]!) &&
      !LIST_ITEM.test(lines[i]!)
    )
      paragraph.push(lines[i++]!.trim());
    out.push(`<p>${renderInline(paragraph.join(' '))}</p>`);
  }
  return out.join('');
}

/** A lowercase id made of ASCII letters, digits and dashes. */
export function slugify(text: string): string {
  return (
    normalize(text)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'section'
  );
}

/** Splits a guide into its title, intro and `##` sections. */
export function renderGuide(markdown: string): Guide {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  let title = '';
  const intro: string[] = [];
  const parts: { title: string; lines: string[] }[] = [];
  for (const line of lines) {
    const h1 = /^#\s+(.*)$/.exec(line);
    const h2 = /^##\s+(.*)$/.exec(line);
    if (h1 && !title && !parts.length) title = plainInline(h1[1]!.trim());
    else if (h2) parts.push({ title: h2[1]!.trim(), lines: [] });
    else (parts.length ? parts[parts.length - 1]!.lines : intro).push(line);
  }
  const used = new Set<string>();
  const sections = parts.map((part) => {
    const base = `guide-${slugify(part.title)}`;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    const html = renderBlocks(part.lines.join('\n'));
    return { id, title: plainInline(part.title), html, text: plainText(html) };
  });
  return { title, intro: renderBlocks(intro.join('\n')), sections };
}

/** Lowercase text without accents, for searches that ignore case and accents. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** The normalized words of a search query. */
export const searchWords = (query: string): string[] =>
  normalize(query).split(/\s+/).filter(Boolean);

/** Whether `text` contains every word, ignoring case and accents. */
export function matchesAll(text: string, words: string[]): boolean {
  const haystack = normalize(text);
  return words.every((word) => haystack.includes(word));
}

/** Wraps the matches of `words` in plain `text` with `<mark>`, and escapes the rest. */
function markText(text: string, words: string[]): string {
  // Normalizing can change the length (é is two characters in NFD), so keep, for each character
  // of the normalized text, the index of the original character it comes from.
  const chars = [...text];
  let normalized = '';
  const origin: number[] = [];
  chars.forEach((c, index) => {
    const n = normalize(c);
    normalized += n;
    for (let k = 0; k < n.length; k++) origin.push(index);
  });
  const marked = new Array<boolean>(chars.length).fill(false);
  for (const word of words) {
    for (let at = normalized.indexOf(word); at >= 0; at = normalized.indexOf(word, at + 1))
      for (let k = at; k < at + word.length; k++) marked[origin[k]!] = true;
  }
  let html = '';
  let open = false;
  chars.forEach((c, index) => {
    if (marked[index] !== open) {
      html += open ? '</mark>' : '<mark>';
      open = !open;
    }
    html += escapeHtml(c);
  });
  return open ? `${html}</mark>` : html;
}

/** Highlights `words` in rendered HTML, only in text, never inside tags. */
export function highlight(html: string, words: string[]): string {
  if (!words.length) return html;
  return html
    .split(/(<[^>]*>)/)
    .map((part, i) => (i % 2 === 1 ? part : markText(decodeHtml(part), words)))
    .join('');
}
