import { mkdir } from 'node:fs/promises';
import { config } from '../config.js';
import {
  backoffDelay, classifyDisconnect, describeDisconnect,
  MAX_LINK_CLOSURES, MAX_METHOD_ERRORS, MAX_RELINKS, MAX_RESTARTS
} from './connection-policy.js';
import { acquireLock, wipeSession } from './session.js';
import * as terminal from './terminal.js';

const PAIRING_DELAY_MS = 2500;
const VERSION_TTL_MS = 30 * 60 * 1000;
const EVENTS = ['connection.update', 'creds.update', 'messages.upsert'];

async function loadBaileys() {
  try {
    const mod = await import('@whiskeysockets/baileys');
    return {
      makeWASocket: typeof mod.default === 'function' ? mod.default : mod.makeWASocket,
      useMultiFileAuthState: mod.useMultiFileAuthState,
      fetchLatestWaWebVersion: mod.fetchLatestWaWebVersion
    };
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND') {
      throw new Error('Faltan dependencias. Ejecuta npm install y vuelve a iniciar. (' + String(error.message).split('\n')[0] + ')');
    }
    throw error;
  }
}

// Conexión directa con WhatsApp (Baileys) dentro del mismo proceso.
// Sin puente externo: npm start pregunta QR o código solo cuando el dispositivo aún no está vinculado.
export async function startConnection(runtime, options = {}) {
  const logger = options.logger ?? (await import('pino')).default({ level: config.logLevel });
  const sessionDir = options.sessionDir ?? config.sessionDir;
  const lockFile = options.lockFile ?? config.lockFile;
  const presetLink = options.link ?? config.link;
  const ui = { ...terminal, ...options.ui };
  const sleep = options.sleep ?? (ms => new Promise(resolve => setTimeout(resolve, ms)));
  const later = options.later ?? ((fn, ms) => setTimeout(fn, ms));
  const cancel = options.cancel ?? (handle => clearTimeout(handle));
  const onFatal = options.onFatal ?? (() => {});
  const baileys = await (options.loadBaileys ?? loadBaileys)();
  const release = await (options.acquireLock ?? acquireLock)(lockFile);

  let auth = null;
  let link = null;          // { method: 'qr' | 'code', phone? } mientras el dispositivo no esté vinculado
  let socket = null;
  let generation = 0;       // invalida eventos de sockets anteriores
  let stopped = false;
  let timer = null;
  let saving = Promise.resolve();
  let version = null;
  let retryAttempts = 0, relinks = 0, linkClosures = 0, restarts = 0, methodErrors = 0;

  const flushSaves = () => saving.catch(() => {});
  function queueSave() {
    const { saveCreds } = auth;
    saving = saving.then(() => saveCreds()).catch(error => logger.error({ err: error }, 'No se pudieron guardar las credenciales'));
  }
  async function loadAuth() {
    await mkdir(sessionDir, { recursive: true, mode: 0o700 });
    auth = await baileys.useMultiFileAuthState(sessionDir);
  }
  function detach(sock) {
    if (!sock) return;
    for (const event of EVENTS) { try { sock.ev.removeAllListeners(event); } catch { /* ignorar */ } }
    try { sock.end(new Error('Nothing cerró este socket')); } catch { /* ya cerrado */ }
  }

  async function halt() {
    stopped = true;
    generation += 1;
    if (timer) cancel(timer);
    timer = null;
    detach(socket);
    socket = null;
    await flushSaves();
    await release();
  }
  async function fail(message) {
    await halt();
    ui.status('ERROR', message);
    onFatal(message);
  }
  function schedule(delay) {
    if (stopped) return;
    if (timer) cancel(timer);
    timer = later(() => {
      timer = null;
      connect().catch(error => { void fail(error?.message || 'Error inesperado al conectar.'); });
    }, delay);
  }

  async function resolveVersion() {
    if (version && Date.now() - version.at < VERSION_TTL_MS) return version.value;
    let fallback;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const result = await baileys.fetchLatestWaWebVersion({ timeout: 15000 });
        if (Array.isArray(result?.version)) {
          if (result.isLatest) { version = { value: result.version, at: Date.now() }; return version.value; }
          fallback = result.version;
        }
      } catch (error) { logger.warn({ err: error }, 'Falló la consulta de versión de WhatsApp Web'); }
      if (attempt < 3) await sleep(1000 * attempt);
    }
    ui.status('WARN', 'No se pudo confirmar la versión actual de WhatsApp Web; se usa la incluida en Baileys.');
    version = { value: fallback, at: Date.now() - VERSION_TTL_MS + 60000 };
    return fallback;
  }

  async function prepareLink() {
    if (auth.state.creds.registered) { link = null; return; }
    if (!link) link = await ui.askLinkMethod(presetLink);
  }

  async function connect() {
    if (stopped) return;
    const mine = ++generation;
    await flushSaves();
    await prepareLink();
    if (stopped || mine !== generation) return;
    const waVersion = await resolveVersion();
    if (stopped || mine !== generation) return;

    const sock = baileys.makeWASocket({
      ...(waVersion ? { version: waVersion } : {}),
      auth: auth.state, logger, printQRInTerminal: false,
      browser: ['Ubuntu', 'Chrome', '22.04.4'], // así aparece en Dispositivos vinculados
      markOnlineOnConnect: false, syncFullHistory: false, generateHighQualityLinkPreview: false,
      connectTimeoutMs: 60000, keepAliveIntervalMs: 25000
    });
    socket = sock;
    const state = { pairingRequested: false };

    sock.ev.on('creds.update', () => { if (mine === generation) queueSave(); });
    sock.ev.on('connection.update', update => {
      handleUpdate(sock, mine, state, update).catch(error => {
        logger.error({ err: error }, 'Error procesando el estado de la conexión');
        ui.status('ERROR', error?.message || 'Error inesperado en la conexión.');
      });
    });
    sock.ev.on('messages.upsert', ({ messages, type }) => {
      if (mine !== generation) return;
      Promise.resolve(runtime.onMessages(sock, messages, type)).catch(error => logger.error({ err: error }, 'Falló el procesamiento de mensajes'));
    });
  }

  async function handleUpdate(sock, mine, state, update) {
    if (mine !== generation || stopped) return;
    const { connection, lastDisconnect, qr } = update;
    if (qr) await handleQr(sock, mine, state, qr);
    if (connection === 'open') handleOpen();
    if (connection === 'close') await handleClose(sock, mine, lastDisconnect);
  }

  async function handleQr(sock, mine, state, qr) {
    if (auth.state.creds.registered || !link) return;
    if (link.method === 'qr') { await ui.showQr(qr); return; }
    if (state.pairingRequested) return; // un solo código por socket: pedir otro invalida el anterior
    state.pairingRequested = true;
    await sleep(PAIRING_DELAY_MS);
    if (stopped || mine !== generation) return;
    try {
      const code = await sock.requestPairingCode(link.phone);
      if (!stopped && mine === generation) ui.showPairingCode(code);
    } catch (error) {
      state.pairingRequested = false; // el siguiente evento QR reintenta
      logger.error({ err: error }, 'requestPairingCode falló');
      ui.status('ERROR', 'No se pudo generar el código: ' + (error?.message || 'error desconocido') + '. Se reintentará.');
    }
  }

  function handleOpen() {
    const justLinked = Boolean(link);
    retryAttempts = 0; relinks = 0; linkClosures = 0; restarts = 0; methodErrors = 0;
    link = null;
    runtime.onOpen?.();
    ui.status('OK', justLinked ? 'Dispositivo vinculado y conectado · solo chats privados' : 'WhatsApp conectado · solo chats privados');
  }

  async function handleClose(sock, mine, lastDisconnect) {
    if (sock !== socket) return;
    socket = null;
    const error = lastDisconnect?.error;
    const code = error?.output?.statusCode ?? error?.data?.statusCode ?? error?.statusCode;
    const wasRegistered = Boolean(auth.state.creds.registered);
    const text = describeDisconnect(code, error?.message, wasRegistered);
    logger.warn({ statusCode: code, message: error?.message }, 'Conexión cerrada');
    const { action } = classifyDisconnect(code);

    if (action === 'fatal') { await fail(text); return; }

    if (action === 'restart') {
      restarts += 1;
      if (restarts > MAX_RESTARTS) { await fail('WhatsApp pidió reiniciar la conexión demasiadas veces seguidas. Vuelve a ejecutar npm start.'); return; }
      ui.status('INFO', 'WhatsApp pidió reiniciar la conexión (es normal justo después de vincular).');
      schedule(500);
      return;
    }

    if (action === 'relink') {
      relinks += 1;
      if (relinks > MAX_RELINKS) {
        await fail(`${text} Ya se limpió la sesión ${MAX_RELINKS} veces sin lograr conectar. Revisa que el número sea correcto, que no haya otra instancia o dispositivo con este bot y que Baileys esté al día.`);
        return;
      }
      ui.status('AUTH', text);
      ui.status('INFO', 'Se limpia la sesión local y se prepara una vinculación nueva.');
      generation += 1;
      detach(sock);
      await flushSaves();
      await sleep(300); // deja terminar escrituras pendientes de Baileys antes de borrar
      if (stopped) return;
      await wipeSession(sessionDir);
      await loadAuth();
      if (stopped) return;
      if (wasRegistered) link = null; // la sesión estaba vinculada y fue revocada: se vuelve a elegir método
      schedule(1500);
      return;
    }

    // retry: red, tiempo agotado, servicio no disponible, 405...
    if (!wasRegistered) {
      linkClosures += 1;
      if (linkClosures > MAX_LINK_CLOSURES) { await fail('No se completó la vinculación después de varios intentos. Ejecuta npm start e inténtalo de nuevo.'); return; }
    }
    if (code === 405) {
      methodErrors += 1;
      version = null; // forzar nueva consulta de versión
      if (methodErrors >= MAX_METHOD_ERRORS) { await fail(text + ' Se repitió varias veces: Baileys probablemente esté desactualizado.'); return; }
    }
    retryAttempts += 1;
    const delay = backoffDelay(retryAttempts);
    ui.status('WARN', `${text} Reintento ${retryAttempts} en ${Math.round(delay / 1000)} s.`);
    schedule(delay);
  }

  try {
    await loadAuth();
    await connect();
  } catch (error) {
    await halt();
    throw error;
  }
  return { stop: halt };
}
