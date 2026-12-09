import { config } from '../config.js';

const MAX_TEXT_LENGTH = 1500;
const MAX_AUDIO_BYTES = 16 * 1024 * 1024;

export function getVoiceStatus() {
  return {
    configured: Boolean(config.audio.elevenlabs.key && config.audio.elevenlabs.voiceId),
    model: config.audio.elevenlabs.model,
    voiceId: config.audio.elevenlabs.voiceId
  };
}

export async function synthesizeSpeech(text) {
  const input = String(text ?? '').trim();
  const { key, voiceId, model } = config.audio.elevenlabs;
  if (!key) throw new Error('Falta ELEVENLABS_API_KEY en .env.');
  if (!voiceId) throw new Error('Falta ELEVENLABS_VOICE_ID en .env.');
  if (!input) throw new Error('Escribe el texto que quieres convertir en audio.');
  if (input.length > MAX_TEXT_LENGTH) throw new Error(`El texto supera el límite de ${MAX_TEXT_LENGTH} caracteres.`);

  const endpoint = new URL(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`);
  endpoint.searchParams.set('output_format', 'mp3_44100_128');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'xi-api-key': key,
      'content-type': 'application/json',
      accept: 'audio/mpeg'
    },
    body: JSON.stringify({ text: input, model_id: model }),
    signal: AbortSignal.timeout(90000)
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const detail = String(body?.detail?.message || body?.detail || body?.message || `HTTP ${response.status}`).slice(0, 220);
    throw new Error(`ElevenLabs (${response.status}): ${detail}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length) throw new Error('ElevenLabs devolvió un audio vacío.');
  if (bytes.length > MAX_AUDIO_BYTES) throw new Error('El audio supera el límite de tamaño permitido.');
  return bytes;
}
