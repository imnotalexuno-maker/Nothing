import 'dotenv/config';
import pino from 'pino';
import { config } from './config.js';
import { createRuntime } from './core/runtime.js';
import { startConnection } from './core/connection.js';
const logger=pino({level:config.logLevel});
let connection;
function banner() {
  console.log('\n  NOTHING · PRIVATE RUNTIME');
  console.log('  Modular Core · Multi-Prefix · Plugin System · v'+config.version+'\n');
}
async function main() {
  banner();
  console.log('  [BOOT] Preparando almacenamiento privado...');
  const runtime=await createRuntime(logger);
  console.log('  [OK] Núcleo listo · '+runtime.plugins+' plugins');
  console.log('  [OK] Prefijos globales: '+config.prefixes.join(' '));
  console.log('  [BOOT] Consultando WhatsApp Web...');
  connection=await startConnection(runtime);
}
function shutdown(signal) {
  console.log('\n  [STOP] '+signal+' · Cerrando Nothing...');
  connection?.stop();
  process.exit(0);
}
process.once('SIGINT',()=>shutdown('SIGINT'));
process.once('SIGTERM',()=>shutdown('SIGTERM'));
main().catch(error=>{console.error('\n  [FATAL] '+error.message+'\n');process.exitCode=1;});
