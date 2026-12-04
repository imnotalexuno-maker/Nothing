import test from 'node:test';
import assert from 'node:assert/strict';
import { backoffDelay, classifyDisconnect, describeDisconnect } from '../src/v2/core/connection-policy.js';
import { isPrivateJid } from '../src/v2/core/jid.js';

test('invalid or damaged sessions are cleaned and linked again', () => {
  for (const code of [401, 500, 411]) assert.equal(classifyDisconnect(code).action, 'relink');
});

test('restartRequired reconnects right away', () => {
  assert.equal(classifyDisconnect(515).action, 'restart');
});

test('a replaced session or forbidden access stops without touching the session', () => {
  for (const code of [440, 403]) assert.equal(classifyDisconnect(code).action, 'fatal');
});

test('network style failures are retried', () => {
  for (const code of [undefined, 408, 428, 503, 405]) assert.equal(classifyDisconnect(code).action, 'retry');
});

test('backoff grows and is capped', () => {
  assert.equal(backoffDelay(1), 2000);
  assert.equal(backoffDelay(2), 4000);
  assert.equal(backoffDelay(3), 8000);
  assert.equal(backoffDelay(20), 60000);
});

test('401 is described differently while linking and after being linked', () => {
  assert.match(describeDisconnect(401, '', true), /retirada de Dispositivos vinculados/);
  assert.match(describeDisconnect(401, '', false), /rechazó la vinculación/);
  assert.match(describeDisconnect(undefined), /sin código/);
});

test('only direct chats are private', () => {
  assert.equal(isPrivateJid('5215512345678@s.whatsapp.net'), true);
  assert.equal(isPrivateJid('123456789012345@lid'), true);
  assert.equal(isPrivateJid('120363000000000000@g.us'), false);
  assert.equal(isPrivateJid('status@broadcast'), false);
  assert.equal(isPrivateJid('@s.whatsapp.net'), false);
  assert.equal(isPrivateJid(undefined), false);
});
