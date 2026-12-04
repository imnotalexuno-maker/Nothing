import { initStore } from './store.js';
import { loadPlugins } from './plugins.js';
import { dispatchMessage } from './commands.js';
export async function createRuntime(logger) {
  await initStore();
  const plugins = await loadPlugins(logger);
  let connectedAt = null;
  return {
    plugins,
    onOpen() { connectedAt = Date.now(); },
    async onMessages(sock, messages, type) {
      if (type !== 'notify') return;
      for (const message of messages) {
        if (!message.key?.remoteJid?.endsWith('@s.whatsapp.net')) continue;
        await dispatchMessage(sock, message, logger);
      }
    },
    diagnostics() { return { plugins, connectedAt, uptime:process.uptime(), memory:process.memoryUsage().rss }; }
  };
}
