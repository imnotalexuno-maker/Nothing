const COMMAND_PREFIX = process.env.BOT_PREFIX || '!';

export async function handlePrivateMessage(sock, message, logger) {
  const jid = message.key?.remoteJid;
  if (!jid || !jid.endsWith('@s.whatsapp.net')) return;
  if (message.key?.fromMe || message.key?.isGroup || !message.message) return;

  const body =
    message.message.conversation ??
    message.message.extendedTextMessage?.text ??
    message.message.imageMessage?.caption ??
    '';

  const text = body.trim();
  if (!text.startsWith(COMMAND_PREFIX)) return;

  const [command] = text.slice(COMMAND_PREFIX.length).trim().toLowerCase().split(/\s+/);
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
      response = "*NOTHING 26.1.0*\nSistema principal para conversaciones privadas.\nEstado: activo.";
      break;
    default:
      return;
  }

  try {
    await sock.sendMessage(jid, { text: response }, { quoted: message });
  } catch (error) {
    logger.error({ err: error }, 'No se pudo responder al comando');
  }
}
