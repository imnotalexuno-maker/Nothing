import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import readline from 'node:readline/promises';

const envPath = path.resolve(process.cwd(), '.env');

async function ask(question, fallback = '') {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(question)).trim();
    return answer || fallback;
  } finally {
    rl.close();
  }
}

async function askSecret(question) {
  let hidden = false;
  try {
    execFileSync('stty', ['-echo'], { stdio: 'inherit' });
    hidden = true;
  } catch {
    console.log('Aviso: no se pudo ocultar la entrada. Evita que otras personas vean la terminal.');
  }
  try {
    return await ask(question);
  } finally {
    if (hidden) {
      try { execFileSync('stty', ['echo'], { stdio: 'inherit' }); } catch {}
      process.stdout.write('\n');
    }
  }
}

function setEnv(content, key, value) {
  const line = `${key}=${String(value).replace(/[\r\n]/g, '')}`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  return pattern.test(content) ? content.replace(pattern, line) : `${content.trimEnd()}\n${line}\n`;
}

function validateBaseUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('La URL no es válida.'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
    throw new Error('Por seguridad, la URL debe usar HTTPS (HTTP solo se permite en localhost).');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('La URL no debe incluir credenciales, parámetros ni fragmentos.');
  }
  return url.toString().replace(/\/+$/, '');
}

function identifyHost(baseUrl) {
  const host = new URL(baseUrl).hostname.toLowerCase();
  const known = [
    [/groq\.com$/, 'Groq'],
    [/openrouter\.ai$/, 'OpenRouter'],
    [/deepseek\.com$/, 'DeepSeek'],
    [/mistral\.ai$/, 'Mistral'],
    [/together\.xyz$/, 'Together AI'],
    [/fireworks\.ai$/, 'Fireworks AI'],
    [/cerebras\.ai$/, 'Cerebras'],
    [/x\.ai$/, 'xAI'],
    [/perplexity\.ai$/, 'Perplexity']
  ];
  return known.find(([pattern]) => pattern.test(host))?.[1] || host;
}

async function discoverModels(baseUrl, apiKey) {
  const response = await fetch(`${baseUrl}/models`, {
    headers: { authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || `HTTP ${response.status}`);
  const models = (data.data || data.models || [])
    .map(item => String(item.id || item.name || '').trim())
    .filter(Boolean);
  return [...new Set(models)].sort();
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Ejecuta este comando directamente en una terminal interactiva.');
  }

  console.log('\nNothing-AI · Detector de API compatible');
  console.log('La clave por sí sola no revela de forma fiable el proveedor ni el modelo.');
  console.log('Indica la URL oficial del servicio: Nothing consultará SOLO esa dirección.\n');

  const baseUrl = validateBaseUrl(await ask('Base URL (ej. https://api.groq.com/openai/v1): '));
  const label = await ask('Nombre del proveedor [detección por dominio]: ', identifyHost(baseUrl));
  const apiKey = await askSecret('API key (entrada oculta): ');
  if (!apiKey) throw new Error('No se guardó nada: la clave está vacía.');

  console.log('\nConsultando el catálogo de modelos en el endpoint indicado...');
  const models = await discoverModels(baseUrl, apiKey);
  if (!models.length) throw new Error('El endpoint respondió, pero no publicó modelos en /models.');

  const visible = models.slice(0, 40);
  visible.forEach((model, index) => console.log(`[${index + 1}] ${model}`));
  const selected = await ask('\nNúmero del modelo [1]: ', '1');
  const index = Number(selected) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= visible.length) {
    throw new Error('Selección de modelo no válida.');
  }

  let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  content = setEnv(content, 'AI_PROVIDER', 'compatible');
  const currentFallbacks = (content.match(/^AI_FALLBACKS=(.*)$/m)?.[1] || 'gemini,anthropic,openai')
    .split(/[;,]/).map(item => item.trim()).filter(item => item && item !== 'compatible');
  content = setEnv(content, 'AI_FALLBACKS', currentFallbacks.join(','));
  content = setEnv(content, 'COMPATIBLE_PROVIDER_NAME', label);
  content = setEnv(content, 'COMPATIBLE_BASE_URL', baseUrl);
  content = setEnv(content, 'COMPATIBLE_MODEL', visible[index]);
  content = setEnv(content, 'COMPATIBLE_API_KEY', apiKey);

  fs.writeFileSync(envPath, content, { mode: 0o600 });
  try { fs.chmodSync(envPath, 0o600); } catch {}

  console.log('\nConfiguración guardada en .env (permisos restringidos).');
  console.log(`Proveedor detectado por dominio: ${label}`);
  console.log(`Modelos encontrados: ${models.length} · Seleccionado: ${visible[index]}`);
  console.log('La clave solo se envió al dominio que escribiste. Nothing no la probó contra otros proveedores.');
  console.log('Ejecuta npm start y después !ai status en tu chat privado.');
}

main().catch(error => {
  console.error(`No se pudo configurar el proveedor: ${String(error.message).slice(0, 240)}`);
  process.exitCode = 1;
});
