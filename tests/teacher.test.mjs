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

import {teacherLookup,canUpdateTeacher} from '../src/lib/teacher.ts';
test('teacher search keeps UID case and normalizes full email',()=>{
  assert.deepEqual(teacherLookup(' AbC-123 '),{kind:'uid',value:'AbC-123'});
  assert.equal(teacherLookup(' A.B+1@Gmail.com ').value,'a.b+1@gmail.com');
  for(const v of ['','@gmail.com','a@','a/b','a b']) assert.equal(teacherLookup(v),null);
});
test('teacher writes reject stale identity, changed role, self and blocked grants',()=>{
  const row={uid:'ABC',email:'test@example.invalid',enabled:false};
  const profile={email:row.email,isBlocked:false};
  assert.ok(canUpdateTeacher(row,'admin',profile,false));
  for(const p of [undefined,{...profile,email:'other'}, {...profile,isBlocked:true}])
    assert.ok(!canUpdateTeacher(row,'admin',p,false));
  assert.ok(!canUpdateTeacher(row,'ABC',profile,false));
  assert.ok(!canUpdateTeacher(row,'admin',profile,true));
  assert.ok(canUpdateTeacher({...row,enabled:true},'admin',{...profile,isBlocked:true},true));
});
