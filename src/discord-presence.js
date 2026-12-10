'use strict';

const { randomUUID } = require('node:crypto');
const net = require('node:net');
const path = require('node:path');

const validApplicationId = id => typeof id === 'string' && /^[1-9]\d{16,19}$/.test(id);

function ipcPaths(platform, env) {
  if (platform === 'win32') return Array.from({ length: 10 }, (_, index) => '\\\\?\\pipe\\discord-ipc-' + index);
  const roots = [...new Set([env.XDG_RUNTIME_DIR, env.TMPDIR, env.TMP, env.TEMP, '/tmp']
    .filter(root => root && path.isAbsolute(root)))];
  if (platform === 'linux' && env.XDG_RUNTIME_DIR) roots.push(path.join(env.XDG_RUNTIME_DIR, 'app', 'com.discordapp.Discord'));
  return roots.flatMap(root => Array.from({ length: 10 }, (_, index) => path.join(root, 'discord-ipc-' + index)));
}

function frame(opcode, payload) {
  const body = Buffer.from(JSON.stringify(payload));
  const header = Buffer.alloc(8);
  header.writeUInt32LE(opcode);
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

function connect(endpoint, id, onReply) {
  return new Promise(resolve => {
    const socket = net.createConnection(endpoint);
    const finish = value => { clearTimeout(timer); resolve(value); };
    const timer = setTimeout(() => { socket.destroy(); finish(null); }, 850);
    timer.unref();
    socket.unref();
    let pending = Buffer.alloc(0);
    socket.on('error', () => { socket.destroy(); finish(null); });
    socket.once('close', () => finish(null));
    socket.once('connect', () => socket.write(frame(0, { v: 1, client_id: id })));
    socket.on('data', chunk => {
      pending = Buffer.concat([pending, chunk]);
      while (pending.length >= 8) {
        const opcode = pending.readUInt32LE();
        const size = pending.readUInt32LE(4);
        if (size > 1024 * 1024 || opcode === 2) { socket.destroy(); return; }
        if (pending.length < size + 8) return;
        const body = pending.subarray(8, size + 8);
        pending = pending.subarray(size + 8);
        if (opcode === 3) {
          const pong = Buffer.alloc(8);
          pong.writeUInt32LE(4);
          pong.writeUInt32LE(size, 4);
          socket.write(Buffer.concat([pong, body]));
        }
        if (opcode !== 1) continue;
        try {
          const reply = JSON.parse(body.toString());
          if (reply.evt === 'READY') finish(socket);
          else onReply(socket, reply);
        } catch { socket.destroy(); return; }
      }
    });
  });
}

function activityFrame(activity, nonce = randomUUID()) {
  return frame(1, { cmd: 'SET_ACTIVITY', args: { pid: process.pid, activity }, nonce });
}

function createDiscordPresence(endpoints = ipcPaths(process.platform, process.env), onStatus = () => {}) {
  const sessions = new Map();
  let applicationId = '';
  let manual;
  let socket;
  let socketId;
  let retiring = Promise.resolve();
  let revision = 0;
  let pendingReply;
  let acknowledgement;
  let status = 'off';

  function showStatus(next) {
    if (next === status) return;
    status = next;
    onStatus(next);
  }

  function onReply(peer, reply) {
    if (peer !== socket || reply.nonce !== pendingReply) return;
    clearTimeout(acknowledgement);
    pendingReply = undefined;
    showStatus(reply.evt === 'ERROR' ? 'rejected' : 'published');
  }

  function publish(peer, activity) {
    showStatus('publishing');
    pendingReply = randomUUID();
    peer.write(activityFrame(activity, pendingReply));
    acknowledgement = setTimeout(() => { pendingReply = undefined; showStatus('unconfirmed'); }, 4000);
    acknowledgement.unref();
  }

  async function refresh() {
    const current = ++revision;
    clearTimeout(acknowledgement);
    pendingReply = undefined;
    const active = manual || [...sessions.values()].at(-1);
    const id = applicationId;
    const activity = active && validApplicationId(id) ? {
      type: active.type ?? 0, details: (active.title.trim().slice(0, 128) || 'PeraGames').padEnd(2, ' '),
      ...(active.state ? { state: active.state.padEnd(2, ' ') } : {}),
      timestamps: { start: active.started }
    } : null;
    if (activity && socket && !socket.destroyed && socketId === id) {
      publish(socket, activity);
      return;
    }
    const prior = socket;
    socket = undefined;
    if (prior && !prior.destroyed) {
      retiring = new Promise(resolve => {
        const dispose = setTimeout(() => prior.destroy(), 500);
        dispose.unref();
        prior.once('close', () => { clearTimeout(dispose); resolve(); });
        prior.end(activityFrame(null));
      });
    }
    if (!activity) { showStatus(id ? 'idle' : 'off'); return; }
    showStatus('connecting');
    await retiring;
    if (current !== revision) return;
    for (const endpoint of endpoints) {
      const peer = await connect(endpoint, id, onReply).catch(() => null);
      if (current !== revision) { peer?.destroy(); return; }
      if (!peer || peer.destroyed) continue;
      socket = peer;
      socketId = id;
      peer.once('close', () => {
        if (socket !== peer) return;
        socket = undefined;
        clearTimeout(acknowledgement);
        pendingReply = undefined;
        showStatus('disconnected');
      });
      publish(peer, activity);
      return;
    }
    showStatus('unavailable');
  }

  return {
    configure(id, custom = null) {
      applicationId = validApplicationId(id) ? id : '';
      const unchanged = custom && manual?.title === custom.title && manual?.type === custom.type && manual?.state === custom.state;
      manual = applicationId && custom ? { ...custom, started: unchanged ? manual.started : Date.now() } : undefined;
      void refresh();
    },
    status: () => status,
    start(title, started) {
      const token = Symbol();
      sessions.set(token, { title, started });
      void refresh();
      return () => {
        const wasCurrent = [...sessions.keys()].at(-1) === token;
        sessions.delete(token);
        if (wasCurrent) void refresh();
      };
    }
  };
}

module.exports = { createDiscordPresence, validApplicationId };
