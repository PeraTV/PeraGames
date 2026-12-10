'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const names = { heroic: 'Heroic', lutris: 'Lutris', faugus: 'Faugus Launcher' };
const flatpaks = { heroic: 'com.heroicgameslauncher.hgl', lutris: 'net.lutris.Lutris', faugus: 'io.github.Faugus.faugus-launcher' };
const heroicManifests = [
  ['legendary', ['legendaryConfig', 'legendary', 'installed.json']],
  ['gog', ['gog_store', 'installed.json']],
  ['nile', ['nile_config', 'installed.json']]
];
const heroicOrigins = { legendary: 'epic', gog: 'gog', nile: 'amazon' };
const safeId = value => /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,199}$/.test(String(value ?? ''));
const isLauncherImport = provider => Object.hasOwn(names, provider);
const supportsLauncherImport = (provider, platform) => isLauncherImport(provider) &&
  (platform === 'linux' || (provider === 'heroic' && ['win32', 'darwin'].includes(platform)));

function jsonRows(json) {
  const body = json?.installed ?? json?.games ?? json?.library ?? json;
  if (Array.isArray(body)) return body.slice(0, 10000).map(row => [undefined, row]);
  return body && typeof body === 'object' ? Object.entries(body).slice(0, 10000) : [];
}

function reference(provider, value, title, runner, variant) {
  const name = typeof title === 'string' && title.trim().replace(/[\r\n\0]/g, ' ').slice(0, 160);
  if (!name || !safeId(value)) return;
  const gameId = String(value);
  return {
    id: ['imported', provider, runner || '', gameId, variant].join(':'),
    name, source: names[provider], external: { provider, gameId, runner, variant }
  };
}

function parseHeroic(manifest, runner, library, variant) {
  if (!Object.hasOwn(heroicOrigins, runner)) return [];
  const titles = new Map(jsonRows(library).map(([key, game]) =>
    [String(game?.app_name || game?.appName || key), game?.title || game?.name]));
  return jsonRows(manifest).flatMap(([key, row]) => {
    if (!row || typeof row !== 'object' || row.is_dlc || row.isDlc || row.install?.is_dlc) return [];
    const id = row.app_name || row.appName || row.app_id || row.id || key;
    const folder = row.install_path || row.instapp_path || row.installPath || row.install?.install_path;
    const title = row.title || row.name || titles.get(String(id)) || (typeof folder === 'string' && path.basename(folder));
    const game = reference('heroic', id, title, runner, variant);
    return game ? [game] : [];
  });
}

function parseFaugus(manifest, variant) {
  return jsonRows(manifest).flatMap(([key, row]) => {
    if (!row || row.hidden === true || row.hidden === 'True') return [];
    const id = row.gameid || row.game_id || row.id || key;
    const game = reference('faugus', id, row.title || row.name || row.game_name || row.display_name, undefined, variant);
    return game ? [game] : [];
  });
}

function parseLutris(file, variant) {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(file, { readOnly: true, allowExtension: false });
  try {
    return db.prepare('SELECT id, name FROM games WHERE installed = 1 ORDER BY name LIMIT 10000').all()
      .flatMap(row => {
        const game = /^\d+$/.test(String(row.id)) && reference('lutris', row.id, row.name, undefined, variant);
        return game ? [game] : [];
      });
  } finally { db.close(); }
}

