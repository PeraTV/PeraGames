'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { validGameStatus, gameStatus, modProfile, launchArguments, launchPerformance } = require('../src/game-preferences');
const { saveArguments, backupVersions } = require('../src/ludusavi');

test('preserva o status escolhido e o histórico de bibliotecas existentes', () => {
  assert.equal(gameStatus(undefined, undefined), 'unplayed');
  assert.equal(gameStatus(undefined, 1), '');
  assert.equal(gameStatus('completed', 0), 'completed');
  assert.equal(validGameStatus(''), true);
  assert.equal(validGameStatus('__proto__'), false);
});

test('acrescenta argumentos individuais somente com um perfil de mod selecionado', () => {
  const profile = modProfile('Campanha com mods', '--mod\nC:\\Pasta com espaço\\campanha');
  const profiles = { items: [{ id: 'campanha', ...profile }] };
  assert.deepEqual(launchArguments(['--windowed'], profiles, 'campanha'),
    ['--windowed', '--mod', 'C:\\Pasta com espaço\\campanha']);
  assert.deepEqual(launchArguments(['--windowed'], profiles, ''), ['--windowed']);
  assert.throws(() => modProfile('Teste', '--mod\0'));
});

test('aplica o padrão global e preserva os ajustes particulares de jogos antigos', () => {
  const defaults = { mangoHud: true, gamescope: { enabled: true, fps: 60 } };
  assert.equal(launchPerformance({}, defaults), defaults);
  const legacy = { gameMode: true };
  assert.equal(launchPerformance(legacy, defaults), legacy);
  const override = { inheritPerformance: false, mangoHud: false };
  assert.equal(launchPerformance(override, defaults), override);
  assert.equal(launchPerformance({ inheritPerformance: true, gameMode: true }, defaults), defaults);
});

test('mostra backups por data e encaminha a versão escolhida ao restaurar', () => {
  const versions = backupVersions(JSON.stringify({ games: { 'Jogo': { backups: [
    { name: 'antigo.zip', when: '2026-12-08T00:00:00Z' },
    { name: 'novo.zip', when: '2026-12-09T00:00:00Z' }
  ] } } }));
  assert.deepEqual(versions.map(item => item.id), ['novo.zip', 'antigo.zip']);
  assert.deepEqual(saveArguments('config', 'backups', 'restore', 'preview', 'Jogo', undefined, versions[1].id).slice(-4),
    ['--backup', 'antigo.zip', '--', 'Jogo']);
  assert.equal(saveArguments('config', 'backups', 'restore', 'apply', 'Jogo').includes('--backup'), false);
});
