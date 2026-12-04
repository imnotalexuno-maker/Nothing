import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
function parsePrefixes(value) {
  const items = [...new Set(String(value || '').split(/[;,]/).map(x => x.trim()).filter(x => x.length && x.length <= 3))].slice(0, 8);
  return items.length ? items : ['!', '/', '.', '#'];
}
// direct: Baileys dentro del mismo proceso (npm start pide Código o QR). bridge: conector Go externo.
function parseTransport(value) {
  return String(value || '').trim().toLowerCase() === 'bridge' ? 'bridge' : 'direct';
}
function parseLinkMethod(value) {
  const method = String(value || '').trim().toLowerCase();
  if (['qr', '1'].includes(method)) return 'qr';
  if (['code', 'codigo', 'código', 'pairing', '2'].includes(method)) return 'code';
  return '';
}
const dataDir = path.join(ROOT, 'data');
export const config = Object.freeze({
  root: ROOT, version: '26.1.11',
  dataDir,
  sessionDir: path.resolve(ROOT, process.env.NOTHING_SESSION_DIR || 'session-v2'),
  lockFile: path.join(dataDir, 'nothing.lock'),
  transport: parseTransport(process.env.NOTHING_TRANSPORT),
  link: { method: parseLinkMethod(process.env.NOTHING_LINK_METHOD), phone: String(process.env.NOTHING_PHONE || '').trim() },
  logLevel: process.env.LOG_LEVEL || 'warn',
  prefixes: parsePrefixes(process.env.BOT_PREFIXES),
  owner: process.env.BOT_OWNER || '',
  bridge: {
    url: process.env.BRIDGE_API_URL || 'http://127.0.0.1:8081',
    apiToken: process.env.BRIDGE_API_TOKEN || '',
    webhookToken: process.env.BRIDGE_WEBHOOK_TOKEN || '',
    webhookHost: process.env.NOTHING_WEBHOOK_HOST || '127.0.0.1',
    webhookPort: Number(process.env.NOTHING_WEBHOOK_PORT || 3031)
  },
  ai: { provider: process.env.AI_PROVIDER || '', apiKey: process.env.AI_API_KEY || '', model: process.env.AI_MODEL || '' },
  commandCooldownMs: 700, maxMessageLength: 4000
});
