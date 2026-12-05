import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { askLinkMethod, normalizePhone, parseMethod } from '../src/v2/core/terminal.js';

test('normalizePhone keeps only digits and validates length', () => {
  assert.equal(normalizePhone('+52 271 135 0197'), '522711350197');
  assert.equal(normalizePhone('00 52 271 135 0197'), '522711350197');
  assert.equal(normalizePhone('12345'), null);
  assert.equal(normalizePhone('1234567890123456'), null);
  assert.equal(normalizePhone(''), null);
  assert.equal(normalizePhone(undefined), null);
});

test('parseMethod understands numbers and words', () => {
  assert.equal(parseMethod('1'), 'qr');
  assert.equal(parseMethod(' QR '), 'qr');
  assert.equal(parseMethod('2'), 'code');
  assert.equal(parseMethod('Código'), 'code');
  assert.equal(parseMethod('x'), null);
  assert.equal(parseMethod(''), null);
});

test('environment presets skip the menu', async () => {
  assert.deepEqual(await askLinkMethod({ method: 'qr' }), { method: 'qr' });
  assert.deepEqual(
    await askLinkMethod({ method: 'code', phone: '+52 271 135 0197' }),
    { method: 'code', phone: '522711350197' }
  );
});

test('an invalid NOTHING_PHONE is rejected', async () => {
  await assert.rejects(askLinkMethod({ method: 'code', phone: 'abc' }), /NOTHING_PHONE/);
});

test('without a terminal and without presets it explains what to set', async () => {
  await assert.rejects(
    askLinkMethod({ input: { isTTY: false }, output: new PassThrough() }),
    /NOTHING_LINK_METHOD/
  );
});

function scripted(answers) {
  const input = new PassThrough();
  input.isTTY = true;
  const output = new PassThrough();
  let step = 0;
  output.on('data', chunk => {
    const text = String(chunk);
    if (/Selecciona una opción|Número con código/.test(text) && step < answers.length) {
      const answer = answers[step];
      step += 1;
      setImmediate(() => input.write(answer + '\n'));
    }
  });
  return { input, output };
}

test('menu: option 1 returns QR without asking for a number', async () => {
  const io = scripted(['1']);
  assert.deepEqual(await askLinkMethod(io), { method: 'qr' });
});

test('menu: invalid option is asked again, then code asks for the number', async () => {
  const io = scripted(['9', '2', '12', '+52 271 135 0197']);
  assert.deepEqual(await askLinkMethod(io), { method: 'code', phone: '522711350197' });
});
