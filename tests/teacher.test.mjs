import test from 'node:test';
import assert from 'node:assert/strict';
import {recipient,validTeacherCode,summarize} from '../src/lib/teacher.ts';

test('sharing defaults to the admin only and preserves explicit recipient',()=>{
  assert.deepEqual(recipient('  ','student'),{});
  assert.deepEqual(recipient(' teach_1-A ','student'),{teacherId:'teach_1-A'});
});

test('malformed and self-directed teacher codes fail before the write',()=>{
  for(const code of ['student','a/b','../users','a b','a'.repeat(129)])
    assert.throws(()=>recipient(code,'student'));
  for(const code of [false,{},null,'']) assert.equal(validTeacherCode(code),false);
});

test('clinical summary counts distinct learners and averages attempts by topic',()=>{
  assert.deepEqual(summarize([]),{students:0,topics:[]});
  assert.deepEqual(summarize([
    {uid:'a',title:'B',score:100},{uid:'a',title:'A',score:0},
    {uid:'b',title:'A',score:50},{uid:'a',title:'A',score:0}
  ]),{students:2,topics:[{title:'A',mean:17,count:3},{title:'B',mean:100,count:1}]});
});
