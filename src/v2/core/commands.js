import { config } from '../config.js';
import { askAI, getAIStatus } from '../ai/router.js';
import { getVoiceStatus, synthesizeSpeech } from '../audio/elevenlabs.js';
import { isPrivateJid } from './jid.js';
import { addNote, clearNotes, getNotes, getUserSettings, setUserPrefixes } from './store.js';
const registry = new Map();
const aliases = new Map();
const cooldowns = new Map();
const startedAt = Date.now();
export function registerCommand(command) {
  if (!command || !command.name || typeof command.execute !== 'function') throw new TypeError('Comando inválido');
  const name = command.name.toLowerCase();
  if (registry.has(name)) throw new Error('Comando duplicado: ' + name);
  registry.set(name, { description: '', category: 'General', ...command, name });
  for (const alias of command.aliases || []) aliases.set(alias.toLowerCase(), name);
}
export function getCommands() { return [...registry.values()].sort((a,b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)); }
export function matchCommand(text, prefixes) {
  const prefix = [...prefixes].sort((a,b) => b.length - a.length).find(x => text.startsWith(x));
  if (!prefix) return null;
  const body = text.slice(prefix.length).trim();
  if (!body) return null;
  const parts = body.split(/\s+/);
  return { prefix, name: parts.shift().toLowerCase(), args: parts, raw: parts.join(' ') };
}
function isOwner(ctx) { return Boolean(config.owner && ctx.sender === config.owner); }
function installBuiltins() {
  registerCommand({ name: 'help', aliases: ['menu','comandos'], category: 'Sistema', description: 'Muestra el centro de comandos.', async execute(ctx) {
    const groups = new Map();
    for (const cmd of getCommands()) {
      if (cmd.ownerOnly && !isOwner(ctx)) continue;
      if (!groups.has(cmd.category)) groups.set(cmd.category, []);
      groups.get(cmd.category).push(cmd);
    }
    const lines = ["*NOTHING · CENTRO DE COMANDOS*", 'Prefijos: ' + ctx.prefixes.join('  '), ''];
    for (const [category, cmds] of groups) {
      lines.push('*' + category + '*');
      for (const cmd of cmds) lines.push(ctx.prefixes[0] + cmd.name + ' — ' + cmd.description);
      lines.push('');
    }
    lines.push('Configura tus prefijos con ' + ctx.prefixes[0] + 'prefix.');
    return lines.join('\n');
  }});
  registerCommand({ name: 'ping', aliases: ['latencia'], category: 'Sistema', description: 'Mide el tiempo de respuesta.', async execute(ctx) {
    return 'Pong · ' + (Date.now() - ctx.receivedAt) + ' ms';
  }});
  registerCommand({ name: 'info', aliases: ['version'], category: 'Sistema', description: 'Información del sistema.', async execute(ctx) {
    return '*NOTHING ' + config.version + '*\nModo: chats privados\nPrefijos: ' + ctx.prefixes.join(' ') + '\nComandos: ' + registry.size + '\nNode.js: ' + process.version;
  }});
  registerCommand({ name: 'uptime', category: 'Sistema', description: 'Tiempo activo del proceso.', async execute() {
    const n = Math.floor((Date.now() - startedAt) / 1000);
    return 'Activo: ' + Math.floor(n/3600) + ' h ' + Math.floor(n%3600/60) + ' min ' + n%60 + ' s';
  }});
  registerCommand({ name: 'prefix', category: 'Personalización', description: 'Gestiona varios prefijos personales.', async execute(ctx) {
    const [action, value] = ctx.args;
    if (!action) return 'Tus prefijos: ' + ctx.prefixes.join('  ') + '\nAñadir: ' + ctx.prefixes[0] + 'prefix add ?\nQuitar: ' + ctx.prefixes[0] + 'prefix remove !\nRestablecer: ' + ctx.prefixes[0] + 'prefix reset';
    if (action === 'reset') { await setUserPrefixes(ctx.sender, null); return 'Prefijos restablecidos: ' + config.prefixes.join(' '); }
    if (!['add','remove'].includes(action) || !value || value.length > 3) return 'Uso: prefix add símbolo | prefix remove símbolo | prefix reset';
    const next = action === 'add' ? [...ctx.prefixes, value] : ctx.prefixes.filter(x => x !== value);
    const unique = [...new Set(next)];
    if (!unique.length) return 'Debes conservar al menos un prefijo.';
    if (unique.length > 8) return 'Máximo 8 prefijos.';
    await setUserPrefixes(ctx.sender, unique);
    return 'Prefijos actualizados: ' + unique.join(' ');
  }});
  registerCommand({ name: 'remember', aliases: ['nota'], category: 'Privacidad', description: 'Guarda una nota privada solicitada por ti.', async execute(ctx) {
    if (!ctx.raw) return 'Uso: remember texto';
    const count = await addNote(ctx.sender, ctx.raw);
    return 'Nota guardada localmente. Total: ' + count;
  }});
  registerCommand({ name: 'recall', aliases: ['notas'], category: 'Privacidad', description: 'Consulta tus notas guardadas.', async execute(ctx) {
    const notes = getNotes(ctx.sender);
    return notes.length ? notes.map((x,i) => (i+1) + '. ' + x.text).join('\n') : 'No tienes notas guardadas.';
  }});
  registerCommand({ name: 'forget', aliases: ['borrarnotas'], category: 'Privacidad', description: 'Borra tus notas locales.', async execute(ctx) {
    await clearNotes(ctx.sender); return 'Tus notas locales fueron borradas.';
  }});
  registerCommand({ name: 'whoami', category: 'Privacidad', description: 'Muestra el identificador de tu chat.', async execute(ctx) {
    return 'Chat: ' + ctx.sender + '\nNotas guardadas: ' + getUserSettings(ctx.sender).notesCount;
  }});
  registerCommand({ name: 'health', aliases: ['diagnostico'], category: 'Diagnóstico', description: 'Diagnóstico de memoria y proceso.', async execute() {
    const mem = process.memoryUsage();
    return '*NOTHING PULSE*\nProceso: activo\nRSS: ' + Math.round(mem.rss/1048576) + ' MB\nHeap: ' + Math.round(mem.heapUsed/1048576) + ' MB\nNode: ' + process.version + '\nComandos: ' + registry.size;
  }});
  registerCommand({ name: 'voz', aliases: ['tts'], category: 'Audio', description: 'Convierte texto en audio con ElevenLabs.', async execute(ctx) {
    if (config.transport === 'bridge') return 'El comando voz requiere el transporte directo de Baileys; el modo bridge aún no envía archivos de audio.';
    const query = ctx.raw.trim();
    if (!query || query.toLowerCase() === 'status') {
      const status = getVoiceStatus();
      return '*NOTHING · ELEVENLABS*\nEstado: ' + (status.configured ? '🟢 configurado' : '⚪ sin configurar') +
        '\nModelo: ' + status.model +
        '\nVoz: ' + (status.voiceId ? 'configurada' : 'sin configurar') +
        '\nUso: ' + ctx.prefix + 'voz texto que quieres escuchar';
    }
    if (query.toLowerCase() === 'help') return 'Uso: !voz texto\nEstado: !voz status\nConvierte hasta 1,500 caracteres en audio.';
    const audio = await synthesizeSpeech(query);
    return { audio, mimetype: 'audio/mpeg', ptt: false };
  }});
  registerCommand({ name: 'ai', aliases: ['ia', 'ask'], category: 'IA', description: 'Pregunta a Nothing-AI; !ai status muestra proveedores.', async execute(ctx) {
    const query = ctx.raw.trim();
    if (!query || query.toLowerCase() === 'status') {
      const status = getAIStatus();
      const lines = [
        '*NOTHING-AI · ESTADO*',
        'Principal: ' + status.primary,
        'Respaldo: ' + (status.fallbacks.join(', ') || 'ninguno'),
        ...status.providers.map(item => (item.configured ? '🟢 ' : '⚪ ') + item.name + ' · ' + item.model),
        '',
        status.ready ? 'Listo. Usa ' + ctx.prefix + 'ai tu pregunta' : 'Falta configurar al menos una API key.'
      ];
      return lines.join('\n');
    }
    if (query.toLowerCase() === 'help') return 'Uso: !ai tu pregunta\nEstado: !ai status\nAlias: !ia / !ask';
    const result = await askAI(query);
    return result.answer + '\n\n_· ' + result.provider + ' / ' + result.model + '_';
  }});
}
installBuiltins();
function unwrap(message) {
  let current = message;
  for (let i=0; i<5; i++) {
    const next = current?.ephemeralMessage?.message ?? current?.viewOnceMessage?.message ?? current?.viewOnceMessageV2?.message ?? current?.documentWithCaptionMessage?.message;
    if (!next) break;
    current = next;
  }
  return current;
}
export async function dispatchMessage(sock, message, logger) {
  const jid = message.key?.remoteJid;
  if (!isPrivateJid(jid) || message.key?.fromMe || !message.message) return;
  const content = unwrap(message.message);
  const text = (content?.conversation ?? content?.extendedTextMessage?.text ?? content?.imageMessage?.caption ?? content?.videoMessage?.caption ?? '').trim();
  if (!text) return;
  const saved = getUserSettings(jid).prefixes;
  const prefixes = saved || config.prefixes;
  const parsed = matchCommand(text, prefixes);
  if (!parsed) return;
  const name = aliases.get(parsed.name) || parsed.name;
  const command = registry.get(name);
  if (!command || (command.ownerOnly && !isOwner({sender:jid}))) return;
  const now = Date.now(), key = jid + ':' + name;
  if (now - (cooldowns.get(key) || 0) < config.commandCooldownMs) return;
  cooldowns.set(key, now);
  try {
    const result = await command.execute({ sender:jid, chat:jid, args:parsed.args, raw:parsed.raw, prefix:parsed.prefix, prefixes, receivedAt:now, message });
    if (result && typeof result === 'object' && Buffer.isBuffer(result.audio)) {
      await sock.sendMessage(jid, { audio: result.audio, mimetype: result.mimetype || 'audio/mpeg', ptt: Boolean(result.ptt) }, { quoted:message });
    } else if (result) {
      await sock.sendMessage(jid, { text:String(result).slice(0,config.maxMessageLength) }, { quoted:message });
    }
  } catch (error) {
    logger.error({ err:error, command:name }, 'Command execution failed');
    const userMessage = ['ai', 'voz'].includes(name) && error?.message ? String(error.message).slice(0, config.maxMessageLength) : 'Nothing encontró un error al ejecutar ese comando.';
    await sock.sendMessage(jid, { text:userMessage }, { quoted:message }).catch(() => {});
  }
}
