import {Stethoscope,ClipboardList,History,ArrowRight} from 'lucide-react';
import {StudyHeader,studyLayout,studyCard,studyTitle,studyAction} from './StudyHeader';
import {recipient} from '../lib/teacher';
import {reviewClues} from '../lib/caseTutor';
import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {cases,percent} from '../data/clinicalCases';
import {CaseAnswer} from '../components/CaseAnswer';
import {record} from '../lib/study';

type Attempt={title:string;score:number;date:string};
function load(key:string):Attempt[] {
  try {
    const rows=JSON.parse(localStorage.getItem(key)||'[]');
    return Array.isArray(rows)?rows.filter(r=>typeof r?.title==='string' && Number.isFinite(r.score) && typeof r.date==='string').slice(0,20):[];
  } catch {return [];}
}

export type Submission={uid:string;id:string;index:number;answers:number[];mode:string;teacherId?:string};
type Submit=(row:Submission)=>Promise<void>;

function ShareResult({uid,id,index,answers,mode,submit}:{submit:Submit;uid:string;id:string;index:number;answers:number[];mode:string}) {
  const [state,setState]=useState<'ready'|'sending'|'sent'|'error'>('ready');
  const [code,setCode]=useState('');
  async function send(){
    setState('sending');
    try {
      await submit({uid,id,index,answers,mode,...recipient(code,uid)});
      setState('sent');
    } catch {setState('error');}
  }
  return <div className="mt-5 border-t pt-4 text-sm">
    <p>Ulashsangiz, admin va kodini kiritgan o‘qituvchingiz hisob identifikatori, mashq, javob raqamlari, rejim va vaqtni ko‘radi. Yozgan matningiz yuborilmaydi.</p>
    {state!=='sent' && <label className="block mt-3">O‘qituvchi kodi (ixtiyoriy)
      <input disabled={state==='sending'} value={code} onChange={e=>setCode(e.target.value)} className="block w-full border p-3 rounded-xl"/>
    </label>}
    {state==='sent'?<p role="status">Natija ulashildi.</p>:<button disabled={state==='sending'} onClick={send} className="my-2 font-bold text-brand-accent">
      {state==='sending'?'Tasdiq kutilmoqda…':code.trim()?'Admin va o‘qituvchi bilan ulashish':'Natijani admin bilan ulashish'}</button>}
    {state==='error' && <p role="alert">Ulashib bo‘lmadi. O‘qituvchi kodi, ulanish va hisobni tekshiring.</p>}
  </div>;
}

