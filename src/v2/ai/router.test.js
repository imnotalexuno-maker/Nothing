import test from 'node:test';
import assert from 'node:assert/strict';
import { getAIStatus } from './router.js';
import { providerOrder } from './providers.js';

test('Gemini is the default primary provider', () => {
  const status = getAIStatus();
  assert.equal(status.primary, 'gemini');
  assert.deepEqual(providerOrder(), ['gemini', 'anthropic', 'openai']);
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
