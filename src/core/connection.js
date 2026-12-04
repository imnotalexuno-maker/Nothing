import makeWASocket, {
  DisconnectReason,
  fetchLatestWaWebVersion,
  useMultiFileAuthState
} from '@whiskeysockets/baileys';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pino from 'pino';
import { handlePrivateMessage } from '../commands/index.js';
import { showPairingCode, showQr, status } from './terminal.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SESSION_DIR = path.join(ROOT, 'session');
const logger = pino({ level: process.env.LOG_LEVEL || 'warn' });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MAX_RECONNECT_ATTEMPTS = 5;
const PAIRING_DELAY_MS = 5000;

function getDisconnectCode(error) {
  return error?.output?.statusCode ?? error?.data?.statusCode;
}

function isTerminalDisconnect(code) {
  return [
    DisconnectReason.loggedOut,
    DisconnectReason.badSession,
    DisconnectReason.forbidden,
    DisconnectReason.connectionReplaced,
    DisconnectReason.multideviceMismatch
  ].filter((value) => value !== undefined).includes(code);
}

export async function startConnection(selection) {
  status('INFO', 'Consultando la versión actual de WhatsApp Web');

  const versionResult = await fetchLatestWaWebVersion({ timeout: 15000 });
  if (!versionResult.isLatest || !Array.isArray(versionResult.version)) {
    logger.error(
      { message: versionResult.error?.message || 'No se pudo resolver la revisión' },
      'Falló la consulta de la versión actual de WhatsApp Web'
    );
    throw new Error(
      'No se pudo obtener la versión actual de WhatsApp Web. Comprueba internet e inténtalo de nuevo.'
    );
  }

  const waVersion = versionResult.version;
  status('OK', `Versión de WhatsApp Web detectada: ${waVersion.join('.')}`);

  // La ruta es absoluta y pertenece exclusivamente al repositorio Nothing.
  // No reutilizar las credenciales de Nothing TSchool ni de otra instancia.
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
  let activeSocket = null;
  let reconnectAttempts = 0;
  let stopped = false;
  let pairingRequested = false;
  let reconnectTimer = null;

  const connect = () => {
    if (stopped) return null;

    pairingRequested = false;
    const sock = makeWASocket({
      version: waVersion,
      auth: state,
      logger,
      printQRInTerminal: false,
      markOnlineOnConnect: false,
      syncFullHistory: false,
      generateHighQualityLinkPreview: false,
      connectTimeoutMs: 60000,
      keepAliveIntervalMs: 30000,
      browser: ['Nothing', 'Chrome', '26.1.07']
    });

    activeSocket = sock;
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr && selection.method === 'qr') showQr(qr);

      if (
        qr &&
        selection.method === 'pairing' &&
        !state.creds.registered &&
        !pairingRequested
      ) {
        pairingRequested = true;
        void (async () => {
          await wait(PAIRING_DELAY_MS);
          if (stopped || activeSocket !== sock) return;

          try {
            const code = await sock.requestPairingCode(selection.phone);
            if (!stopped && activeSocket === sock) showPairingCode(code);
          } catch (error) {
            pairingRequested = false;
            logger.error({ message: error?.message }, 'No se pudo generar el código de vinculación');
            status('ERROR', 'No se pudo generar el código. Comprueba la conexión e inténtalo de nuevo.');
          }
        })();
      }

      if (connection === 'open') {
        reconnectAttempts = 0;
        status('OK', 'WhatsApp conectado');
        console.log('  Nothing está listo para recibir comandos privados.');
        console.log('');
      }

      if (connection === 'close' && activeSocket === sock) {
        activeSocket = null;
        pairingRequested = false;

        const code = getDisconnectCode(lastDisconnect?.error);
        const message = lastDisconnect?.error?.message || 'Motivo no disponible';

        if (isTerminalDisconnect(code)) {
          stopped = true;
          status('ERROR', `Sesión no recuperable (código ${code ?? 'desconocido'}).`);
          status('INFO', 'Revisa la sesión local y vuelve a vincular si WhatsApp la revocó. No compartas la carpeta session.');
          logger.warn({ statusCode: code, message }, 'Conexión detenida por cierre no recuperable');
          return;
        }

        if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          stopped = true;
          status('ERROR', 'Se alcanzó el límite de reconexiones automáticas.');
          status('INFO', 'Comprueba tu conexión a internet y vuelve a ejecutar npm start.');
          logger.error({ statusCode: code, message }, 'Límite de reconexiones alcanzado');
          return;
        }

        reconnectAttempts += 1;
        const delay = Math.min(3000 * (2 ** (reconnectAttempts - 1)), 30000);
        status('WARN', `Conexión cerrada (${code ?? 'sin código'}). Reintento ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} en ${Math.round(delay / 1000)} s.`);
        logger.warn({ statusCode: code, message, attempt: reconnectAttempts }, 'Conexión cerrada');

        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          if (!stopped) connect();
        }, delay);
      }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;

      for (const message of messages) {
        try {
          await handlePrivateMessage(sock, message, logger);
        } catch (error) {
          logger.error({ message: error?.message }, 'Error procesando un mensaje privado');
        }
      }
    });

    return sock;
  };

  return connect();
}
