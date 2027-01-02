import {ALL_CURATED_QUIZZES, getCuratedQuizzesForTopic} from '../server/content/topicQuizzesData.ts';
import {ALL_39_TOPICS} from '../src/data/allSemesterTopics.ts';

function audit(name, banks) {
  let invalid=0,missing=0,repeats=0;
  const counts=banks.map(({id,quizzes})=>{
    const seen=new Set();
    for(const q of quizzes){
      const key=q.question?.trim().toLowerCase();
      if(seen.has(key)) repeats++;
      seen.add(key);
      if(!key || !Array.isArray(q.options) || q.options.length<2 ||
        q.options.some(x=>typeof x!=='string'||!x.trim()) ||
        !Number.isInteger(q.correctAnswerIndex) || !q.options[q.correctAnswerIndex]){
        console.error({id,question:q.question});
        invalid++;
      }
      if(!q.explanation?.trim()) missing++;
    }
    if(!quizzes.length) console.error('Empty lesson',id);
    return quizzes.length;
  });
  const total=counts.reduce((sum,n)=>sum+n,0);
  console.log({name,topics:counts.length,total,min:Math.min(...counts),max:Math.max(...counts),
    below50:counts.filter(n=>n<50).length,invalid,missing,repeats});
  if(!total || invalid || counts.includes(0) || missing || repeats) process.exitCode=1;
}

audit('source',ALL_CURATED_QUIZZES.map(t=>({id:t.topicOrder,quizzes:t.quizzes})));
audit('curriculum',ALL_39_TOPICS.map(t=>({id:t.id,quizzes:getCuratedQuizzesForTopic(t)})));
