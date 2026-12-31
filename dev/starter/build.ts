/**
 * Builds the starter data shipped to other players (PLAN phase 8) from the user's own data:
 * - data/starter/depart.json: tags, lanes and tags of every champion, general rules and their sets;
 * - data/starter/exemple-<champion>.json: the user's rules and sets for one champion.
 * Never the pool, settings or backups, and nothing imported from a third-party guide (the Yorick
 * guide by Kampsycho stays the user's own). The user reviews the files before they are committed.
 *
 * Run in WSL: npm run starter (reads ~/.local/share/com.scrybe.desktop/data/user-data.json,
 * or the file in STARTER_FROM). The files are written in French ("language": "fr"); the script
 * then runs npm run starter:en (dev/starter/translate.ts), which writes the English copies
 * data/starter/<name>.en.json from dev/starter/en-texts.json and fails if a French text has no
 * English text there: update en-texts.json after any change to the French texts.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { it } from 'vitest';
import { exportPack } from '../../src/engine/pack';
import type { UserData } from '../../src/lib/model';

const FROM =
  process.env.STARTER_FROM ?? `${homedir()}/.local/share/com.scrybe.desktop/data/user-data.json`;
const OUT = 'data/starter';
const AUTHOR = 'Scrybe';

/** Elements that come from a third-party guide, never shipped. */
const thirdParty = (x: { source?: string; origin?: string; id: string }) =>
  !!x.origin || /kampsycho/i.test(x.source ?? '') || x.id.startsWith('kg_');

function own(data: UserData): UserData {
  return {
    ...data,
    rules: data.rules.filter((r) => !thirdParty(r)),
    sets: data.sets.filter((s) => !thirdParty(s)),
    pool: [],
  };
}

/** Writes a French pack, with its language right after the patch (or the description). */
function write(name: string, pack: object) {
  const after = 'patch' in pack ? 'patch' : 'description';
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(pack)) {
    out[k] = v;
    if (k === after) out.language = 'fr';
  }
  writeFileSync(`${OUT}/${name}`, `${JSON.stringify(out, null, 2)}\n`);
}

it('builds the starter data', () => {
  const current = own(JSON.parse(readFileSync(FROM, 'utf8')) as UserData);
  const patch = current.gameVersion;
  write(
    'depart.json',
    exportPack(
      current,
      { champions: ['*'], everything: true },
      {
        id: 'depart',
        title: 'Pack de départ',
        author: AUTHOR,
        description:
          'Tags, lanes et tags de tous les champions, et règles générales valables pour tous les champions. À compléter avec tes propres règles.',
        ...(patch && { patch }),
      },
    ),
  );
  // Not Yorick: in the app, the user's own Yorick rules were replaced by a guide. Its example file
  // was made from the prototype and is now edited by hand.
  const examples = [
    ['DrMundo', 'dr-mundo'],
    ['Nasus', 'nasus'],
    ['Gnar', 'gnar'],
  ] as const;
  for (const [champ, slug] of examples) {
    write(
      `exemple-${slug}.json`,
      exportPack(
        current,
        { champions: [champ] },
        {
          id: `exemple-${slug}`,
          title: `Exemple : ${champ === 'DrMundo' ? 'Dr. Mundo' : champ}`,
          author: AUTHOR,
          description:
            'Règles d’exemple pour voir comment en écrire. Modifie-les ou supprime-les librement.',
          ...(patch && { patch }),
        },
      ),
    );
  }
});
