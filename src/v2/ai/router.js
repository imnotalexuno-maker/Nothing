import { config } from '../config.js';
import { providerOrder, providers, providerStatus } from './providers.js';

export function getAIStatus() {
  const status = providerStatus();
  return {
    primary: config.ai.primary,
    fallbacks: config.ai.fallbacks,
    providers: status,
    ready: status.some(item => item.configured)
  };
}

export function isQuotaError(error) {
  return error?.status === 429 || /quota|resource[_ -]?exhausted|rate.?limit/i.test(String(error?.message || ''));
}

function summarizeFailure(name, error) {
  const message = String(error?.message || 'error').slice(0, 180);
  return `${name}: ${message}`;
}

export async function askAI(prompt) {
  const input = String(prompt ?? '').trim();
  if (!input) throw new Error('Escribe una pregunta después de !ai.');
  if (input.length > 12000) throw new Error('La pregunta supera el límite de 12,000 caracteres.');

  const order = providerOrder();
  const configured = order.filter(name => config.ai.providers[name].key);
  if (!configured.length) {
    throw new Error('No hay proveedores configurados. Añade una API key y la configuración de su proveedor en .env.');
  }

  const failures = [];
  let geminiQuotaExceeded = false;
  for (const name of configured) {
    try {
      const answer = await providers[name](input);
      return {
        answer,
        provider: name === 'compatible' ? config.ai.providers.compatible.label || 'compatible' : name,
        model: config.ai.providers[name].model
      };
    } catch (error) {
      if (error?.noFallback) throw error;
      if (name === 'gemini' && isQuotaError(error)) geminiQuotaExceeded = true;
      failures.push(summarizeFailure(name, error));
    }
  }

  if (geminiQuotaExceeded) {
    const fallbackAdvice = configured.length > 1
      ? 'También fallaron los proveedores de respaldo: ' + failures.filter(item => !item.startsWith('gemini:')).join(' | ')
      : 'No hay otro proveedor configurado. Añade una clave válida de respaldo a .env para que Nothing pueda continuar cuando Gemini agote su cuota.';
    throw new Error(
      'Se agotó la cuota de Gemini (límite 429). No es un fallo de WhatsApp ni de Termux. ' +
      'Revisa los límites y la facturación de Gemini Developer API: https://ai.google.dev/gemini-api/docs/rate-limits. ' +
      fallbackAdvice
    );
  }

  throw new Error('Ningún proveedor pudo responder. ' + failures.join(' | '));
}
