import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, percent } from '../src/data/clinicalCases.ts';
for (const lesson of cases) {
  test(lesson.title, () => {
    const right = lesson.steps.map(q=>q.correct);
    assert.equal(percent(lesson,right),100);
    assert.equal(percent(lesson,[right[0],(right[1]+1)%3]),50);
    assert.equal(percent(lesson,right.map(i=>(i+1)%3)),0);
    assert.throws(()=>percent(lesson,[]));
    assert.throws(()=>percent(lesson,[-1,99]));
  });
}

import {recognize} from '../src/lib/caseTutor.ts';
import {bankVersion,readResult} from '../src/lib/caseResults.ts';

test('all answer labels, including distractors, map without consulting correct index',()=>{
  for(const lesson of cases) for(const q of lesson.steps) q.choices.forEach((label,index)=>{
    assert.deepEqual(recognize(q.choices,label),{kind:'exact',index});
    assert.deepEqual(recognize(q.choices,label.toUpperCase()),{kind:'exact',index});
  });
});
test('Latin short forms and Uzbek terms',()=>{
  for(const [lesson,step,text] of [[0,0,'Menimcha, N. radialis shikastlangan.'],[0,1,'A. profunda brachii'],
    [1,0,"O'rta nerv"],[1,1,'Karpal kanal'],[2,0,'Tirsak nervi'],[2,1,'M. adductor pollicis'],
    [3,0,'uzun ko‘krak nervi'],[3,1,'oldingi tishsimon mushak'],[4,0,'qoʻltiq nervi'],[4,1,'deltasimon mushak'],
    [5,0,'V2'],[5,1,'yumaloq teshik']]){
    const q=cases[lesson].steps[step];
    assert.deepEqual(recognize(q.choices,text),{kind:'exact',index:q.correct},text);
  }
});
test('uncertain answers request clarification and typo matches require confirmation',()=>{
  const choices=cases[0].steps[0].choices;
  for(const text of ['','???','bilmayman','N. medianus yoki N. radialis','N. radialis emas',
    'Nervus medianus, nervus ulnaris','Nervus radialis?', 'x'.repeat(321)]){
    assert.equal(recognize(choices,text).kind,'clarify',text);
  }
  assert.deepEqual(recognize(choices,'Nervus radialiss'),{kind:'confirm',index:1});
  assert.deepEqual(recognize(choices,'Panja osilgani uchun bilak nervi deb hisoblayman'),{kind:'confirm',index:1});
});
test('admin recalculates results and rejects incomplete or wrong-version records',()=>{
  const valid={version:bankVersion,caseIndex:0,answers:[1,1],uid:'T01',mode:'mixed',score:100};
  assert.equal(readResult(valid).score,50);
  for(const change of [{caseIndex:6},{version:'old'},{answers:[0]},{answers:[0,3]},{answers:[undefined,1]},{mode:'unknown'}])
    assert.equal(readResult({...valid,...change}),null);
});

import {reviewClues} from '../src/lib/caseTutor.ts';
test('all lessons have two clinical clues, separate from grading',()=>{
  for (const lesson of cases) {
    const step=lesson.steps[0];
    const cues=reviewClues(step.choices[step.correct],'');
    assert.equal(cues.length,2);
    assert.ok(cues.every(c=>!c.mentioned));
  }
  assert.deepEqual(reviewClues('Nervus maxillaris','Yuqori lab sezgisi').map(c=>c.mentioned),[true,false]);
});
