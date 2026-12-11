'use strict';

const fs = require('node:fs/promises');
const { O_RDONLY, O_NONBLOCK } = require('node:fs').constants;

const guide = 0x13c;
const south = 0x130;
const keyEvent = 1;
const eventSize = 24; // Linux x64 and arm64 input_event ABI.
const sessionKey = 'PERAGAMES_PLAY_SESSION';

function supportsGuide(capabilities) {
  const groups = capabilities.trim().split(/\s+/);
  if (!groups.every(group => /^[a-f\d]{1,16}$/i.test(group))) return false;
  const mask = BigInt('0x' + groups.map(group => group.padStart(16, '0')).join(''));
  return [guide, south].every(button => (mask & (1n << BigInt(button))) !== 0n);
}

function guidePresses(buffer, bytesRead, now = Date.now()) {
  let presses = 0;
  for (let offset = 0; offset + eventSize <= bytesRead; offset += eventSize) {
    if (buffer.readUInt16LE(offset + 16) === keyEvent && buffer.readUInt16LE(offset + 18) === guide &&
        buffer.readInt32LE(offset + 20) === 1) {
      const timestamp = Number(buffer.readBigInt64LE(offset)) * 1000 + Number(buffer.readBigInt64LE(offset + 8)) / 1000;
      // Ignore queued input from before a stall or resume.
      if (timestamp <= now && now - timestamp <= 300) presses++;
    }
  }
  return presses;
}

function monitorLinuxHomeButton(onPress, onUnavailable) {
  const devices = new Map();
  const buffer = Buffer.alloc(eventSize * 128);
  let stopped = false;
  let timeout;
  let scanAt = 0;
  let warned = false;

  async function disconnect(name) {
    const file = devices.get(name);
    devices.delete(name);
    await file?.close().catch(() => {});
  }

  async function discover() {
    const names = (await fs.readdir('/sys/class/input')).filter(name => /^event\d+$/.test(name));
    let unavailable = false;
    for (const name of names) {
      if (stopped || devices.has(name)) continue;
      const capabilities = await fs.readFile('/sys/class/input/' + name + '/device/capabilities/key', 'utf8').catch(() => '');
      if (!supportsGuide(capabilities)) continue;
      try {
        const file = await fs.open('/dev/input/' + name, O_RDONLY | O_NONBLOCK);
        if (stopped) await file.close();
        else devices.set(name, file);
      } catch (error) {
        if (error.code === 'EACCES' || error.code === 'EPERM') unavailable = true;
      }
    }
    if (unavailable && !devices.size && !warned && !stopped) onUnavailable();
    warned = unavailable;
  }

  async function readDevices() {
    try {
      if (Date.now() >= scanAt) {
        scanAt = Date.now() + 1500;
        await discover();
      }
      for (const [name, file] of devices) {
        if (stopped) break;
        try {
          const { bytesRead } = await file.read(buffer, 0, buffer.length, null);
          if (!bytesRead) await disconnect(name);
          else {
            const count = guidePresses(buffer, bytesRead);
            for (let index = 0; index < count && !stopped; index++) onPress(name);
          }
        } catch (error) {
          if (error.code !== 'EAGAIN' && error.code !== 'EWOULDBLOCK') await disconnect(name);
        }
      }
    } catch {
      if (!warned && !stopped) onUnavailable();
      warned = true;
    } finally {
      if (!stopped) timeout = setTimeout(readDevices, devices.size ? 30 : 500);
    }
  }

  void readDevices();
  return () => {
    stopped = true;
    clearTimeout(timeout);
    for (const name of devices.keys()) void disconnect(name);
  };
}

async function requestCloseLinuxGame(session, run) {
  if (!session?.token || session.child.exitCode !== null || session.child.signalCode !== null) return false;
  try {
    const { stdout } = await run('wmctrl', ['-lp'], { timeout: 2500 });
    const deadline = Date.now() + 2000;
    for (const line of stdout.split('\n')) {
      if (Date.now() > deadline || session.child.exitCode !== null || session.child.signalCode !== null) return false;
      const match = /^(0x[0-9a-f]+)\s+-?\d+\s+([1-9]\d*)\s/i.exec(line);
      if (!match) continue;
      const [, windowId, pid] = match;
      const ownsSession = await run('grep', ['-zFxq', '--', sessionKey + '=' + session.token, '/proc/' + pid + '/environ'],
        { timeout: 500 }).then(() => true, () => false);
      if (ownsSession) {
        await run('wmctrl', ['-ic', windowId], { timeout: 2500 });
        return true;
      }
    }
  } catch {
    // Wayland-native windows and systems without wmctrl can close from the game's menu.
  }
  return false;
}

module.exports = { monitorLinuxHomeButton, requestCloseLinuxGame, sessionKey, supportsGuide, guidePresses };