export function CasePractice({uid,submit}:{uid?:string;submit:Submit}) {
  const [params,setParams]=useSearchParams();
  const requested=Number(params.get('case'));
  const index=Number.isInteger(requested) && cases[requested]?requested:0;
  const key='bsmi-cases-v1-'+uid;
  const [history,setHistory]=useState(()=>uid?load(key):[]);
  function save(row:Attempt) {
    const rows=[row,...history].slice(0,20);
    setHistory(rows);
    if(uid) localStorage.setItem(key,JSON.stringify(rows));
  }
  return <section lang="uz" className={studyLayout}>
    <StudyHeader icon={Stethoscope} eyebrow={'3-semestr · '+cases[index].topic+'-mavzu'} title="Klinik mashq"
      actions={<Link className={studyAction} to="/student">Talaba kabineti <ArrowRight size={16}/></Link>}>
      <p>AI Case Simulator · Klinik mashqlar faqat ta’lim uchun. Tashxis qo‘yilmaydi. O‘qituvchi tasdig‘i kutilmoqda.</p>
    </StudyHeader>
    <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="rounded-3xl bg-brand-card border border-brand-border shadow-sm p-4 min-w-0">
        <h2 className={studyTitle+" flex items-center gap-2 px-1 py-2 mb-3"}><ClipboardList className="text-brand-accent" size={20}/>Vaziyatlar</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2">{cases.map((c,i)=>
          <button key={i} disabled={i===index} aria-current={i===index?'step':undefined} onClick={()=>setParams({case:String(i)})}
            className="group rounded-xl border border-brand-border p-2 sm:p-3 text-left text-xs sm:text-sm leading-snug font-semibold flex gap-2 sm:gap-3 items-center enabled:hover:bg-brand-bg disabled:bg-brand-primary disabled:text-white">
            <span aria-hidden className="hidden sm:grid place-items-center font-bold text-xs h-8 w-8 shrink-0 rounded-lg bg-brand-bg text-slate-600 group-disabled:bg-brand-accent group-disabled:text-white">{String(i+1).padStart(2,'0')}</span>
            {c.title}
          </button>)}</div>
      </aside>
      <Session submit={submit} key={index} index={index} uid={uid} save={save}/>
    </div>
    <div className={studyCard}>
    <h2 className={studyTitle+" flex items-center gap-2 mb-2"}><History className="text-brand-accent" size={20}/>Mashqlar tarixi</h2>
    <small>{uid?'Oxirgi 20 natija shu brauzerda ko‘rsatiladi.':'Mehmon tarixi kabinetda varaq yopilguncha saqlanadi.'}</small>
    {!history.length && <p className="mt-2 text-sm text-brand-muted">Bu ro‘yxatda hali natijalar yo‘q.</p>}
    {history.map((r,i)=><p key={i} className="border-b py-3">{r.date} · {r.title} · <b>{r.score}%</b></p>)}
    </div>
  </section>;
}

