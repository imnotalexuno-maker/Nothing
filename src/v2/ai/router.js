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

export async function askAI(prompt) {
  const input = String(prompt ?? '').trim();
  if (!input) throw new Error('Escribe una pregunta después de !ai.');
  if (input.length > 12000) throw new Error('La pregunta supera el límite de 12,000 caracteres.');

  const order = providerOrder();
  const configured = order.filter(name => config.ai.providers[name].key);
  if (!configured.length) {
    throw new Error('No hay proveedores configurados. Añade GEMINI_API_KEY y, opcionalmente, las claves de respaldo en .env.');
  }

  const failures = [];
  for (const name of configured) {
    try {
      const answer = await providers[name](input);
      return { answer, provider: name, model: config.ai.providers[name].model };
    } catch (error) {
      if (error?.noFallback) throw error;
      failures.push(`${name}: ${String(error?.message || 'error').slice(0, 180)}`);
      // Fail over on provider/API errors. Do not retry indefinitely.
    }
  }
  throw new Error('Ningún proveedor pudo responder. ' + failures.join(' | '));
}
