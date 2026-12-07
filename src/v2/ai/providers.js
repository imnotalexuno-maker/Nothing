import { config } from '../config.js';

const RETRYABLE = new Set([408, 409, 429, 500, 502, 503, 504]);
const TIMEOUT_MS = 120000;

function clean(value) {
  return String(value ?? '').trim();
}

function parseError(data, fallback) {
  return clean(data?.error?.message || data?.message || data?.error || fallback).slice(0, 500);
}

async function requestJson(url, init) {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(parseError(data, `HTTP ${response.status}`));
    error.status = response.status;
    error.retryable = RETRYABLE.has(response.status) || response.status === 401 || response.status === 403;
    throw error;
  }
  return data;
}

async function gemini(prompt) {
  const { key, model } = config.ai.providers.gemini;
  if (!key) throw new Error('Gemini no tiene API key configurada.');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const data = await requestJson(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 2048 }
    })
  });
  const text = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
  if (!text) {
    if (data.promptFeedback?.blockReason || data.candidates?.[0]?.finishReason === 'SAFETY') {
      const error = new Error('Gemini bloqueó la solicitud por sus políticas.');
      error.noFallback = true;
      throw error;
    }
    throw new Error('Gemini devolvió una respuesta vacía.');
  }
  return text;
}

async function anthropic(prompt) {
  const { key, model } = config.ai.providers.anthropic;
  if (!key) throw new Error('Anthropic no tiene API key configurada.');
  const data = await requestJson('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model, max_tokens: 2048, messages: [{ role: 'user', content: prompt }]
    })
  });
  const text = data.content?.filter(part => part.type === 'text').map(part => part.text).join('').trim();
  if (!text) throw new Error('Anthropic devolvió una respuesta vacía.');
  return text;
}

async function openai(prompt) {
  const { key, model } = config.ai.providers.openai;
  if (!key) throw new Error('OpenAI no tiene API key configurada.');
  const data = await requestJson('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model, messages: [{ role: 'user', content: prompt }],
      temperature: 0.7, max_tokens: 2048
    })
  });
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('OpenAI devolvió una respuesta vacía.');
  return text;
}

// OpenAI-compatible endpoints (Groq, OpenRouter, DeepSeek, Mistral, Together, etc.).
// The key is sent only to the exact base URL configured by the operator.
async function compatible(prompt) {
  const { key, model, baseUrl, label } = config.ai.providers.compatible;
  if (!key) throw new Error('El proveedor compatible no tiene API key configurada.');
  if (!baseUrl || !model) throw new Error('Falta COMPATIBLE_BASE_URL o COMPATIBLE_MODEL en .env.');
  const url = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const data = await requestJson(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model, messages: [{ role: 'user', content: prompt }],
      temperature: 0.7, max_tokens: 2048
    })
  });
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error(`${label || 'Proveedor compatible'} devolvió una respuesta vacía.`);
  return text;
}

export const providers = Object.freeze({ gemini, anthropic, openai, compatible });

export function providerOrder() {
  return [config.ai.primary, ...config.ai.fallbacks]
    .filter((name, index, list) => providers[name] && list.indexOf(name) === index);
}

export function providerStatus() {
  return providerOrder().map(name => ({
    name: name === 'compatible' ? config.ai.providers.compatible.label || 'compatible' : name,
    configured: Boolean(config.ai.providers[name].key),
    model: config.ai.providers[name].model
  }));
}
