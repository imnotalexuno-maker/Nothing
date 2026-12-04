import 'dotenv/config';
import pino from 'pino';
import { config } from './config.js';
import { createRuntime } from './core/runtime.js';

const logger = pino({ level: config.logLevel });
let webhook;
let connection;

function banner() {
  console.log('\n  NOTHING · PRIVATE RUNTIME');
  console.log('  ReStructure · Multi-Prefix · Plugin System · v' + config.version + '\n');
}

async function startDirect(runtime) {
  const { startConnection } = await import('./core/connection.js');
  connection = await startConnection(runtime, {
    logger,
    onFatal: () => process.exit(1)
  });
}

async function startBridge(runtime) {
  const { startBridgeWebhook } = await import('./core/bridge.js');
  webhook = await startBridgeWebhook(runtime, logger);
  console.log('  [OK] Webhook privado en ' + config.bridge.webhookHost + ':' + config.bridge.webhookPort);
  console.log('  [BOOT] Esperando al conector WhatsApp (Go/whatsmeow)...');
}

async function main() {
  banner();
  console.log('  [BOOT] Preparando almacenamiento privado...');
  const runtime = await createRuntime(logger);
  console.log('  [OK] Núcleo listo · ' + runtime.plugins + ' plugins');
  console.log('  [OK] Prefijos globales: ' + config.prefixes.join(' '));
  if (config.transport === 'bridge') await startBridge(runtime);
  else await startDirect(runtime);
}

async function shutdown(signal) {
  console.log('\n  [STOP] ' + signal + ' · Cerrando Nothing...');
  try {
    await connection?.stop();
    await new Promise(resolve => (webhook ? webhook.close(resolve) : resolve()));
  } finally {
    process.exit(0);
  }
}
process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
// Un rechazo no controlado no debe tumbar el bot: se registra y sigue.
process.on('unhandledRejection', reason => logger.error({ err: reason }, 'Unhandled rejection'));
main().catch(error => { console.error('\n  [FATAL] ' + error.message + '\n'); process.exit(1); });
