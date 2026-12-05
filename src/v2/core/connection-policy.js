// Reglas puras (sin dependencias) para decidir qué hacer cuando WhatsApp cierra la conexión.
// Los códigos coinciden con DisconnectReason de Baileys.

export const MAX_RELINKS = 3;        // limpiezas de sesión seguidas sin llegar a conectar
export const MAX_LINK_CLOSURES = 8;  // cierres seguidos mientras el dispositivo aún no está vinculado
export const MAX_RESTARTS = 10;      // reinicios solicitados por WhatsApp sin llegar a conectar
export const MAX_METHOD_ERRORS = 5;  // rechazos 405 seguidos

export function classifyDisconnect(code) {
  switch (code) {
    case 515: return { action: 'restart' };            // restartRequired: normal justo después de vincular
    case 401: case 500: case 411: return { action: 'relink' }; // sesión inválida o dañada: se limpia y se vincula de nuevo
    case 440: case 403: return { action: 'fatal' };    // otra instancia con la misma sesión / acceso denegado
    default: return { action: 'retry' };               // red, tiempo agotado, servicio no disponible, etc.
  }
}

// linked: la sesión ya estaba vinculada cuando se cerró la conexión.
export function describeDisconnect(code, detail = '', linked = true) {
  const extra = detail ? ` (${String(detail).slice(0, 120)})` : '';
  switch (code) {
    case 401:
      return linked
        ? 'WhatsApp cerró la sesión (401): fue retirada de Dispositivos vinculados o ya no es válida.' + extra
        : 'WhatsApp rechazó la vinculación (401): el código o QR venció, se escribió mal o quedó una sesión incompleta.' + extra;
    case 500: return 'La sesión local está dañada (500).' + extra;
    case 411: return 'WhatsApp rechazó la sesión por incompatibilidad de dispositivo (411).' + extra;
    case 440: return 'Otra instancia está usando esta misma sesión (440). Cierra la otra instancia de Nothing o de otro bot con este número.' + extra;
    case 403: return 'WhatsApp denegó el acceso (403). Revisa que la cuenta no esté restringida.' + extra;
    case 405: return 'WhatsApp rechazó la versión del cliente (405).' + extra;
    case 408: return 'Se agotó el tiempo de espera de la conexión (408).' + extra;
    case 428: return 'La conexión se cerró (428).' + extra;
    case 503: return 'El servicio de WhatsApp no está disponible por ahora (503).' + extra;
    case 515: return 'WhatsApp pidió reiniciar la conexión (515).' + extra;
    default: return `Conexión cerrada (${code ?? 'sin código'}).` + extra;
  }
}

export function backoffDelay(attempt) {
  return Math.min(2000 * 2 ** Math.max(0, attempt - 1), 60000);
}
