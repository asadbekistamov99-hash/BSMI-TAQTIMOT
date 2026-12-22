import type {Attempt} from './study';

export function cleanAttempt(value:unknown):Attempt|null{
  const row=value as Attempt;
  if(!row || typeof row.id!=='string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(row.id)
    || !['topic','case','midterm','sample'].includes(row.mode||'')
    || typeof row.topicId!=='string' || !row.topicId || row.topicId.length>160
    || typeof row.topicNameUz!=='string' || !row.topicNameUz || row.topicNameUz.length>1500
    || ![0,1,2,3].includes(row.semester)
    || !Number.isInteger(row.score) || !Number.isInteger(row.total) || row.total<1 || row.score<0 || row.score>row.total
    || typeof row.date!=='string' || !Number.isFinite(Date.parse(row.date))) return null;
  const {id,mode,topicId,topicNameUz,score,total,semester,date}=row;
  return {id,mode,topicId,topicNameUz,score,total,semester,date,percentageVal:Math.round(100*score/total)};
}

export function combineAttempts(local:Attempt[],remote:unknown[]){
  const ids=new Set(local.map(a=>a?.id));
  const merged=[...local];
  for(const raw of remote){
    const row=cleanAttempt(raw);
    if(!row || ids.has(row.id)) continue;
    merged.push(row);
    ids.add(row.id);
  }
  return merged;
}
