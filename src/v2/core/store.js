import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
const file = path.join(config.dataDir, 'private-state.json');
let state = { users: {} };
let queue = Promise.resolve();
export async function initStore() {
  await mkdir(config.dataDir, { recursive: true });
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'));
    if (parsed && parsed.users && typeof parsed.users === 'object') state = parsed;
  } catch (error) { if (error.code !== 'ENOENT') throw new Error('No se pudo leer el almacenamiento local.'); }
}
function record(jid) {
  state.users[jid] ??= { prefixes: null, notes: [] };
  return state.users[jid];
}
function persist() {
  queue = queue.catch(() => {}).then(async () => {
    const temp = file + '.tmp';
    await writeFile(temp, JSON.stringify(state, null, 2), { mode: 0o600 });
    await rename(temp, file);
  });
  return queue;
}
export function getUserSettings(jid) {
  const item = record(jid);
  return { prefixes: item.prefixes, notesCount: item.notes.length };
}
export async function setUserPrefixes(jid, prefixes) {
  record(jid).prefixes = prefixes ? [...new Set(prefixes)] : null;
  await persist();
}
export async function addNote(jid, text) {
  const item = record(jid);
  item.notes.push({ text: text.slice(0, 500), createdAt: new Date().toISOString() });
  if (item.notes.length > 30) item.notes.shift();
  await persist();
  return item.notes.length;
}
export function getNotes(jid) { return [...record(jid).notes]; }
export async function clearNotes(jid) { record(jid).notes = []; await persist(); }
