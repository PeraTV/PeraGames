'use strict';

const statuses = new Set(['unplayed', 'wishlist', 'playing', 'paused', 'completed', 'abandoned']);
const validGameStatus = value => value === '' || statuses.has(value);
const gameStatus = (saved, played) => statuses.has(saved) ? saved : played ? '' : 'unplayed';

function modProfile(name, argumentsText) {
  const title = typeof name === 'string' ? name.trim().slice(0, 60) : '';
  const args = typeof argumentsText === 'string' ? argumentsText.slice(0, 2048)
    .split(/\r?\n/).map(line => line.trim()).filter(Boolean) : [];
  if (!title || !args.length || args.some(arg => arg.includes('\0'))) {
    throw new Error('Informe o nome do perfil e os argumentos do mod.');
  }
  return { name: title, args };
}

function launchArguments(base, profiles, profileId) {
  const profile = profiles?.items?.find(item => item.id === profileId);
  return [...(base || []), ...(profile?.args || [])];
}

const inheritsPerformance = game => game.inheritPerformance ??
  !(game.mangoHud || game.gameMode || game.gamescope?.enabled);

const launchPerformance = (game, defaults) => inheritsPerformance(game) ? defaults || {} : game;

module.exports = { validGameStatus, gameStatus, modProfile, launchArguments, inheritsPerformance, launchPerformance };
