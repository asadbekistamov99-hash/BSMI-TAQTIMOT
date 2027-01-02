import {useState} from 'react';
import {Link} from 'react-router-dom';
import {cases} from '../data/clinicalCases';
import {ALL_39_TOPICS} from '../data/allSemesterTopics';
import {loadSemesterQuizzes} from '../lib/paidContent';
import {semesters} from '../lib/entitlements';
import {mark,practice,record,studentId,type Card} from '../lib/study';

const button='bg-teal-800 text-white font-semibold rounded-xl px-5 py-3 disabled:opacity-50';
const box='rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 space-y-5';
const sample=cases.slice(0,2).map(lesson=>lesson.steps.map(q=>({
  topic:lesson.title, question:lesson.history+' '+q.prompt,
  options:q.choices,correctAnswerIndex:q.correct,explanation:q.why
})));

export default function Midterm({user,isAdmin}:{user:any;isAdmin:boolean}) {
  const access=isAdmin?[1,2,3]:semesters(user).filter(n=>n<=3);
  const [semester,setSemester]=useState(access[0]||0);
  const [size,setSize]=useState(10);
  const [cards,setCards]=useState<Card[]>([]);
  const [answers,setAnswers]=useState<number[]>([]);
  const [index,setIndex]=useState(0);
  const [score,setScore]=useState<number|null>(null);
  const [warning,setWarning]=useState('');
  const [loading,setLoading]=useState(false);
  const card=cards[index];
  const title=semester?semester+'-semestr · Oraliq nazorat mashqi':'Klinik mashq · Namuna';
  async function begin(){
    let groups:Card[][]=sample;
    if(semester){
      setLoading(true);
      setWarning('');
      try {
        groups=(await loadSemesterQuizzes(semester)).map(({order,quizzes})=>{
          const t=ALL_39_TOPICS.find(t=>t.semester===semester && t.order===order);
          return quizzes.map(q=>({...q,topic:order+'-mavzu · '+(t?.section||'')}));
        });
      } catch(e) {
        setWarning(e instanceof Error?e.message:'Savollar yuklanmadi.');
        return;
      } finally { setLoading(false); }
    }
    const count=semester?size:4;
    const next=practice(groups,count);
    if(next.length<count){setWarning('Yetarli savol topilmadi. Kamroq savol tanlang.');return;}
    setWarning('');
    setCards(next);
    setIndex(0);
    setScore(null);
    setAnswers(Array(count).fill(-1));
  }
  function finish(){
    const result=mark(cards,answers);
    setScore(result);
    if(!record(studentId(user),{id:crypto.randomUUID(),mode:semester?'midterm':'sample',
      topicId:'midterm-'+semester,topicNameUz:title,semester,score:result,total:cards.length,date:new Date().toISOString()}))
      setWarning('Natija saqlanmadi. Brauzer xotirasini tekshiring.');
  }
  const locked=semester!==0 && !access.includes(semester);
  return <section lang="uz" className="mx-auto max-w-3xl px-4 py-8 text-slate-900 space-y-5">
    <Link to="/student" className="text-teal-800 font-bold">← Talaba kabineti</Link>
    <h1 className="text-3xl font-black">Oraliq nazoratga tayyorgarlik</h1>
    {warning && <p role="alert" className="bg-amber-50 p-3">{warning}</p>}
    {locked ? <p role="alert">Semestrga kirish muddati tugagan. Kabinetda obunani tekshiring.</p> :
    !cards.length ? <div className={box}>
      <label className="block font-bold">Mashq turi
        <select className="block mt-2 w-full p-3 rounded-xl border" disabled={loading} value={semester} onChange={e=>setSemester(Number(e.target.value))}>
          <option value={0}>Namuna · 4 savol</option>
          {access.map(n=><option key={n} value={n}>{n}-semestr · Aralash test</option>)}
        </select>
      </label>
      {semester ? <fieldset><legend className="font-bold">Savollar soni</legend>
        <div className="flex gap-2 mt-2">{[10,30,50].map(n=><button className="border p-3 rounded-xl flex-1 aria-pressed:bg-slate-900 aria-pressed:text-white" key={n} aria-pressed={size===n} onClick={()=>setSize(n)}>{n}</button>)}</div>
      </fieldset> : <p>Ikki klinik vaziyat bo‘yicha mashq qiling. 10, 30 va 50 savolli testlar obunadagi semestrlar uchun ochiladi.</p>}
      <p className="text-sm text-slate-600">Javoblarni yakunlashgacha o‘zgartirish mumkin. Natija va izohlar oxirida ko‘rsatiladi. Bu mashq rasmiy bahoga ta’sir qilmaydi.</p>
      <p className="text-sm text-slate-600">{semester?'Manba — BSMI Anatomy semestr savollari banki.':'Manba — 3-semestr, 6-mavzu, B va D bo‘limlari.'} Mustaqil ilmiy tekshiruv yakunlanmagan.</p>
      <button className={button} disabled={loading} onClick={begin}>{loading?'Yuklanmoqda…':'Mashqni boshlash'}</button>
    </div> : score===null ? <div className={box}>
      <div className="flex justify-between gap-2 text-sm font-bold text-teal-800"><span>{card.topic}</span><span className="whitespace-nowrap">{index+1} / {cards.length}</span></div>
      <progress aria-label="Belgilangan javoblar" className="w-full h-2 accent-teal-700" value={answers.filter(n=>n>=0).length} max={cards.length}/>
      <h2 aria-live="polite" className="font-semibold text-lg">{card.question}</h2>
      <div className="space-y-2">{card.options.map((o,i)=>
        <button key={i} aria-pressed={answers[index]===i} className="block w-full text-left border p-4 rounded-xl aria-pressed:bg-teal-50 aria-pressed:border-teal-700 aria-pressed:text-teal-900"
          onClick={()=>setAnswers(answers.map((a,j)=>j===index?i:a))}>{String.fromCharCode(65+i)}. {o}</button>)}</div>
      <div className="flex gap-3 justify-between"><button className="disabled:opacity-40" disabled={!index} onClick={()=>setIndex(index-1)}>Oldingi</button>
        {index+1<cards.length?<button className={button} disabled={answers[index]<0} onClick={()=>setIndex(index+1)}>Keyingi</button>:
          <button className={button} disabled={answers.includes(-1)} onClick={finish}>Yakunlash</button>}</div>
    </div> : <div className={box}>
      <h2 className="font-black text-3xl" role="status">Natija · {Math.round(100*score/cards.length)}%</h2>
      <p>{score} ta to‘g‘ri · {cards.length-score} ta xato</p>
      {score<cards.length && <div className="bg-amber-50 rounded-xl p-4">
        <h3 className="font-semibold">Takrorlash uchun mavzular</h3>
        {[...new Set(cards.filter((q,i)=>answers[i]!==q.correctAnswerIndex).map(q=>q.topic))].map(topic=>
          <p className="mt-1 text-sm" key={topic}>{topic}</p>)}
      </div>}
      <div className="flex flex-wrap items-center gap-4"><button className={button} onClick={()=>{setCards([]);setWarning('')}}>Yangi mashq</button>
        <Link className="font-bold text-teal-800" to="/student">Tarixni ko‘rish →</Link></div>
      {cards.map((q,i)=><details key={i} open={answers[i]!==q.correctAnswerIndex} className="border-t pt-4">
        <summary className="font-semibold cursor-pointer">{answers[i]===q.correctAnswerIndex?'To‘g‘ri':'Xato'} · {i+1}. {q.topic}</summary>
        <p className="my-3">{q.question}</p>
        <p>Sizning javobingiz — {q.options[answers[i]]}</p>
        <p className="text-teal-800 font-semibold">To‘g‘ri javob — {q.options[q.correctAnswerIndex]}</p>
        <p className="mt-2 text-slate-600">{q.explanation}</p>
      </details>)}
    </div>}
  </section>;
}
