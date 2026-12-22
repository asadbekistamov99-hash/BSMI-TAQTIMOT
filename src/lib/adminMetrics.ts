function dateOf(value:any):Date|null{
  if(value==null) return null;
  const d=typeof value.toDate==='function'?value.toDate():
    new Date(typeof value.seconds==='number'?value.seconds*1000:value);
  return d instanceof Date && Number.isFinite(d.getTime())?d:null;
}

export function revenueByCurrency(payments:any[]){
  const totals:Record<string,number>={};
  const months=new Map<string,number>();
  for(const p of payments){
    if(!['completed','approved'].includes(p.status)) continue;
    const amount=Number(p.amount);
    const currency=String(p.currency||'UZS').toUpperCase();
    if(!Number.isFinite(amount)||amount<=0||!/^[A-Z]{3}$/.test(currency)) continue;
    totals[currency]=(totals[currency]||0)+amount;
    const date=dateOf(p.approvedAt??p.updatedAt??p.createdAt);
    if(!date||currency!=='UZS') continue;
    const month=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0');
    months.set(month,(months.get(month)||0)+amount);
  }
  return {totals,chart:Array.from(months,([name,value])=>({name,value})).sort((a,b)=>a.name.localeCompare(b.name))};
}

export function registrations(users:any[],range:string,now=new Date()){
  const monthly=range==='12months';
  const start=new Date(now.getFullYear(),now.getMonth()-(monthly?11:0),monthly?1:now.getDate()-29);
  const dates=users.map(u=>dateOf(u.createdAt)).filter((d):d is Date=>!!d && d<=now).sort((a,b)=>+a-+b);
  let index=0;
  while(index<dates.length && dates[index]<start) index++;
  return Array.from({length:monthly?12:30},()=>{
    const date=start.toLocaleDateString('uz-UZ',monthly?{month:'short',year:'numeric'}:{day:'numeric',month:'short'});
    if(monthly) start.setMonth(start.getMonth()+1);
    else start.setDate(start.getDate()+1);
    const previous=index;
    while(index<dates.length && dates[index]<start) index++;
    return {date,"Yangi O'quvchilar":index-previous,"Jami ro‘yxatdan o‘tganlar":index};
  });
}
