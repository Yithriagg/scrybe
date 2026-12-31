// Fake League client for development: replays a champion select so the app can be tested
// without the real game. Serves the lockfile, HTTPS GETs and the WAMP WebSocket events.
//
//   node dev/mock-lcu.mjs [--blind] [--step 3] [--slots 3]
//   LOL_HELPER_LEAGUE_DIR=/tmp/fake-lol npm run tauri dev
//
// --blind: blind pick in a custom game: no positions, enemy champions hidden.
// --slots: how many editable rune pages fit (the user already has 2): 2 to test a full inventory.
// --game: then plays the game to its end, goes back to the lobby, and cancels a second champion
//   select (dodge). A late session event is sent once the game is starting, like a slow client.
// --miss-end: with --game, sends no event for the end of the game (the app reads the phase itself).
// --from InProgress: with --game, starts in the game (the client restarted during it).
// MOCK_LOCALE=en_GB: the client language (fr_FR by default).
// Writes (rune pages, item sets, spells) are applied to the fake state and printed. --step: seconds between draft steps.
// All data is synthetic, built from the shape of fixtures/champ-select-custom-solo.json.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const blind = args.includes('--blind');
const step = Number(args[args.indexOf('--step') + 1]) || 3;
const game = args.includes('--game');
const missEnd = args.includes('--miss-end');
const from = args.includes('--from') ? args[args.indexOf('--from') + 1] : '';
const slots = args.includes('--slots') ? Number(args[args.indexOf('--slots') + 1]) : 3;
const dir = process.env.LOL_HELPER_LEAGUE_DIR ?? join(tmpdir(), 'fake-lol');
const token = 'mock-token';

mkdirSync(dir, { recursive: true });
const key = join(dir, 'key.pem');
const cert = join(dir, 'cert.pem');
execFileSync(
  'openssl',
  [
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-subj',
    '/CN=127.0.0.1',
    // The app checks the host name: since phase 12 it trusts this certificate in development
    // builds only, read from the same folder.
    '-addext',
    'subjectAltName=IP:127.0.0.1',
    '-days',
    '1',
    '-keyout',
    key,
    '-out',
    cert,
  ],
  { stdio: 'ignore' },
);

// ---- Draft script ---------------------------------------------------------------------------
const POS = ['top', 'jungle', 'middle', 'bottom', 'utility'];
const seat = (cellId, team) => ({
  assignedPosition: team === 1 && !blind ? POS[cellId] : '',
  cellId,
  championId: 0,
  championPickIntent: 0,
  team,
  selectedSkinId: 0,
  spell1Id: 0,
  spell2Id: 0,
  gameName: team === 1 ? `<name-${cellId}>` : '',
  puuid: '',
  summonerId: 0,
});
const session = {
  actions: [],
  bans: { myTeamBans: [], theirTeamBans: [], numBans: 0 },
  isCustomGame: blind,
  hasSimultaneousPicks: blind,
  localPlayerCellId: 0,
  queueId: blind ? 3100 : 400,
  myTeam: [0, 1, 2, 3, 4].map((c) => seat(c, 1)),
  theirTeam: [5, 6, 7, 8, 9].map((c) => seat(c, 2)),
  timer: { phase: 'PLANNING', adjustedTimeLeftInPhase: 30000 },
};
let actionId = 0;
const act = (cell, champ, type, completed) => ({
  actorCellId: cell,
  championId: champ,
  type,
  completed,
  isInProgress: !completed,
  isAllyAction: cell < 5,
  id: actionId++,
});
const pick = (cell, champ, locked = true) => {
  const team = cell < 5 ? session.myTeam : session.theirTeam;
  // In blind pick the real client never shows enemy champions during champion select.
  const hidden = blind && cell >= 5;
  if (!hidden) team.find((s) => s.cellId === cell).championId = champ;
  session.actions.push([act(cell, hidden ? 0 : champ, 'pick', locked)]);
};
const lock = (cell) =>
  session.actions
    .flat()
    .filter((a) => a.actorCellId === cell && a.type === 'pick')
    .forEach((a) => Object.assign(a, { completed: true, isInProgress: false }));

