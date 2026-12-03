import packageInfo from '../package.json' with { type: 'json' };
import { askConnectionMethod, showHeader, status } from './core/terminal.js';
import { startConnection } from './core/connection.js';

async function main() {
  showHeader(packageInfo.version);
  status('BOOT', 'Inicializando Nothing');

  const selection = await askConnectionMethod();
  console.log('');
  status('OK', 'Preferencias de vinculación configuradas');
  status('BOOT', 'Iniciando servicio de WhatsApp');
  console.log('');

  await startConnection(selection);
}

main().catch((error) => {
  console.error('');
  console.error(`  [ERROR] ${error.message}`);
  console.error('  Nothing no pudo iniciar. Revisa la configuración e inténtalo de nuevo.');
  process.exitCode = 1;
});