async function readJson(file) {
  try {
    const info = await fs.stat(file);
    if (!info.isFile() || info.size > 16 * 1024 * 1024) throw new Error('Invalid launcher manifest');
    return JSON.parse((await fs.readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return undefined;
    throw error;
  }
}

async function scanLauncherLibraries(provider, { platform, home, appData, env, folder }) {
  if (!supportsLauncherImport(provider, platform)) throw new Error('Este importador não está disponível neste sistema.');
  const flatpak = path.join(home, '.var', 'app', flatpaks[provider]);
  const dataRoots = [...new Set([env.XDG_DATA_HOME, path.join(home, '.local', 'share')].filter(Boolean))];
  const configRoots = [...new Set([env.XDG_CONFIG_HOME, path.join(home, '.config')].filter(Boolean))];
  const results = [];
  const sources = [];
  const roots = provider === 'heroic' ? [
    ...(platform === 'linux' ? configRoots.map(config => [path.join(config, 'heroic'), 'native']) :
      [[path.join(appData, 'heroic'), 'native']]),
    ...(platform === 'linux' ? [[path.join(flatpak, 'config', 'heroic'), 'flatpak']] : [])
  ] : provider === 'lutris' ? [
    ...dataRoots.map(data => [path.join(data, 'lutris'), 'native']),
    [path.join(flatpak, 'data', 'lutris'), 'flatpak']
  ] : [
    ...[...new Set([...dataRoots, ...configRoots])].map(root => [path.join(root, 'faugus-launcher'), 'native']),
    ...['data', 'config'].map(root => [path.join(flatpak, root, 'faugus-launcher'), 'flatpak'])
  ];
  for (const [root, variant] of folder ? [[folder, folder.startsWith(flatpak + path.sep) ? 'flatpak' : 'native']] : roots) {
    const initialCount = results.length;
    let found = false;
    let failed = false;
    try {
      if (provider === 'heroic') {
        for (const [runner, relative] of heroicManifests) {
          try {
            const manifest = await readJson(path.join(root, ...relative));
            if (manifest === undefined) continue;
            found = true;
            const library = await readJson(path.join(root, 'store_cache', runner + '_library.json')).catch(() => undefined);
            results.push(...parseHeroic(manifest, runner, library, variant));
          } catch { failed = true; }
        }
      } else if (provider === 'faugus') {
        const manifest = await readJson(path.join(root, 'games.json'));
        found = manifest !== undefined;
        if (found) results.push(...parseFaugus(manifest, variant));
      } else {
        const file = path.join(root, 'pga.db');
        found = await fs.stat(file).then(info => info.isFile(), error => {
          if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false;
          throw error;
        });
        if (found) results.push(...parseLutris(file, variant));
      }
    } catch { failed = true; }
    sources.push({ folder: root, variant, status: failed ? 'failed' : found ? 'found' : 'missing',
      count: results.length - initialCount });
  }
  const distinct = new Map();
  for (const game of results) if (!distinct.has(game.id)) distinct.set(game.id, game);
  return { entries: [...distinct.values()].sort((a, b) => a.name.localeCompare(b.name)), sources };
}

function externalLaunch(reference) {
  const { provider, gameId, runner, variant } = reference || {};
  if (!safeId(gameId)) return;
  const flatpak = variant === 'flatpak' ? flatpaks[provider] : undefined;
  if (provider === 'heroic' && Object.hasOwn(heroicOrigins, runner)) {
    const url = 'heroic://launch?' + new URLSearchParams({ appName: gameId, runner });
    return { command: 'heroic', args: [url], flatpak, url };
  }
  if (provider === 'lutris' && /^\d+$/.test(gameId)) return { command: 'lutris', args: ['lutris:rungameid/' + gameId], flatpak };
  if (provider === 'faugus') return { command: 'faugus-launcher', args: ['--game', gameId], flatpak };
}

function sameExternalGame(first, second) {
  return first?.provider === second.provider && first.gameId === second.gameId && first.runner === second.runner;
}

function alreadyImported(games, entry) {
  const { runner, gameId, variant } = entry.external;
  return games.some(game => (sameExternalGame(game.external, entry.external) &&
    (!game.external.variant || game.external.variant === variant)) ||
    (runner && game.store === heroicOrigins[runner] && String(game.storeId) === gameId));
}

async function resolveImportedLaunch(reference, { platform, findCommand, run, verifyUrl, heroicFile }) {
  const target = externalLaunch(reference);
  if (!target || !supportsLauncherImport(reference.provider, platform)) {
    throw new Error('Este importador não está disponível neste sistema.');
  }
  if (target.flatpak) {
    const flatpak = await findCommand('flatpak');
    if (!flatpak || !await run(flatpak, ['info', target.flatpak]).then(() => true, () => false)) {
      throw new Error('Instale o Flatpak de origem deste jogo para continuar.');
    }
    return { file: flatpak, args: ['run', target.flatpak, ...target.args] };
  }
  if (target.url && heroicFile) return { file: heroicFile, args: target.args };
  if (platform === 'linux') {
    const executable = await findCommand(target.command);
    if (executable) return { file: executable, args: target.args };
    if (target.url) {
      const handler = await run('xdg-mime', ['query', 'default', 'x-scheme-handler/heroic'])
        .then(result => result.stdout.trim(), () => '');
      if (handler && /heroic/i.test(handler) && handler !== 'com.heroicgameslauncher.hgl.desktop') return { url: target.url };
    }
  } else if (target.url) {
    await verifyUrl?.(target.url);
    return { url: target.url };
  }
  throw new Error(target.url ? 'O launcher de origem está ausente. Instale-o ou vincule o executável do Heroic.' :
    'O launcher de origem não foi encontrado. Instale a versão usada ao importar este jogo.');
}

async function launchImportedGame(reference, options) {
  const target = await resolveImportedLaunch(reference, options);
  return target.url ? options.openUrl(target.url) : options.launch(target.file, target.args);
}

module.exports = { names, isLauncherImport, supportsLauncherImport, scanLauncherLibraries, externalLaunch, sameExternalGame,
  alreadyImported, resolveImportedLaunch, launchImportedGame };
