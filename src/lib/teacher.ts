export function validTeacherCode(value:unknown): value is string {
  return typeof value==='string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

export function recipient(value:string, sender:string) {
  const code=value.trim();
  if(!code) return {};
  if(!validTeacherCode(code) || code===sender) throw new Error('Invalid teacher');
  return {teacherId:code};
}

export function summarize(rows: {uid:string;score:number;title:string}[]) {
  const students=new Set<string>();
  const topics=new Map<string,{count:number;sum:number}>();
  for(const row of rows){
    students.add(row.uid);
    const topic=topics.get(row.title) || {count:0,sum:0};
    topic.count++;
    topic.sum+=row.score;
    topics.set(row.title,topic);
  }
  return {students:students.size,topics:Array.from(topics,([title,{count,sum}])=>({
    title,count,mean:Math.round(sum/count)
  })).sort((a,b)=>a.mean-b.mean)};
}

export function teacherLookup(input:string){
  const value=input.trim();
  if(validTeacherCode(value)) return {kind:'uid' as const,value};
  if(value.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return {kind:'email' as const,value:value.toLowerCase(),original:value};
  return null;
}

export function canUpdateTeacher(
  expected:{uid:string;email:string;enabled:boolean},adminUid:string,
  profile:{email?:unknown;isBlocked?:unknown}|undefined,enabled:boolean
){
  return validTeacherCode(expected.uid) && expected.uid!==adminUid && !!profile &&
    (profile.email??'')===expected.email && expected.enabled===enabled &&
    (enabled || profile.isBlocked===false);
}