const script = [
  () => (phase = 'Lobby'),
  () => (phase = 'ChampSelect'),
  () => {
    session.myTeam[0].championPickIntent = 83;
    session.myTeam[3].championPickIntent = 222;
  },
  () => {
    session.timer.phase = 'BAN_PICK';
    session.timer.adjustedTimeLeftInPhase = 30000;
    session.actions.push([
      act(0, 39, 'ban', true),
      act(1, 23, 'ban', true),
      act(5, 92, 'ban', true),
      act(6, 58, 'ban', true),
    ]);
  },
  () => {
    pick(1, 64);
  },
  () => {
    pick(5, 51);
    pick(6, 122);
  }, // Caitlyn and Darius: picked out of lane order on purpose.
  () => {
    pick(2, 103);
    pick(0, 83, false);
  }, // The user hovers Yorick.
  () => {
    pick(7, 254);
    pick(8, 117);
  },
  () => {
    lock(0);
    pick(3, 222);
  },
  () => {
    pick(9, 61);
    pick(4, 89);
  },
  () => {
    session.timer.phase = 'FINALIZATION';
    session.timer.adjustedTimeLeftInPhase = 25000;
  },
];
const to = (next) => () => (phase = next);
const gameSteps = [
  to('GameStart'),
  () => {
    phase = 'InProgress';
    publish('/lol-champ-select/v1/session', 'Update', session); // Late on purpose.
  },
  to('InProgress'),
  to('WaitingForStats'),
  to('PreEndOfGame'),
  to('EndOfGame'),
  to('Lobby'),
  () => {
    phase = 'ChampSelect';
    session.actions = [];
    [...session.myTeam, ...session.theirTeam].forEach((s) => {
      s.championId = 0;
      s.championPickIntent = 0;
    });
    session.timer = { phase: 'PLANNING', adjustedTimeLeftInPhase: 30000 };
  },
  () => {
    session.myTeam[0].championPickIntent = 75;
  },
  to('Matchmaking'),
];
if (game) script.push(...gameSteps);
if (from) script.splice(0, script.length, to(from), ...gameSteps.slice(2));

// ---- Things the app may write (SPEC §7) ------------------------------------------------------
let nextPageId = 100;
const pages = [
  {
    id: 1,
    name: 'Ma page',
    isEditable: true,
    isDeletable: true,
    current: true,
    primaryStyleId: 8000,
    subStyleId: 8100,
    selectedPerkIds: [8005, 9111, 9104, 8014, 8139, 8135, 5005, 5008, 5011],
  },
  {
    id: 2,
    name: 'Page ARAM',
    isEditable: true,
    isDeletable: true,
    current: false,
    primaryStyleId: 8200,
    subStyleId: 8300,
    selectedPerkIds: [8214, 8226, 8210, 8237, 8345, 8347, 5008, 5008, 5011],
  },
  {
    id: 50,
    name: 'Précision (préréglage)',
    isEditable: false,
    isDeletable: false,
    current: false,
    primaryStyleId: 8000,
    subStyleId: 8400,
    selectedPerkIds: [],
  },
];
const itemSets = {
  accountId: 424242,
  timestamp: 1,
  itemSets: [
    {
      uid: 'user-set',
      title: 'Mon set perso',
      associatedChampions: [83],
      associatedMaps: [11],
      blocks: [],
    },
  ],
};
const current = () => pages.find((p) => p.current) ?? pages[0];
const setCurrent = (id) => pages.forEach((p) => (p.current = p.id === id));
const write = (what) => console.log(`WRITE ${what}`);

// ---- HTTPS + WebSocket ------------------------------------------------------------------------
let phase = 'None';
let sockets = [];
const frame = (text) => {
  const body = Buffer.from(text);
  const head =
    body.length < 126
      ? Buffer.from([0x81, body.length])
      : body.length < 65536
        ? Buffer.from([0x81, 126, body.length >> 8, body.length & 255])
        : null;
  if (!head) throw new Error('frame too big');
  return Buffer.concat([head, body]);
};
const publish = (uri, eventType, data) => {
  const topic = `OnJsonApiEvent${uri.replaceAll('/', '_').replaceAll('-', '-')}`;
  const message = frame(JSON.stringify([8, topic, { uri, eventType, data }]));
  sockets.forEach((s) => s.write(message));
};
const authorized = (req) =>
  req.headers.authorization === `Basic ${Buffer.from(`riot:${token}`).toString('base64')}`;

