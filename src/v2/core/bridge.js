import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';

function validToken(received, expected) {
  if (!expected || expected.length < 32 || received.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(received), Buffer.from(expected));
}

async function readBody(req, limit = 16 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('payload too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export async function sendBridgeMessage(jid, text) {
  if (!config.bridge.apiToken || config.bridge.apiToken.length < 32) {
    throw new Error('BRIDGE_API_TOKEN no está configurado correctamente');
  }
  const response = await fetch(new URL('/send', config.bridge.url), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + config.bridge.apiToken
    },
    body: JSON.stringify({ to: jid, text }),
    signal: AbortSignal.timeout(22000)
  });
  if (!response.ok) throw new Error('El conector WhatsApp respondió HTTP ' + response.status);
  return response.json();
}

export async function startBridgeWebhook(runtime, logger) {
  if (!config.bridge.webhookToken || config.bridge.webhookToken.length < 32) {
    throw new Error('Configura BRIDGE_WEBHOOK_TOKEN (mínimo 32 caracteres)');
  }
  const server = http.createServer(async (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('cache-control', 'no-store');
    if (req.method !== 'POST' || req.url !== '/events') {
      res.writeHead(404).end();
      return;
    }
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!validToken(token, config.bridge.webhookToken)) {
      res.writeHead(401).end();
      return;
    }
    try {
      const event = await readBody(req);
      const accepted = await runtime.onBridgeMessage(event);
      res.writeHead(accepted ? 202 : 204, { 'content-type': 'application/json' });
      res.end(accepted ? JSON.stringify({ accepted: true }) : '');
    } catch (error) {
      logger.warn({ err: error }, 'Rejected bridge webhook payload');
      res.writeHead(error.message === 'payload too large' ? 413 : 400).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.bridge.webhookPort, config.bridge.webhookHost, resolve);
  });
  return server;
}
