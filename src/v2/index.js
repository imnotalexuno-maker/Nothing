import 'dotenv/config';
import pino from 'pino';
import { config } from './config.js';
import { createRuntime } from './core/runtime.js';
import { startBridgeWebhook } from './core/bridge.js';

const logger = pino({ level: config.logLevel });
let webhook;

function banner() {
  console.log('\n  NOTHING · PRIVATE RUNTIME');
  console.log('  ReStructure · whatsmeow Bridge · Multi-Prefix · v' + config.version + '\n');
}

async function main() {
  banner();
  console.log('  [BOOT] Preparando almacenamiento privado...');
  const runtime = await createRuntime(logger);
  console.log('  [OK] Núcleo listo · ' + runtime.plugins + ' plugins');
  console.log('  [OK] Prefijos globales: ' + config.prefixes.join(' '));
  webhook = await startBridgeWebhook(runtime, logger);
  console.log('  [OK] Webhook privado en ' + config.bridge.webhookHost + ':' + config.bridge.webhookPort);
  console.log('  [BOOT] Esperando al conector WhatsApp (Go/whatsmeow)...');
}

async function shutdown(signal) {
  console.log('\n  [STOP] ' + signal + ' · Cerrando Nothing...');
  await new Promise(resolve => webhook?.close(resolve) ?? resolve());
  process.exit(0);
}
process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
main().catch(error => { console.error('\n  [FATAL] ' + error.message + '\n'); process.exitCode = 1; });
