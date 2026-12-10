'use strict';

function saveArguments(config, folder, action, mode, title, prefix, backup) {
  if (!['backup', 'restore'].includes(action) || !['preview', 'apply'].includes(mode) ||
      typeof title !== 'string' || !title.trim() || /[\r\n\0]/.test(title)) {
    throw new Error('Configurações inválidas.');
  }
  const args = ['--config', config, action, '--api', '--no-cloud-sync', '--path', folder];
  if (mode === 'preview') args.push('--preview');
  else args.push('--force');
  if (action === 'backup') args.push('--full-limit', '5', '--differential-limit', '0');
  if (action === 'backup' && prefix) args.push('--wine-prefix', prefix);
  if (action === 'restore' && backup) args.push('--backup', backup);
  return [...args, '--', title];
}

function saveEntries(output) {
  const result = JSON.parse(output);
  const games = Object.entries(result?.games || {});
  if (games.length !== 1 || result.errors?.someGamesFailed || games[0][1]?.decision === 'Ignored') {
    throw new Error('O Ludusavi não conseguiu processar os saves deste jogo.');
  }
  const [title, game] = games[0];
  const entries = [...Object.keys(game.files || {}), ...Object.keys(game.registry || {})];
  if (!entries.length) throw new Error('Nenhum save encontrado para este jogo.');
  return { title, entries };
}

function backupVersions(output) {
  const document = JSON.parse(output);
  return Object.values(document.games || {}).flatMap(game => (game.backups || [])
    .filter(backup => typeof backup.name === 'string' && Number.isFinite(Date.parse(backup.when)))
    .map(backup => ({ id: backup.name, when: backup.when })))
    .sort((a, b) => Date.parse(b.when) - Date.parse(a.when));
}

module.exports = { saveArguments, saveEntries, backupVersions };