function Session({index,uid,save,submit}:{submit:Submit;index:number;uid?:string;save:(row:Attempt)=>void}) {
  const lesson=cases[index];
  const [reason,setReason]=useState('');
  const [written,setWritten]=useState(false);
  const [answers,setAnswers]=useState<number[]>([]);
  const [modes,setModes]=useState<boolean[]>([]);
  const [choice,setChoice]=useState<number>();
  const [id,setId]=useState('');
  const [warning,setWarning]=useState(false);
  const step=lesson.steps[answers.length];
  const mode=modes.every(Boolean)?'text':modes.some(Boolean)?'mixed':'choice';
  function next(){
    if(choice===undefined || !step) return;
    const completed=[...answers,choice];
    setReason('');
    setAnswers(completed);
    setModes([...modes,written]);
    setChoice(undefined);
    if(completed.length!==lesson.steps.length) return;
    const attempt=crypto.randomUUID();
    setId(attempt);
    const date=new Date();
    const ok=record(uid,{id:attempt,topicId:String(index),mode:'case',topicNameUz:'Klinik mashq · '+lesson.title,
      score:completed.filter((a,i)=>a===lesson.steps[i].correct).length,total:completed.length,semester:3,date:date.toISOString()});
    try {
      save({title:lesson.title,score:percent(lesson,completed),date:date.toLocaleString('uz-UZ')});
      setWarning(!ok);
    } catch {setWarning(true);}
  }
  return <div className={studyCard}>
    <div className="flex items-center gap-2 text-xs font-bold text-brand-accent tracking-widest uppercase">
      <Stethoscope size={17}/> Vaziyat {String(index+1).padStart(2,'0')}
    </div>
    <h2 className="mt-2 mb-4 text-xl sm:text-2xl font-extrabold tracking-tight">{lesson.title}</h2>
    <p className="leading-relaxed border-l-4 border-brand-accent bg-brand-bg/60 rounded-r-xl px-4 py-3">{lesson.history}</p>
    {step ? <div key={answers.length}>
      <h2 className="mt-6 mb-4 font-bold text-lg">{answers.length+1}/{lesson.steps.length} · {step.prompt}</h2>
      {choice===undefined && <div className="flex mb-4 gap-1 bg-brand-bg p-1 rounded-xl">{['Variantlar','Erkin javob'].map((label,i)=>
        <button key={i} aria-pressed={written===Boolean(i)} onClick={()=>setWritten(Boolean(i))}
          className="rounded-lg py-2.5 flex-1 font-bold text-sm text-brand-muted aria-pressed:bg-brand-card aria-pressed:shadow-sm aria-pressed:text-brand-accent">{label}</button>)}</div>}
      {written && choice===undefined ? <CaseAnswer step={step} submit={setChoice} reason={answers.length===0?reason:undefined} onReason={setReason}/> :
      step.choices.map((label,i)=><button key={label} disabled={choice!==undefined} onClick={()=>setChoice(i)}
        className={'mb-2 w-full flex gap-3 items-center text-left rounded-xl p-3 font-semibold border transition-colors '+(choice===undefined?'border-brand-border hover:bg-brand-bg hover:border-brand-primary':step.correct===i?'bg-emerald-50 border-emerald-600':choice===i?'bg-rose-50 border-rose-500':'border-brand-border text-brand-muted')}>
          <span aria-hidden className="shrink-0 w-8 h-8 grid place-items-center bg-brand-bg rounded-lg text-sm font-bold text-brand-primary">{String.fromCharCode(65+i)}</span>{label}</button>)}
      {choice!==undefined && <div role="status" className="mt-4">
        <b>{choice===step.correct?'To‘g‘ri':'Xato'}. Javob — {step.choices[step.correct]}</b>
        <p className="my-3">{step.why}</p>
        {written && reason.trim() && <div className="bg-slate-50 rounded-xl p-4 mb-4 text-sm">
          <b>Izohdagi belgilar</b>
          {reviewClues(step.choices[step.correct],reason).map(cue=>
            <p key={cue.label}>{cue.mentioned?'Tilga olindi':'Qayta ko‘rib chiqing'} — {cue.label}</p>)}
          <p className="mt-2">Bu yordamchi kalit iboralarni topadi. Izohning mantiqiy to‘g‘riligi ballga kiritilmaydi.</p>
        </div>}
        <button className={studyAction} onClick={next}>
          {answers.length+1===lesson.steps.length?'Natijani ko‘rish':'Davom etish'}</button>
      </div>}
    </div> : <>
      <h2 role="status" className="text-3xl my-5 font-black">Natija · {percent(lesson,answers)}%</h2>
      {lesson.steps.map((q,i)=><div key={i} className="mb-5"><b>{q.prompt}</b>
        <p>Sizning javobingiz — {q.choices[answers[i]]}. To‘g‘ri javob — {q.choices[q.correct]}.</p><p className="mt-2 text-slate-600">{q.why}</p></div>)}
      <button className="rounded-xl border p-3 font-bold" onClick={()=>{setAnswers([]);setModes([]);setWarning(false)}}>Qayta ishlash</button>
      {warning && <p role="alert">Natijani to‘liq saqlab bo‘lmadi. Brauzer xotirasini tekshiring.</p>}
      {uid && <ShareResult submit={submit} uid={uid} id={id} index={index} answers={answers} mode={mode}/>}
    </>}
    <div className="text-sm text-slate-600 mt-6 border-t pt-4">
      <Link to={'/topic/sem_3_top_'+lesson.topic} className="font-bold text-brand-accent underline">
        {lesson.topic===6?'Yelka chigalining uzun va kalta tarmoqlari':'Uch shoxli nerv'} · {lesson.section} bo‘limi
      </Link>
      {lesson.topic===10 && <p className="mt-2">Dars bibliografiyasi — F. Bahodirov, «Odam anatomiyasi» (2005), 318–325-betlar. F. H. Netter, atlas, 116-rasm. Birlamchi nashrlar mustaqil tekshirilmagan.</p>}
      <p className="mt-2">Mahalliy model atamani taniydi. Ball darsdagi javob kaliti bo‘yicha hisoblanadi.</p>
    </div>
  </div>;
}
