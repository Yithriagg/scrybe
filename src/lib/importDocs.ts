/**
 * The guide import documentation inside the app (PLAN phase 15): the same files as in docs/import,
 * joined in one text to give to an AI with the guide. Nothing to download or look for elsewhere.
 */
import exampleEn from '../../docs/import/example-guide.en.json?raw';
import exampleFr from '../../docs/import/exemple-guide.json?raw';
import formatEn from '../../docs/import/FORMAT.en.md?raw';
import formatFr from '../../docs/import/FORMAT.fr.md?raw';
import schema from '../../docs/import/pack.schema.json?raw';
import promptEn from '../../docs/import/PROMPT.en.md?raw';
import promptFr from '../../docs/import/PROMPT.fr.md?raw';
import type { Lang } from './i18n.svelte';

const FILES = {
  fr: {
    prompt: promptFr,
    format: ['FORMAT.fr.md', formatFr],
    example: ['exemple-guide.json', exampleFr],
  },
  en: {
    prompt: promptEn,
    format: ['FORMAT.en.md', formatEn],
    example: ['example-guide.en.json', exampleEn],
  },
} as const;

/** The example file, to look at or to try the import with. */
export function exampleFile(lang: Lang): { name: string; content: string } {
  const [name, content] = FILES[lang].example;
  return { name, content };
}

/** Everything the AI needs except the guide: the request, then the files it mentions. */
export function conversionText(lang: Lang): string {
  const { prompt, format, example } = FILES[lang];
  // The lines before the first rule are for the reader of the repository, not for the AI.
  const request = prompt.slice(prompt.indexOf('\n---\n') + 5).trim();
  const files = [format, ['pack.schema.json', schema], example] as const;
  return [request, ...files.map(([name, text]) => `===== ${name} =====\n\n${text.trim()}`)].join(
    '\n\n',
  );
}
