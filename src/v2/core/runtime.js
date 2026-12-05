import { initStore } from './store.js';
import { loadPlugins } from './plugins.js';
import { dispatchMessage } from './commands.js';
import { sendBridgeMessage } from './bridge.js';
import { isPrivateJid } from './jid.js';

export async function createRuntime(logger) {
  await initStore();
  const plugins = await loadPlugins(logger);
  let connectedAt = null;
  // Transporte para el modo puente: imita lo mínimo de un socket (sendMessage).
  const bridgeTransport = {
    async sendMessage(jid, content) {
      await sendBridgeMessage(jid, String(content?.text ?? ''));
      return { key: { remoteJid: jid, fromMe: true } };
    }
  };
  return {
    plugins,
    onOpen() { connectedAt = Date.now(); },
    // Modo directo: mensajes que llegan desde Baileys.
    async onMessages(sock, messages, type) {
      if (type !== 'notify') return;
      for (const message of messages) {
        if (!isPrivateJid(message.key?.remoteJid)) continue;
        try {
          await dispatchMessage(sock, message, logger);
        } catch (error) {
          logger.error({ err: error }, 'No se pudo procesar un mensaje privado');
        }
      }
    },
    // Modo puente: eventos que entrega el conector Go por webhook.
    async onBridgeMessage(event) {
      const chatId = String(event?.chatId || '');
      const text = String(event?.text || '').trim();
      if (!isPrivateJid(chatId) || !text || text.length > 4000) return false;
      const message = {
        key: { remoteJid: chatId, fromMe: false, id: String(event?.messageId || '') },
        message: { conversation: text },
        pushName: ''
      };
      await dispatchMessage(bridgeTransport, message, logger);
      return true;
    },
    diagnostics() { return { plugins, connectedAt, uptime: process.uptime(), memory: process.memoryUsage().rss }; }
  };
}
