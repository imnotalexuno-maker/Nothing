import { readFile } from 'node:fs/promises';

const COMMAND_PREFIX = process.env.BOT_PREFIX || '!';
const packageInfo = JSON.parse(
  await readFile(new URL('../../package.json', import.meta.url), 'utf8')
);

function unwrapMessageContent(content) {
  let current = content;

  // Support common WhatsApp wrappers without processing group conversations.
  for (let depth = 0; depth < 5 && current; depth += 1) {
    const wrapped =
      current.ephemeralMessage?.message ??
      current.viewOnceMessage?.message ??
      current.viewOnceMessageV2?.message ??
      current.documentWithCaptionMessage?.message;

    if (!wrapped) break;
    current = wrapped;
  }

  return current;
}

function extractText(message) {
  const content = unwrapMessageContent(message.message);
  return (
    content?.conversation ??
    content?.extendedTextMessage?.text ??
    content?.imageMessage?.caption ??
    content?.videoMessage?.caption ??
    content?.documentMessage?.caption ??
    ''
  ).trim();
}

export async function handlePrivateMessage(sock, message, logger) {
  const jid = message.key?.remoteJid;
  if (!jid || !jid.endsWith('@s.whatsapp.net')) return;
  if (message.key?.fromMe || message.key?.isGroup || !message.message) return;

  const text = extractText(message);
  if (!text.startsWith(COMMAND_PREFIX)) return;

  const commandLine = text.slice(COMMAND_PREFIX.length).trim();
  const [command] = commandLine.toLowerCase().split(/\s+/);
  if (!command) return;

  let response;

  switch (command) {
    case 'ping':
      response = 'Pong. Nothing está activo.';
      break;
    case 'help':
    case 'menu':
      response = [
        "*NOTHING'S · COMANDOS*",
        '',
        `${COMMAND_PREFIX}help — muestra este menú`,
        `${COMMAND_PREFIX}ping — comprueba la conexión`,
        `${COMMAND_PREFIX}info — información del sistema`,
        '',
        'Más herramientas se incorporarán en próximas actualizaciones.'
      ].join('\n');
      break;
    case 'info':
    case 'version':
      response = `*NOTHING ${packageInfo.version}*\nSistema principal para conversaciones privadas.\nEstado: activo.`;
      break;
    default:
      return;
  }

  try {
    await sock.sendMessage(jid, { text: response }, { quoted: message });
  } catch (error) {
    logger.error({ message: error?.message }, 'No se pudo responder al comando');
  }
}