const server = createServer(
  { key: readFileSync(key), cert: readFileSync(cert) },
  async (req, res) => {
    if (!authorized(req)) return res.writeHead(401).end();
    const send = (status, body) =>
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : null;
    const { method, url } = req;
    if (url === '/lol-gameflow/v1/gameflow-phase') return send(200, phase);
    if (url === '/riotclient/region-locale')
      return send(200, { locale: process.env.MOCK_LOCALE ?? 'fr_FR', region: 'EUW' });
    // Rune pages.
    if (url === '/lol-perks/v1/pages' && method === 'GET') return send(200, pages);
    if (url === '/lol-perks/v1/inventory') return send(200, { ownedPageCount: slots });
    if (url === '/lol-perks/v1/currentpage' && method === 'GET') return send(200, current());
    if (url === '/lol-perks/v1/currentpage' && method === 'PUT') {
      write(`current rune page ${body}`);
      setCurrent(body);
      return send(204, null);
    }
    if (url === '/lol-perks/v1/pages' && method === 'POST') {
      if (pages.filter((p) => p.isEditable).length >= slots)
        return send(400, { message: 'Max pages reached' });
      const page = { ...body, id: nextPageId++, isEditable: true, isDeletable: true };
      pages.push(page);
      if (body.current) setCurrent(page.id);
      write(`create rune page ${page.id} ${JSON.stringify(body)}`);
      return send(200, page);
    }
    const pageMatch = url.match(/^\/lol-perks\/v1\/pages\/(\d+)$/);
    if (pageMatch && method === 'PUT') {
      const page = pages.find((p) => p.id === Number(pageMatch[1]));
      if (!page?.isEditable) return send(400, { message: 'Not editable' });
      Object.assign(page, body);
      if (body.current) setCurrent(page.id);
      write(`update rune page ${page.id} ${JSON.stringify(body)}`);
      return send(201, page);
    }
    // Item sets.
    if (url === '/lol-summoner/v1/current-summoner')
      return send(200, { summonerId: 777, gameName: '<name-me>' });
    if (url === '/lol-item-sets/v1/item-sets/777/sets' && method === 'GET')
      return send(200, itemSets);
    if (url === '/lol-item-sets/v1/item-sets/777/sets' && method === 'PUT') {
      itemSets.itemSets = body.itemSets;
      write(`item sets: ${body.itemSets.map((s) => s.title).join(' | ')}`);
      return send(201, null);
    }
    // Spells.
    if (url === '/lol-champ-select/v1/session/my-selection' && method === 'PATCH') {
      if (phase !== 'ChampSelect') return send(404, { message: 'No active delegate' });
      const me = session.myTeam.find((s) => s.cellId === session.localPlayerCellId);
      Object.assign(me, { spell1Id: body.spell1Id, spell2Id: body.spell2Id });
      write(`spells D=${body.spell1Id} F=${body.spell2Id}`);
      publish('/lol-champ-select/v1/session', 'Update', session);
      return send(204, null);
    }
    if (url === '/lol-champ-select/v1/session')
      return phase === 'ChampSelect'
        ? send(200, session)
        : send(404, { message: 'No active delegate' });
    send(404, { message: 'not mocked' });
  },
);
server.on('upgrade', (req, socket) => {
  if (!authorized(req)) return socket.destroy();
  const accept = createHash('sha1')
    .update(`${req.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
    .digest('base64');
  socket.write(
    `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
  );
  sockets.push(socket);
  socket.on('data', (buf) => {
    if ((buf[0] & 0x0f) === 8) socket.end();
  }); // Subscriptions are ignored; close frames end.
  socket.on('close', () => (sockets = sockets.filter((s) => s !== socket)));
  socket.on('error', () => {});
});
server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  writeFileSync(join(dir, 'lockfile'), `LeagueClient:${process.pid}:${port}:${token}:https`);
  console.log(`Fake client on 127.0.0.1:${port}, lockfile in ${dir}${blind ? ' (blind)' : ''}`);
  let i = 0;
  const timer = setInterval(() => {
    const before = phase;
    script[i++]();
    const ending = ['WaitingForStats', 'PreEndOfGame', 'EndOfGame'].includes(phase);
    const phaseEvent = (value) => publish('/lol-gameflow/v1/gameflow-phase', 'Update', value);
    if (phase === 'ChampSelect' && before !== 'ChampSelect') {
      // The order seen with the real client (31 December 2026): the session, then a late phase.
      publish('/lol-champ-select/v1/session', 'Create', session);
      setTimeout(() => {
        phaseEvent('ReadyCheck');
        phaseEvent('ChampSelect');
      }, 50);
    } else {
      if (phase !== before && !(missEnd && ending)) phaseEvent(phase);
      if (phase === 'ChampSelect') publish('/lol-champ-select/v1/session', 'Update', session);
      if (before === 'ChampSelect' && phase !== before)
        setTimeout(() => publish('/lol-champ-select/v1/session', 'Delete', { actions: [] }), 50);
    }
    console.log(`step ${i}/${script.length}: ${phase}`);
    if (i === script.length) clearInterval(timer);
  }, step * 1000);
});
const quit = () => {
  rmSync(join(dir, 'lockfile'), { force: true });
  process.exit(0);
};
process.on('SIGINT', quit);
process.on('SIGTERM', quit);
