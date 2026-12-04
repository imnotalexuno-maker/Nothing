import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
function parsePrefixes(value) {
  const items = [...new Set(String(value || '').split(/[;,]/).map(x => x.trim()).filter(x => x.length && x.length <= 3))].slice(0, 8);
  return items.length ? items : ['!', '/', '.', '#'];
}
export const config = Object.freeze({
  root: ROOT, version: '26.1.10',
  dataDir: path.join(ROOT, 'data'),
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
