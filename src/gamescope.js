'use strict';

const resolutions = new Map([[720, 1280], [900, 1600], [1080, 1920], [1440, 2560], [2160, 3840]]);
const valid = options => options && typeof options.enabled === 'boolean' &&
  (options.grabCursor === undefined || typeof options.grabCursor === 'boolean') &&
  (options.input === 0 || resolutions.has(options.input)) &&
  (options.output === 0 || resolutions.has(options.output)) &&
  [0, 30, 40, 60, 90, 120, 144].includes(options.fps) &&
  ['linear', 'fsr'].includes(options.filter);

function gamescopeArguments(options) {
  if (!options?.enabled || !valid(options)) return [];
  const args = [];
  if (options.input) args.push('-w', String(resolutions.get(options.input)), '-h', String(options.input));
  if (options.output) args.push('-W', String(resolutions.get(options.output)), '-H', String(options.output));
  if (options.fps) args.push('-r', String(options.fps));
  if (options.filter === 'fsr') args.push('-F', 'fsr');
  if (options.grabCursor) args.push('--force-grab-cursor');
  return args;
}

module.exports = { gamescopeArguments, validGamescope: valid };
