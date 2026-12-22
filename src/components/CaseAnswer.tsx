import { useState } from 'react';
import { recognize, type Match } from '../lib/caseTutor';
import type { Step } from '../data/clinicalCases';

export function CaseAnswer({step,submit,reason,onReason}:{step:Step;submit:(index:number)=>void;reason?:string;onReason:(value:string)=>void}) {
  const [text,setText]=useState('');
  const [match,setMatch]=useState<Match>();
  function check(){
    const result=recognize(step.choices,text);
    if(result.kind==='exact') submit(result.index);
    else setMatch(result);
  }
  return <form onSubmit={e=>{e.preventDefault();check()}} className="space-y-3">
    <label className="block text-sm font-bold" htmlFor="case-answer">Anatomik tuzilma nomini yozing</label>
    <textarea id="case-answer" value={text} onChange={e=>{setMatch(undefined);setText(e.target.value)}}
      className="w-full border border-brand-border focus:outline-brand-accent rounded-xl p-3 focus:outline-brand-accent" maxLength={320} rows={3}
      placeholder="Lotincha nom yoki qisqa o‘zbekcha javob" autoComplete="off"/>
    {reason!==undefined && <label className="block text-sm font-bold">Qaysi belgilarga tayandingiz? (ixtiyoriy)
      <textarea className="mt-2 w-full border border-brand-border focus:outline-brand-accent rounded-xl p-3 font-normal" rows={2} maxLength={320}
        value={reason} onChange={e=>onReason(e.target.value)} placeholder="Vaziyatdagi ikkita belgini izohlang"/>
    </label>}
    <p className="text-xs text-slate-600">Faqat tuzilma nomi baholanadi. Bemorning shaxsiy ma’lumotlarini yozmang. Matn qurilmangizdan chiqmaydi.</p>
    {match?.kind==='clarify' && <p role="status" className="rounded-xl bg-amber-50 p-3">Javob aniq emas. Bitta tuzilma nomini yozing yoki variantlardan tanlang. Ball o‘zgarmadi.</p>}
    {match?.kind==='confirm' ? <div className="bg-brand-bg rounded-xl p-4">
      <p role="status">Siz <strong>{step.choices[match.index]}</strong> deb javob bermoqchimisiz?</p>
      <button type="button" onClick={()=>submit(match.index)} className="mt-3 rounded-xl bg-brand-accent font-bold text-white px-4 py-3">Javobni tasdiqlash</button>
    </div> : <button disabled={!text.trim()} className="rounded-xl bg-brand-accent font-bold text-white px-5 py-3 disabled:opacity-50">Tekshirish</button>}
  </form>;
}
