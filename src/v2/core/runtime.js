import { initStore } from './store.js';
import { loadPlugins } from './plugins.js';
import { dispatchMessage } from './commands.js';
import { sendBridgeMessage } from './bridge.js';

export async function createRuntime(logger) {
  await initStore();
  const plugins = await loadPlugins(logger);
  let connectedAt = null;
  const transport = {
    async sendMessage(jid, content) {
      await sendBridgeMessage(jid, String(content?.text ?? ''));
      return { key: { remoteJid: jid, fromMe: true } };
    }
  };
  return {
    plugins,
    onOpen() { connectedAt = Date.now(); },
    async onBridgeMessage(event) {
      const chatId = String(event?.chatId || '');
      const text = String(event?.text || '').trim();
      if (!chatId.endsWith('@s.whatsapp.net') || !text || text.length > 4000) return false;
      const message = {
        key: { remoteJid: chatId, fromMe: false, id: String(event?.messageId || '') },
        message: { conversation: text },
        pushName: ''
      };
      await dispatchMessage(transport, message, logger);
      return true;
    },
    diagnostics() { return { plugins, connectedAt, uptime: process.uptime(), memory: process.memoryUsage().rss }; }
  };
}
