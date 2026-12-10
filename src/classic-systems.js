'use strict';

(() => {
  const systems = [
    ['nes', 'Nintendo (NES)', 'Nintendo - Nintendo Entertainment System', ['nes']],
    ['snes', 'Super Nintendo', 'Nintendo - Super Nintendo Entertainment System', ['sfc', 'smc']],
    ['gb', 'Game Boy', 'Nintendo - Game Boy', ['gb']],
    ['gbc', 'Game Boy Color', 'Nintendo - Game Boy Color', ['gbc']],
    ['gba', 'Game Boy Advance', 'Nintendo - Game Boy Advance', ['gba']],
    ['n64', 'Nintendo 64', 'Nintendo - Nintendo 64', ['n64', 'z64', 'v64']],
    ['nds', 'Nintendo DS', 'Nintendo - Nintendo DS', ['nds']],
    ['megadrive', 'Mega Drive', 'Sega - Mega Drive - Genesis', ['md', 'gen']],
    ['mastersystem', 'Master System', 'Sega - Master System - Mark III', ['sms']],
    ['gamegear', 'Game Gear', 'Sega - Game Gear', ['gg']],
    ['pcengine', 'PC Engine', 'NEC - PC Engine - TurboGrafx 16', ['pce']],
    ['atari2600', 'Atari 2600', 'Atari - 2600', ['a26']],
    ['neogeopocket', 'Neo Geo Pocket', 'SNK - Neo Geo Pocket', ['ngp']],
    ['wonderswan', 'WonderSwan', 'Bandai - WonderSwan', ['ws']]
  ];
  if (typeof module !== 'undefined') module.exports = systems;
  else window.peraClassicSystems = systems;
})();
