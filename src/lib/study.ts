export type Attempt = {
  id?:string; topicId:string; topicNameUz:string; topicNameRu?:string; topicNameEn?:string;
  score:number; total:number; date:string; semester:number;
  mode?:'topic'|'midterm'|'sample'|'case'; percentageVal?:number;
};
export type Card = {
  topic:string; question:string; options:string[]; correctAnswerIndex:number; explanation:string;
};

export function studentId(user:any):string | undefined {
  return user?.uid && !user.isAnonymous && !user.isGuest && !user.isBlocked ? user.uid : undefined;
}

export function studyStore(uid?:string) {
  return uid ? localStorage : sessionStorage;
}

export function history(uid?:string):Attempt[] {
  const data = JSON.parse(studyStore(uid).getItem('anatomy_quiz_history_'+(uid || 'guest')) || '[]');
  if (!Array.isArray(data)) throw new Error('Invalid study history');
  return data.filter(r => r && typeof r.topicId === 'string' && typeof r.topicNameUz === 'string'
    && Number.isInteger(r.total) && r.total>0 && Number.isInteger(r.score) && r.score>=0
    && r.score<=r.total && Number.isFinite(Date.parse(r.date)));
}

export function record(uid:string|undefined, attempt:Attempt) {
  try {
    const storage=studyStore(uid);
    const key='anatomy_quiz_history_'+(uid || 'guest');
    const rows=JSON.parse(storage.getItem(key) || '[]');
    if (!Array.isArray(rows) || !attempt.id || !attempt.total) return false;
    if (!rows.some(r => r?.id === attempt.id)) {
      rows.push({...attempt,percentageVal:Math.round(100*attempt.score/attempt.total)});
      storage.setItem(key, JSON.stringify(rows));
      if(uid && typeof window!=='undefined') window.dispatchEvent(new CustomEvent('bsmi-attempt',{detail:{uid,attempt}}));
    }
    return true;
  } catch { return false; }
}

/** Activity totals behind the leaderboard score, from the keys the study pages write. */
export function activity(user:any) {
  const uid=studentId(user);
  const list=(key:string):any[]=>{
    try { const rows=JSON.parse(studyStore(uid).getItem(key) || '[]'); return Array.isArray(rows) ? rows : []; }
    catch { return []; }
  };
  const id=uid || 'guest';
  return {
    quizzes:list('anatomy_quiz_history_'+id).length,
    topics:list('anatomy_completed_topics_'+id).length,
    minutes:list('pomodoro_sessions_'+id).reduce((n,s)=>n+(Number(s?.durationMinutes) || 0),0)
  };
}

export function stats(rows:Attempt[]) {
  const total=rows.reduce((n,r)=>n+r.total,0);
  const score=rows.reduce((n,r)=>n+r.score,0);
  return { total,score, percent: total ? Math.round(100*score/total) : null };
}

function shuffled<T>(source:T[]) {
  const list=source.slice();
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}

// Draw one card per topic in each pass. Shuffle answer positions together with their key.
export function practice(groups:Card[][], size:number) {
  const queues=shuffled(groups.map(group=>shuffled(group)));
  const seen=new Set<string>();
  const cards:Card[]=[];
  while (cards.length<size && queues.some(q=>q.length)) {
    for (const queue of queues) {
      const card=queue.pop();
      if (!card || !card.options[card.correctAnswerIndex] || !card.explanation?.trim()) continue;
      const key=card.question.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const order=shuffled(card.options.map((_,i)=>i));
      cards.push({...card,options:order.map(i=>card.options[i]),correctAnswerIndex:order.indexOf(card.correctAnswerIndex)});
      if (cards.length===size) break;
    }
  }
  return cards;
}

export function mark(cards:Card[], answers:number[]) {
  if (!cards.length || cards.length!==answers.length || cards.some((c,i)=>!Number.isInteger(answers[i]) || !c.options[answers[i]]))
    throw new Error('Barcha savollarga javob bering.');
  return cards.filter((c,i)=>answers[i]===c.correctAnswerIndex).length;
}
