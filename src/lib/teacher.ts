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
