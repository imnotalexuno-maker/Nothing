import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState
} from '@whiskeysockets/baileys';
import pino from 'pino';
import { handlePrivateMessage } from '../commands/index.js';
import { showPairingCode, showQr, status } from './terminal.js';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function startConnection(selection) {
  const { state, saveCreds } = await useMultiFileAuthState('./session');
  let pairingRequested = false;
  let connectionClosed = false;

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    markOnlineOnConnect: false,
    syncFullHistory: false,
    generateHighQualityLinkPreview: false,
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 30000,
    browser: ['Nothing', 'Chrome', '26.1.01']
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr && selection.method === 'qr') showQr(qr);

    if (
      connection === 'connecting' &&
      selection.method === 'pairing' &&
      !state.creds.registered &&
      !pairingRequested
    ) {
      pairingRequested = true;
      try {
        // Espera a que el WebSocket complete el inicio de conexión.
        await wait(5000);
        if (connectionClosed) return;
        const code = await sock.requestPairingCode(selection.phone);
        showPairingCode(code);
      } catch (error) {
        pairingRequested = false;
        logger.error({ err: error }, 'No se pudo generar el código de vinculación');
        status('ERROR', 'No se pudo generar el código. Comprueba la conexión e inténtalo de nuevo.');
      }
    }

    if (connection === 'open') {
      connectionClosed = false;
      status('OK', 'WhatsApp conectado');
      console.log('  Nothing está listo para recibir comandos privados.');
      console.log('');
    }

    if (connection === 'close') {
      connectionClosed = true;
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      status('WARN', shouldReconnect ? 'Conexión cerrada; reintentando...' : 'Sesión cerrada');
      if (shouldReconnect) {
        await wait(3000);
        startConnection(selection).catch((error) => {
          logger.error({ err: error }, 'Falló la reconexión');
        });
      } else {
        status('INFO', 'La sesión se cerró. Elimina la carpeta session solo si necesitas vincular de nuevo.');
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const message of messages) {
      await handlePrivateMessage(sock, message, logger);
    }
  });

  return sock;
}
