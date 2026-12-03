import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import qrcode from 'qrcode-terminal';

// Tipografía compacta de bloques: uniforme y legible en Termux.
const FONT = {
  N: ['█   █', '██  █', '█ █ █', '█  ██', '█   █'],
  O: [' ███ ', '█   █', '█   █', '█   █', ' ███ '],
  T: ['█████', '  █  ', '  █  ', '  █  ', '  █  '],
  H: ['█   █', '█   █', '█████', '█   █', '█   █'],
  I: ['█████', '  █  ', '  █  ', '  █  ', '█████'],
  G: [' ███ ', '█   █', '█  ██', '█   █', ' ███ '],
  "'": ['  █  ', '  █  ', '     ', '     ', '     '],
  S: [' ████', '█    ', ' ███ ', '    █', '████ ']
};

const WORD = "NOTHING'S";
const LOGO = Array.from({ length: 5 }, (_, row) =>
  WORD.split('').map(char => FONT[char][row]).join(' ')
);
const divider = () => `  ${'─'.repeat(Math.max(28, Math.min(58, (output.columns || 80) - 4)))}`;

export function showHeader(version) {
  console.clear();
  console.log('');
  for (const row of LOGO) console.log(`  ${row}`);
  console.log('');
  console.log("  NOTHING'S");
  console.log(divider());
  console.log('  Private Messaging System');
  console.log(`  Version ${version}`);
  console.log(divider());
  console.log('');
}

export async function askConnectionMethod() {
  const rl = readline.createInterface({ input, output });
  try {
    console.log('  Método de vinculación');
    console.log('');
    console.log('    [1] Código QR');
    console.log('    [2] Código de 8 dígitos');
    console.log('');
    const answer = (await rl.question('  Selecciona una opción [1/2]: ')).trim();
    if (!['1', '2'].includes(answer)) {
      throw new Error('Opción no válida. Ejecuta npm start e inténtalo de nuevo.');
    }
    if (answer === '1') return { method: 'qr' };

    const phone = (await rl.question('  Número con código de país, sin +: ')).trim();
    if (!/^\\d{8,15}$/.test(phone)) {
      throw new Error('Número no válido. Usa únicamente dígitos e incluye el código de país.');
    }
    return { method: 'pairing', phone };
  } finally {
    rl.close();
  }
}

export function showPairingCode(code) {
  console.log('');
  console.log(divider());
  console.log('  CÓDIGO DE VINCULACIÓN');
  console.log('');
  console.log(`       ${code}`);
  console.log('');
  console.log('  WhatsApp → Dispositivos vinculados');
  console.log('  → Vincular con número de teléfono');
  console.log(divider());
}

export function showQr(qr) {
  console.log('');
  console.log('  Escanea este QR desde WhatsApp → Dispositivos vinculados');
  console.log('');
  qrcode.generate(qr, { small: true });
}

export function status(label, detail = '') {
  const suffix = detail ? ` · ${detail}` : '';
  console.log(`  [${label}] ${new Date().toLocaleTimeString()} ${suffix}`);
}
