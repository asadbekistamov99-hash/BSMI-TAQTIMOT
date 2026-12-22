import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {cleanAttempt,combineAttempts} from '../src/lib/attemptSync.ts';
import {studentId} from '../src/lib/study.ts';
const row={id:randomUUID(),mode:'topic',topicId:'sem_1_top_1',topicNameUz:'Anatomiya',
 semester:1,score:2,total:3,date:new Date().toISOString()};

test('private history sends only score metadata and recomputes percentage',()=>{
  assert.deepEqual(cleanAttempt({...row,answers:[0],text:'private',percentageVal:90}),{...row,percentageVal:67});
  for(const change of [{score:4},{id:'bad/path'},{date:'never'},{mode:'unknown'},{semester:4},{total:0}])
    assert.equal(cleanAttempt({...row,...change}),null);
});
test('history retains local legacy entries and merges each remote id once',()=>{
  const next={...row,id:randomUUID()};
  const legacy={topicId:'old'};
  const local=[legacy,row];
  const merged=combineAttempts(local,[next,row,next,null]);
  assert.deepEqual(merged,[legacy,row,cleanAttempt(next)]);
  assert.deepEqual(combineAttempts(merged,[next]),merged);
  assert.equal(local.length,2);
});
test('only signed-in active students get a personal history key',()=>{
  for(const prop of ['isBlocked','isAnonymous','isGuest'])
    assert.equal(studentId({uid:'abc',[prop]:true}),undefined);
  assert.equal(studentId({uid:'abc'}),'abc');
});
