import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { acquireLock, wipeSession } from '../src/v2/core/session.js';

const exists = file => access(file).then(() => true, () => false);

async function tempDir() {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'nothing-session-'));
  return { dir, done: () => rm(dir, { recursive: true, force: true }) };
}

test('wipeSession removes the folder and tolerates a missing one', async () => {
  const { dir, done } = await tempDir();
  try {
    const session = path.join(dir, 'session');
    await mkdir(path.join(session, 'nested'), { recursive: true });
    await writeFile(path.join(session, 'creds.json'), '{}');
    await wipeSession(session);
    assert.equal(await exists(session), false);
    await wipeSession(session);
  } finally { await done(); }
});

test('the lock is created and released', async () => {
  const { dir, done } = await tempDir();
  try {
    const lock = path.join(dir, 'data', 'nothing.lock');
    const release = await acquireLock(lock, { pid: 4242, alive: () => false });
    assert.equal((await readFile(lock, 'utf8')).trim(), '4242');
    await release();
    assert.equal(await exists(lock), false);
    await release();
  } finally { await done(); }
});

test('a live second instance is refused', async () => {
  const { dir, done } = await tempDir();
  try {
    const lock = path.join(dir, 'nothing.lock');
    await writeFile(lock, '777');
    await assert.rejects(acquireLock(lock, { pid: 4242, alive: pid => pid === 777 }), /otra instancia/);
    assert.equal((await readFile(lock, 'utf8')).trim(), '777');
  } finally { await done(); }
});

test('a stale lock is replaced', async () => {
  const { dir, done } = await tempDir();
  try {
    const lock = path.join(dir, 'nothing.lock');
    await writeFile(lock, '777');
    const release = await acquireLock(lock, { pid: 4242, alive: () => false });
    assert.equal((await readFile(lock, 'utf8')).trim(), '4242');
    await release();
  } finally { await done(); }
});

test('a lock written by the same pid (container restarts) is replaced', async () => {
  const { dir, done } = await tempDir();
  try {
    const lock = path.join(dir, 'nothing.lock');
    await writeFile(lock, '1');
    const release = await acquireLock(lock, { pid: 1, alive: () => true });
    await release();
    assert.equal(await exists(lock), false);
  } finally { await done(); }
});
