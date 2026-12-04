import { readFile } from 'node:fs/promises';
import { askConnectionMethod, showHeader, status } from './core/terminal.js';
import { startConnection } from './core/connection.js';

let socket;

async function main() {
  const packageInfo = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  showHeader(packageInfo.version);
  status('BOOT', 'Inicializando Nothing');

  const selection = await askConnectionMethod();
  console.log('');
  status('OK', 'Preferencias de vinculación configuradas');
  status('BOOT', 'Iniciando servicio de WhatsApp');
  console.log('');

  socket = await startConnection(selection);
}

function shutdown(signal) {
  status('INFO', `Señal ${signal} recibida. Deteniendo Nothing...`);
  socket?.end?.(new Error('Cierre solicitado por el usuario'));
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

main().catch((error) => {
  console.error('');
  console.error('  [ERROR] ' + (error?.message || 'Error inesperado'));
  console.error('  Nothing no pudo iniciar. Revisa la configuración e inténtalo de nuevo.');
  process.exitCode = 1;
});
