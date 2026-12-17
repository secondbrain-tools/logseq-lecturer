import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { sha1 } from '../src/sha1.js';
import { resolveSchema, uuidV5 } from '../src/model.js';
import schema from '../config/schema.js';
for (const size of [0,1,3,55,56,63,64,65,127,1000]) test(`UUID SHA-1 matches node:crypto for ${size} bytes`,()=>{
  const input=Uint8Array.from({length:size},(_,i)=>(i*17+91)%256);
  assert.equal(Buffer.from(sha1(input)).toString('hex'),createHash('sha1').update(input).digest('hex'));
});
test('UUID generation works with global crypto completely absent',async()=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto');
  try {
    Object.defineProperty(globalThis,'crypto',{value:undefined,configurable:true});
    assert.equal(await uuidV5('www.widgets.com','6ba7b810-9dad-11d1-80b4-00c04fd430c8'),'21f7f8de-8051-5b89-8680-0195ef798b6a');
    assert.equal((await resolveSchema(schema)).tags.length,25);
  }finally{Object.defineProperty(globalThis,'crypto',descriptor);}
});
