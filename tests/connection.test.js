import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { existsSync } from 'node:fs';
import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { startConnection } from '../src/v2/core/connection.js';

const silent = { info() {}, warn() {}, error() {}, debug() {}, trace() {}, fatal() {}, child() { return this; } };
const exists = file => access(file).then(() => true, () => false);
const settle = () => new Promise(resolve => setTimeout(resolve, 40));
// Espera una condición real (hay E/S de disco de por medio) en lugar de adivinar cuántos ciclos hacen falta.
async function until(condition, label = 'condición') {
  for (let i = 0; i < 400; i += 1) {
    if (condition()) return;
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  assert.fail('No se cumplió a tiempo: ' + label);
}
const closeWith = (sock, statusCode, message = 'closed') =>
  sock.ev.emit('connection.update', { connection: 'close', lastDisconnect: { error: { output: { statusCode }, message } } });

// Entorno simulado: Baileys falso, sesión real en una carpeta temporal, sin red ni WhatsApp.
async function harness({ registered = false, link = { method: 'qr' }, versionFails = false } = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'nothing-conn-'));
  const sessionDir = path.join(dir, 'session');
  const lockFile = path.join(dir, 'nothing.lock');
  const marker = path.join(sessionDir, 'registered');
  if (registered) { await mkdir(sessionDir, { recursive: true }); await writeFile(marker, '1'); }

  const sockets = [];
  const seen = { qr: [], codes: [], status: [], fatal: [], asked: 0, opened: 0 };
  const baileys = {
    async useMultiFileAuthState(folder) {
      await mkdir(folder, { recursive: true });
      return { state: { creds: { registered: existsSync(path.join(folder, 'registered')) }, keys: {} }, saveCreds: async () => {} };
    },
    async fetchLatestWaWebVersion() {
      if (versionFails) throw new Error('offline');
      return { version: [2, 3000, 1], isLatest: true };
    },
    makeWASocket(opts) {
      const sock = {
        opts, ev: new EventEmitter(), ended: false, pairingCalls: [],
        async requestPairingCode(phone) { sock.pairingCalls.push(phone); return 'ABCD1234'; },
        end() { sock.ended = true; }
      };
      sockets.push(sock);
      return sock;
    }
  };
  const runtime = { onOpen() { seen.opened += 1; }, async onMessages() {} };
  const connection = await startConnection(runtime, {
    logger: silent, sessionDir, lockFile, loadBaileys: async () => baileys,
    link: {},
    ui: {
      askLinkMethod: async () => { seen.asked += 1; return link; },
      showQr: async qr => { seen.qr.push(qr); },
      showPairingCode: code => { seen.codes.push(code); },
      status: (label, detail) => { seen.status.push([label, detail]); }
    },
    sleep: async () => {},
    later: fn => setImmediate(fn),
    cancel: handle => clearImmediate(handle),
    onFatal: message => { seen.fatal.push(message); }
  });
  return { sockets, seen, connection, marker, lockFile, cleanup: async () => { await connection.stop(); await rm(dir, { recursive: true, force: true }); } };
}

test('an unlinked device asks for the method and shows every QR refresh', async () => {
  const h = await harness();
  try {
    assert.equal(h.seen.asked, 1);
    h.sockets[0].ev.emit('connection.update', { qr: 'QR-1' });
    h.sockets[0].ev.emit('connection.update', { qr: 'QR-2' });
    await settle();
    assert.deepEqual(h.seen.qr, ['QR-1', 'QR-2']);
    assert.deepEqual(h.sockets[0].opts.version, [2, 3000, 1]);
  } finally { await h.cleanup(); }
});

test('a linked device connects directly without asking anything', async () => {
  const h = await harness({ registered: true });
  try {
    assert.equal(h.seen.asked, 0);
    h.sockets[0].ev.emit('connection.update', { connection: 'open' });
    await settle();
    assert.equal(h.seen.opened, 1);
    assert.ok(h.seen.status.some(([label]) => label === 'OK'));
  } finally { await h.cleanup(); }
});

test('the pairing code is requested once per socket even if the QR refreshes', async () => {
  const h = await harness({ link: { method: 'code', phone: '522711350197' } });
  try {
    for (const qr of ['a', 'b', 'c']) h.sockets[0].ev.emit('connection.update', { qr });
    await settle();
    assert.deepEqual(h.sockets[0].pairingCalls, ['522711350197']);
    assert.deepEqual(h.seen.codes, ['ABCD1234']);
    assert.deepEqual(h.seen.qr, []);
  } finally { await h.cleanup(); }
});

