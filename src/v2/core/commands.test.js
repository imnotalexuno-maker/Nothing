import test from 'node:test';
import assert from 'node:assert/strict';
import { matchCommand } from './commands.js';

test('matches a command with any configured prefix', () => {
  assert.deepEqual(matchCommand('/help', ['!', '/']), {
    prefix: '/', name: 'help', args: [], raw: ''
  });
});

test('prefers the longest prefix', () => {
  assert.equal(matchCommand('!!ping', ['!', '!!']).prefix, '!!');
});

test('does not parse text without a prefix', () => {
  assert.equal(matchCommand('hello', ['!', '/']), null);
});

test('preserves command arguments', () => {
  assert.deepEqual(matchCommand('!remember hello world', ['!']), {
    prefix: '!', name: 'remember', args: ['hello', 'world'], raw: 'hello world'
  });
});
