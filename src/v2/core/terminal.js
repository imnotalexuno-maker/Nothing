import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const MAX_TRIES = 5;

export function status(label, detail = '') {
  console.log(`  [${label}] ${new Date().toLocaleTimeString()}${detail ? ' · ' + detail : ''}`);
}

// Devuelve solo dígitos (código de país incluido) o null si no parece un número válido.
export function normalizePhone(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '').replace(/^00/, '');
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

export function parseMethod(raw) {
  const value = String(raw ?? '').trim().toLowerCase();
  if (['1', 'qr'].includes(value)) return 'qr';
  if (['2', 'c', 'code', 'codigo', 'código', 'pairing'].includes(value)) return 'code';
  return null;
}

// Pregunta una línea y falla limpio si la entrada se cierra (Ctrl+D, terminal sin stdin).
function ask(rl, prompt) {
  return new Promise((resolve, reject) => {
    const onClose = () => reject(new Error('Entrada cerrada antes de elegir el método de vinculación.'));
    rl.once('close', onClose);
    rl.question(prompt).then(
      answer => { rl.off('close', onClose); resolve(answer); },
      error => { rl.off('close', onClose); reject(error); }
    );
  });
}

// Elige cómo vincular: variables de entorno primero; si faltan, menú directo (QR o código).
export async function askLinkMethod({ method: preset, phone: presetPhone, input = stdin, output = stdout } = {}) {
  let method = parseMethod(preset);
  let phone = presetPhone ? normalizePhone(presetPhone) : null;
  if (presetPhone && !phone) throw new Error('NOTHING_PHONE no es válido. Usa solo dígitos e incluye el código de país.');
  if (method === 'qr') return { method: 'qr' };
  if (method === 'code' && phone) return { method, phone };
  if (!input.isTTY) {
    throw new Error('No hay terminal interactiva para elegir la vinculación. Define NOTHING_LINK_METHOD=qr, o NOTHING_LINK_METHOD=code junto con NOTHING_PHONE.');
  }

  const rl = readline.createInterface({ input, output });
  try {
    if (!method) {
      output.write('\n  Método de vinculación\n\n    [1] Código QR\n    [2] Código de 8 dígitos\n\n');
      for (let tries = 0; !method; tries += 1) {
        if (tries >= MAX_TRIES) throw new Error('Opción no válida. Ejecuta npm start e inténtalo de nuevo.');
        method = parseMethod(await ask(rl, '  Selecciona una opción [1/2]: '));
        if (!method) output.write('  Escribe 1 para QR o 2 para código.\n');
      }
    }
    if (method === 'qr') return { method };
    for (let tries = 0; !phone; tries += 1) {
      if (tries >= MAX_TRIES) throw new Error('Número no válido. Usa solo dígitos e incluye el código de país.');
      phone = normalizePhone(await ask(rl, '  Número con código de país (solo dígitos, sin +): '));
      if (!phone) output.write('  Número no válido. Ejemplo: código de país + número, sin espacios.\n');
    }
    return { method, phone };
  } finally {
    rl.close();
  }
}

export function showPairingCode(code) {
  const text = String(code || '');
  const shown = text.length === 8 ? `${text.slice(0, 4)}-${text.slice(4)}` : text;
  console.log('');
  console.log('  ────────────────────────────────────────');
  console.log('  CÓDIGO DE VINCULACIÓN');
  console.log('');
  console.log(`       ${shown}`);
  console.log('');
  console.log('  WhatsApp → Dispositivos vinculados');
  console.log('  → Vincular con el número de teléfono');
  console.log('  ────────────────────────────────────────');
  console.log('');
}

export async function showQr(qr) {
  const { default: qrcode } = await import('qrcode-terminal');
  console.log('\n  Escanea este QR desde WhatsApp → Dispositivos vinculados\n');
  qrcode.generate(qr, { small: true });
}
