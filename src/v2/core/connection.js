import makeWASocket, { DisconnectReason, fetchLatestWaWebVersion, useMultiFileAuthState } from '@whiskeysockets/baileys';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import { mkdir } from 'node:fs/promises';
import { config } from '../config.js';
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
const logger = pino({ level:config.logLevel });
const terminalCodes = new Set([DisconnectReason.loggedOut,DisconnectReason.badSession,DisconnectReason.forbidden,DisconnectReason.connectionReplaced,DisconnectReason.multideviceMismatch].filter(value => value !== undefined));
function codeOf(error) { return error?.output?.statusCode ?? error?.data?.statusCode; }
async function askMode() {
  const { createInterface } = await import('node:readline/promises');
  const rl = createInterface({input:process.stdin,output:process.stdout});
  try {
    const choice = (await rl.question('  Método de vinculación [1 QR / 2 código]: ')).trim();
    if (choice === '2') {
      const phone = (await rl.question('  Número con código de país (solo dígitos): ')).replace(/\D/g,'');
      if (!/^\d{8,15}$/.test(phone)) throw new Error('Número no válido. Incluye el código de país.');
      return {mode:'pairing',phone};
    }
    return {mode:'qr'};
  } finally { rl.close(); }
}
export async function startConnection(runtime) {
  await mkdir(config.sessionDir,{recursive:true});
  const {state,saveCreds} = await useMultiFileAuthState(config.sessionDir);
  const link = state.creds.registered ? {mode:'existing'} : await askMode();
  let stopped=false, attempts=0, socket=null, timer=null, pairing=false;
  async function connect() {
    if (stopped) return;
    const result = await fetchLatestWaWebVersion({timeout:15000});
    if (!Array.isArray(result.version) || !result.isLatest) throw new Error('No se pudo verificar la versión actual de WhatsApp Web.');
    const sock = makeWASocket({
      version:result.version,auth:state,logger,printQRInTerminal:false,
      browser:['Nothing','Chrome',config.version],markOnlineOnConnect:false,
      syncFullHistory:false,generateHighQualityLinkPreview:false,
      connectTimeoutMs:60000,keepAliveIntervalMs:25000
    });
    socket=sock;
    sock.ev.on('creds.update',saveCreds);
    sock.ev.on('connection.update',async update=>{
      if(socket!==sock || stopped) return;
      if(update.qr) {
        if(link.mode==='qr') { console.log('\n  Escanea desde Dispositivos vinculados:\n'); qrcode.generate(update.qr,{small:true}); }
        else if(!pairing && !state.creds.registered) {
          pairing=true; await sleep(1800);
          if(socket!==sock || stopped) return;
          try { console.log('\n  Código de vinculación: ' + await sock.requestPairingCode(link.phone) + '\n'); }
          catch(error) { pairing=false; logger.error({err:error},'Pairing code failed'); }
        }
      }
      if(update.connection==='open') { attempts=0; runtime.onOpen(); console.log('\n  [OK] Nothing conectado · chats privados solamente.\n'); }
      if(update.connection==='close') {
        socket=null;
        const code=codeOf(update.lastDisconnect?.error);
        if(terminalCodes.has(code)) { stopped=true; console.error('\n  [AUTH] Sesión rechazada por WhatsApp ('+code+'). Revisa la vinculación local.\n'); return; }
        if(attempts>=6) { stopped=true; console.error('\n  [ERROR] Se agotaron los reintentos.\n'); return; }
        const delay=Math.min(2500*2**attempts,30000); attempts++;
        console.warn('  [WARN] Conexión cerrada ('+(code ?? 'sin código')+'). Reintento '+attempts+'/6 en '+Math.ceil(delay/1000)+' s.');
        clearTimeout(timer); timer=setTimeout(()=>connect().catch(error=>{logger.error({err:error},'Reconnect failed');stopped=true;}),delay);
      }
    });
    sock.ev.on('messages.upsert',({messages,type})=>{
      void runtime.onMessages(sock,messages,type).catch(error=>logger.error({err:error},'Message runtime failed'));
    });
  }
  await connect();
  return { stop() { stopped=true; clearTimeout(timer); socket?.end?.(new Error('Nothing stopped')); socket=null; } };
}
