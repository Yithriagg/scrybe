import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  highlight,
  matchesAll,
  renderBlocks,
  renderGuide,
  renderInline,
  searchWords,
  slugify,
} from './markdown';

describe('escaping', () => {
  it('escapes the five HTML characters', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });

  it('never lets raw HTML through', () => {
    const html = renderBlocks('<script>alert(1)</script>\n\n- <img src=x onerror=y>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;');
  });

  it('escapes code spans without formatting them', () => {
    expect(renderInline('run `a **b** <c>`')).toBe('run <code>a **b** &lt;c&gt;</code>');
  });
});

describe('inline formatting', () => {
  it('renders bold, italic and code', () => {
    expect(renderInline('**gras**, *penché*, _aussi_ et `code`')).toBe(
      '<strong>gras</strong>, <em>penché</em>, <em>aussi</em> et <code>code</code>',
    );
  });

  it('leaves underscores inside words alone', () => {
    expect(renderInline('lol_helper et snake_case_name')).toBe('lol_helper et snake_case_name');
  });

  it('keeps only the text of relative links', () => {
    expect(renderInline('voir [le guide](../import/README.fr.md).')).toBe('voir le guide.');
  });

  it('shows external links as text with their address, never as a link', () => {
    const html = renderInline('[Riot](https://example.com/a?b=1&c=2)');
    expect(html).toBe('Riot (https://example.com/a?b=1&amp;c=2)');
    expect(html).not.toContain('<a');
  });
});

describe('blocks', () => {
  it('joins paragraph lines and separates paragraphs', () => {
    expect(renderBlocks('un\ndeux\n\ntrois')).toBe('<p>un deux</p><p>trois</p>');
  });

  it('renders bullet and numbered lists, nested by indentation', () => {
    expect(renderBlocks('1. un\n   - a\n   - b\n2. deux')).toBe(
      '<ol><li>un<ul><li>a</li><li>b</li></ul></li><li>deux</li></ol>',
    );
    expect(renderBlocks('- x\n- y')).toBe('<ul><li>x</li><li>y</li></ul>');
  });

  it('renders block quotes and sub-headings', () => {
    expect(renderBlocks('> note **ici**')).toBe(
      '<blockquote><p>note <strong>ici</strong></p></blockquote>',
    );
    expect(renderBlocks('### Les tags')).toBe('<h4>Les tags</h4>');
  });
});

describe('guide', () => {
  const guide = renderGuide(
    '# Mon guide\n\nIntro.\n\n## Premier pas\nTexte **un**.\n\n### Détail\n- a\n\n## Premier pas\nEncore.',
  );

  it('splits the title, intro and sections', () => {
    expect(guide.title).toBe('Mon guide');
    expect(guide.intro).toBe('<p>Intro.</p>');
    expect(guide.sections.map((s) => s.title)).toEqual(['Premier pas', 'Premier pas']);
    expect(guide.sections[0]!.html).toBe(
      '<p>Texte <strong>un</strong>.</p><h4>Détail</h4><ul><li>a</li></ul>',
    );
    expect(guide.sections[0]!.text).toBe('Texte un. Détail a');
  });

  it('gives each section a unique id', () => {
    expect(guide.sections.map((s) => s.id)).toEqual(['guide-premier-pas', 'guide-premier-pas-2']);
    expect(slugify('Champions et tags → Règles !')).toBe('champions-et-tags-regles');
  });

  it.each(['fr', 'en'])('renders the real %s guide', (lang) => {
    const text = readFileSync(join(__dirname, `../../docs/user/GUIDE.${lang}.md`), 'utf8');
    const real = renderGuide(text);
    expect(real.title).toContain('Scrybe');
    expect(real.sections.length).toBeGreaterThan(4);
    for (const section of real.sections) {
      expect(section.html).not.toMatch(/\*\*|<a /);
      expect(section.text).not.toMatch(/^#|\n#/);
    }
  });
});

describe('search', () => {
  it('ignores case and accents and needs every word', () => {
    const words = searchWords('  REGLES  été ');
    expect(words).toEqual(['regles', 'ete']);
    expect(matchesAll('Les règles de l’Été', words)).toBe(true);
    expect(matchesAll('Les règles', words)).toBe(false);
  });

  it('highlights matches in text only, keeping accents and escaping', () => {
    expect(highlight('<p class="regle">Les <strong>règles</strong> &amp; co</p>', ['regle'])).toBe(
      '<p class="regle">Les <strong><mark>règle</mark>s</strong> &amp; co</p>',
    );
    expect(highlight('<p>a &lt;b&gt;</p>', ['b'])).toBe('<p>a &lt;<mark>b</mark>&gt;</p>');
    expect(highlight('<p>x</p>', [])).toBe('<p>x</p>');
  });

  it('merges overlapping matches', () => {
    expect(highlight('abcd', ['abc', 'bcd'])).toBe('<mark>abcd</mark>');
  });
});
