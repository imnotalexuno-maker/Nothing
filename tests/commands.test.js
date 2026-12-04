import test from 'node:test';
import assert from 'node:assert/strict';
import { matchCommand } from '../src/v2/core/commands.js';
test('multi-prefix parser accepts configured prefixes',()=>{
  for(const prefix of ['!','/','.','#']) {
    const parsed=matchCommand(prefix+'ping now',[prefix]);
    assert.equal(parsed.name,'ping');
    assert.deepEqual(parsed.args,['now']);
  }
});
test('messages without a prefix are ignored',()=>assert.equal(matchCommand('hello',['!','/']),null));
test('multiword arguments are preserved',()=>assert.equal(matchCommand('!remember a private note',['!']).raw,'a private note'));

test('longest matching prefix wins when prefixes overlap',()=>{ const parsed=matchCommand('!!ping',['!','!!']); assert.equal(parsed.prefix,'!!'); assert.equal(parsed.name,'ping'); });
