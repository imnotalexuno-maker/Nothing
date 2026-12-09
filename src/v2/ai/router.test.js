import test from 'node:test';
import assert from 'node:assert/strict';
import { getAIStatus, isQuotaError } from './router.js';
import { providerOrder, providers } from './providers.js';

test('Gemini is the default primary provider', () => {
  const status = getAIStatus();
  assert.equal(status.primary, 'gemini');
  assert.deepEqual(providerOrder(), ['gemini', 'anthropic', 'openai']);
});

test('OpenAI-compatible adapter is registered', () => {
  assert.equal(typeof providers.compatible, 'function');
});

test('AI status never exposes API keys', () => {
  const status = getAIStatus();
  const serialized = JSON.stringify(status);
  assert.equal(serialized.includes('API_KEY'), false);
  assert.equal(serialized.includes('AIza'), false);
});

test('provider order contains no duplicates', () => {
  const order = providerOrder();
  assert.equal(new Set(order).size, order.length);
});

test('Gemini quota errors are identified by HTTP 429', () => {
  assert.equal(isQuotaError({ status: 429, message: 'Too many requests' }), true);
});

test('Gemini quota errors are identified by provider message', () => {
  assert.equal(isQuotaError(new Error('You exceeded your current quota')), true);
});

test('ordinary authentication errors are not mislabeled as quota errors', () => {
  assert.equal(isQuotaError({ status: 401, message: 'Invalid API key' }), false);
});