test('a failed pairing code request is retried on the next QR event', async () => {
  const h = await harness({ link: { method: 'code', phone: '522711350197' } });
  try {
    let calls = 0;
    h.sockets[0].requestPairingCode = async () => { calls += 1; if (calls === 1) throw new Error('timeout'); return 'WXYZ9876'; };
    h.sockets[0].ev.emit('connection.update', { qr: 'a' });
    await settle();
    h.sockets[0].ev.emit('connection.update', { qr: 'b' });
    await settle();
    assert.equal(calls, 2);
    assert.deepEqual(h.seen.codes, ['WXYZ9876']);
  } finally { await h.cleanup(); }
});

test('401 on a linked session wipes it, asks again and opens a fresh socket', async () => {
  const h = await harness({ registered: true });
  try {
    closeWith(h.sockets[0], 401, 'Logged Out');
    await until(() => h.sockets.length === 2, 'segundo socket');
    assert.equal(h.seen.asked, 1);
    assert.equal(await exists(h.marker), false, 'la sesión revocada debe borrarse');
    assert.ok(h.seen.status.some(([label]) => label === 'AUTH'));
    assert.deepEqual(h.seen.fatal, []);
  } finally { await h.cleanup(); }
});

test('401 while linking keeps the chosen method and retries with a clean session', async () => {
  const h = await harness();
  try {
    closeWith(h.sockets[0], 401);
    await until(() => h.sockets.length === 2, 'segundo socket');
    assert.equal(h.seen.asked, 1, 'no vuelve a preguntar si nunca llegó a vincular');
    h.sockets[1].ev.emit('connection.update', { qr: 'fresh' });
    await settle();
    assert.deepEqual(h.seen.qr, ['fresh']);
  } finally { await h.cleanup(); }
});

test('repeated 401 stops after the relink limit instead of looping forever', async () => {
  const h = await harness();
  try {
    for (let relink = 1; relink <= 3; relink += 1) {
      closeWith(h.sockets.at(-1), 401);
      await until(() => h.sockets.length === relink + 1, 'socket tras limpiar la sesión');
    }
    closeWith(h.sockets.at(-1), 401);
    await until(() => h.seen.fatal.length === 1, 'parada por límite de relink');
    assert.equal(h.sockets.length, 4);
    assert.match(h.seen.fatal[0], /401/);
    assert.equal(await exists(h.lockFile), false);
  } finally { await h.cleanup(); }
});

test('515 after pairing reconnects immediately and keeps the session', async () => {
  const h = await harness({ registered: true });
  try {
    closeWith(h.sockets[0], 515, 'Stream Errored (restart required)');
    await until(() => h.sockets.length === 2, 'segundo socket');
    assert.equal(await exists(h.marker), true);
    assert.equal(h.seen.asked, 0);
  } finally { await h.cleanup(); }
});

test('440 (session used elsewhere) stops without deleting the session', async () => {
  const h = await harness({ registered: true });
  try {
    closeWith(h.sockets[0], 440, 'conflict');
    await settle();
    assert.equal(h.sockets.length, 1);
    assert.equal(h.seen.fatal.length, 1);
    assert.equal(await exists(h.marker), true);
  } finally { await h.cleanup(); }
});

test('network failures reconnect with the same session', async () => {
  const h = await harness({ registered: true });
  try {
    closeWith(h.sockets[0], undefined, 'ECONNRESET');
    await until(() => h.sockets.length === 2, 'segundo socket');
    assert.equal(await exists(h.marker), true);
    assert.deepEqual(h.seen.fatal, []);
  } finally { await h.cleanup(); }
});

test('events from a replaced socket are ignored', async () => {
  const h = await harness({ registered: true });
  try {
    const first = h.sockets[0];
    closeWith(first, undefined);
    await until(() => h.sockets.length === 2, 'segundo socket');
    closeWith(first, 440);
    first.ev.emit('connection.update', { connection: 'open' });
    await settle();
    assert.equal(h.sockets.length, 2);
    assert.deepEqual(h.seen.fatal, []);
    assert.equal(h.seen.opened, 0);
  } finally { await h.cleanup(); }
});

test('a failed WhatsApp Web version lookup does not block startup', async () => {
  const h = await harness({ registered: true, versionFails: true });
  try {
    assert.equal(h.sockets.length, 1);
    assert.equal(h.sockets[0].opts.version, undefined);
    assert.ok(h.seen.status.some(([label]) => label === 'WARN'));
  } finally { await h.cleanup(); }
});

test('stop closes the socket and releases the lock', async () => {
  const h = await harness({ registered: true });
  assert.equal(await exists(h.lockFile), true);
  await h.connection.stop();
  assert.equal(h.sockets[0].ended, true);
  assert.equal(await exists(h.lockFile), false);
  await h.cleanup();
});
