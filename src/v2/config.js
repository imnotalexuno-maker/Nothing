import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
function parsePrefixes(value) {
  const items = [...new Set(String(value || '').split(/[;,]/).map(x => x.trim()).filter(x => x.length && x.length <= 3))].slice(0, 8);
  return items.length ? items : ['!', '/', '.', '#'];
}
function parseTransport(value) {
  return String(value || '').trim().toLowerCase() === 'bridge' ? 'bridge' : 'direct';
}
function parseLinkMethod(value) {
  const method = String(value || '').trim().toLowerCase();
  if (['qr', '1'].includes(method)) return 'qr';
  if (['code', 'codigo', 'código', 'pairing', '2'].includes(method)) return 'code';
  return '';
}
function parseProviderList(value) {
  return [...new Set(String(value || '').split(/[;,]/).map(item => item.trim().toLowerCase()).filter(Boolean))]
    .filter(name => ['gemini', 'anthropic', 'openai', 'compatible'].includes(name));
}
const aiPrimary = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase();
const aiFallbacks = parseProviderList(process.env.AI_FALLBACKS || 'anthropic,openai').filter(name => name !== aiPrimary);
const dataDir = path.join(ROOT, 'data');
export const config = Object.freeze({
  root: ROOT, version: '26.1.14',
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
  audio: {
    elevenlabs: {
      key: process.env.ELEVENLABS_API_KEY || '',
      voiceId: process.env.ELEVENLABS_VOICE_ID || '',
      model: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2'
    }
  },
  ai: {
    primary: ['gemini', 'anthropic', 'openai', 'compatible'].includes(aiPrimary) ? aiPrimary : 'gemini',
    fallbacks: aiFallbacks,
    providers: {
      gemini: {
        key: process.env.GEMINI_API_KEY || (aiPrimary === 'gemini' ? process.env.AI_API_KEY : '') || '',
        model: process.env.GEMINI_MODEL || (aiPrimary === 'gemini' ? process.env.AI_MODEL : '') || 'gemini-2.5-flash'
      },
      anthropic: {
        key: process.env.ANTHROPIC_API_KEY || (aiPrimary === 'anthropic' ? process.env.AI_API_KEY : '') || '',
        model: process.env.ANTHROPIC_MODEL || (aiPrimary === 'anthropic' ? process.env.AI_MODEL : '') || 'claude-sonnet-4-20250514'
      },
      openai: {
        key: process.env.OPENAI_API_KEY || (aiPrimary === 'openai' ? process.env.AI_API_KEY : '') || '',
        model: process.env.OPENAI_MODEL || (aiPrimary === 'openai' ? process.env.AI_MODEL : '') || 'gpt-4.1-mini'
      },
      compatible: {
        key: process.env.COMPATIBLE_API_KEY || (aiPrimary === 'compatible' ? process.env.AI_API_KEY : '') || '',
        model: process.env.COMPATIBLE_MODEL || (aiPrimary === 'compatible' ? process.env.AI_MODEL : '') || '',
        baseUrl: process.env.COMPATIBLE_BASE_URL || '',
        label: process.env.COMPATIBLE_PROVIDER_NAME || 'OpenAI-compatible'
      }
    }
  },
  commandCooldownMs: 700, maxMessageLength: 4000
});
