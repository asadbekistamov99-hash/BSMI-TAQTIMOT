import assert from 'node:assert/strict';
import test from 'node:test';
import {ALL_39_TOPICS} from '../src/data/allSemesterTopics.ts';
import {getCuratedQuizzesForTopic} from '../server/content/topicQuizzesData.ts';
import {activity,history,mark,practice,record,stats,studentId} from '../src/lib/study.ts';

for(const semester of [1,2,3]) test('semester '+semester+' practice preserves keys and covers multiple topics',()=>{
  const groups=ALL_39_TOPICS.filter(t=>t.semester===semester).map(t=>
    getCuratedQuizzesForTopic(t).map(q=>({...q,topic:t.id})));
  assert.equal(groups.length,13);
  for(const size of [10,30,50]){
    const cards=practice(groups,size);
    assert.equal(cards.length,size);
    assert.equal(new Set(cards.map(c=>c.question)).size,size);
    assert.equal(new Set(cards.map(c=>c.topic)).size,Math.min(size,13));
    const answers=cards.map(c=>{
      const original=groups.flat().find(q=>q.id===c.id);
      assert.equal(c.options[c.correctAnswerIndex],original.options[original.correctAnswerIndex]);
      assert.ok(c.explanation);
      return c.correctAnswerIndex;
    });
    assert.equal(mark(cards,answers),size);
    answers[0]=(answers[0]+1)%cards[0].options.length;
    assert.equal(mark(cards,answers),size-1);
    assert.throws(()=>mark(cards,answers.slice(1)));
  }
});

test('old results, separate guests and equal-score attempts survive without a 40-row cap',()=>{
  const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}};
  globalThis.localStorage=store();
  globalThis.sessionStorage=store();
  const row={score:1,total:2,date:new Date().toISOString(),topicId:'a',topicNameUz:'Dars',semester:1};
  localStorage.setItem('anatomy_quiz_history_T01',JSON.stringify([row]));
  for(let n=0;n<50;n++) assert.ok(record('T01',{...row,id:String(n)}));
  assert.ok(record('T01',{...row,id:'0'}));
  record(studentId({uid:'T01',isGuest:true}),{...row,id:'guest'});
  assert.equal(history().length,1);
  assert.equal(history('T01').length,51);
  assert.equal(history('T02').length,0);
  localStorage.setItem('anatomy_quiz_history_T02','corrupt');
  assert.equal(record('T02',{...row,id:'a'}),false);
  assert.equal(localStorage.getItem('anatomy_quiz_history_T02'),'corrupt');
});
test('weighted accuracy distinguishes an empty history from zero correct answers',()=>{
  assert.equal(stats([]).percent,null);
  assert.equal(stats([{score:0,total:2}]).percent,0);
  assert.deepEqual(stats([{score:1,total:1},{score:0,total:3}]),{score:1,total:4,percent:25});
});

test('leaderboard activity reads what the study pages store for that account',()=>{
  const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
  const saved=[globalThis.localStorage,globalThis.sessionStorage];
  globalThis.localStorage=store();globalThis.sessionStorage=store();
  try{
    assert.equal(record('u1',{id:'a',topicId:'t',topicNameUz:'T',score:1,total:2,date:'2026-01-01'}),true);
    localStorage.setItem('anatomy_completed_topics_u1','[{"topicId":"t"},{"topicId":"x"}]');
    localStorage.setItem('pomodoro_sessions_u1','[{"durationMinutes":25},{"durationMinutes":50},{}]');
    assert.deepEqual(activity({uid:'u1'}),{quizzes:1,topics:2,minutes:75});
    assert.deepEqual(activity({uid:'u2'}),{quizzes:0,topics:0,minutes:0});
    localStorage.setItem('anatomy_completed_topics_u1','{broken');
    assert.equal(activity({uid:'u1'}).topics,0);
  }finally{[globalThis.localStorage,globalThis.sessionStorage]=saved;}
});
