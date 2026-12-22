import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter,Link,Route,Routes,useParams} from 'react-router-dom';
import {CasePractice} from '../src/components/CasePractice';
import {CaseReport} from '../src/components/CaseReport';
import {cases} from '../src/data/clinicalCases';
import type {readResult} from '../src/lib/caseResults';

type Session={uid:string;key:string};
type Row=NonNullable<ReturnType<typeof readResult>>;
async function api(path:string,key='',body?:unknown){
  const response=await fetch(path,{method:body?'POST':'GET',headers:{
    'Content-Type':'application/json',Authorization:'Bearer '+key
  },body:JSON.stringify(body)});
  if(!response.ok) throw new Error(String(response.status));
  return response.json();
}

function Report({session}:{session:Session}){
  const [rows,setRows]=useState<Row[]>();
  const [error,fail]=useState(false);
  const [revision,refresh]=useState(0);
  useEffect(()=>{
    let live=true;
    fail(false);
    api('/results',session.key).then(data=>{
      if(live) setRows(data.map((r:Row)=>({...r,date:new Date(r.date!)})));
    }).catch(()=>{if(live) fail(true)});
    return ()=>{live=false};
  },[revision,session]);
  return <>
    <div className="flex flex-wrap gap-3 my-4">
      <button className="rounded-xl border p-3" onClick={()=>refresh(n=>n+1)}>Yangilash</button>
      {!!rows?.length&&!error && <a className="rounded-xl border p-3" download="bsmi-pilot.json"
        href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(rows,null,2))}>JSON saqlash</a>}
    </div>
    <CaseReport rows={rows} signedIn error={error}/>
  </>;
}

function Notes(){
  const {id}=useParams();
  return <section className="rounded-xl p-5 bg-white space-y-4">
    <h2 className="font-bold text-xl">3-semestr · Mashq izohlari</h2>
    {cases.filter(c=>'sem_3_top_'+c.topic===id).map(c=><article key={c.title}>
      <b>{c.section} · {c.title}</b>
      {c.steps.map(q=><p className="mt-2" key={q.prompt}>{q.choices[q.correct]} · {q.why}</p>)}
    </article>)}
  </section>;
}

function Pilot(){
  const [session,login]=useState<Session>();
  const [error,fail]=useState(false);
  const student=session?.uid.startsWith('talaba');
  return <main className="max-w-4xl mx-auto px-4 py-6 text-slate-900">
    <header className="rounded-3xl bg-slate-900 text-white p-6 mb-5">
      <p className="text-teal-300 font-bold">BSMI ANATOMY · LOKAL PILOT</p>
      <h1 className="text-2xl font-black my-3">{!session?'Sinov hisobiga kirish':student?'Talaba kabineti':session.uid==='ustoz'?'O‘qituvchi kabineti':'Admin hisoboti'}</h1>
      <p>Faqat sinov ma’lumotlari. Server yopilganda ulashilgan hisobot o‘chadi.</p>
      {session && <div className="flex flex-wrap gap-4 mt-4 items-center">
        <b>{session.uid}</b>
        {student && <><Link to="/">Mashqlar</Link><Link to="/student">Ulashilgan natijalar</Link></>}
        <button className="border rounded-xl p-2" onClick={async()=>{
          try {await api('/logout',session.key,{})} catch { /* discard local session */ }
          window.location.reload();
        }}>Chiqish</button>
      </div>}
    </header>
    {!session ? <form className="max-w-md mx-auto rounded-3xl p-6 bg-white space-y-4" onSubmit={async e=>{
      e.preventDefault();
      const data=new FormData(e.currentTarget);
      try {login(await api('/login','',Object.fromEntries(data)));fail(false)}catch{fail(true)}
    }}>
      <label className="block">Login<input name="uid" required className="w-full border p-3 rounded-xl"/></label>
      <label className="block">Parol<input type="password" name="password" required className="w-full border p-3 rounded-xl"/></label>
      {error && <p role="alert">Kirish amalga oshmadi. Hisob va serverni tekshiring.</p>}
      <button className="rounded-xl bg-teal-800 text-white w-full py-3 font-bold">Kirish</button>
    </form> : student ? <>
      <p>O‘qituvchi kodi · <b>ustoz</b>. Bo‘sh qoldirsangiz, faqat admin bilan ulashiladi.</p>
      <Routes>
        <Route path="/" element={<CasePractice uid={session.uid} submit={async row=>{await api('/results',session.key,row)}}/>}/>
        <Route path="/student" element={<Report session={session}/>}/>
        <Route path="/topic/:id" element={<Notes/>}/>
      </Routes>
    </> : <Report session={session}/>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<MemoryRouter><Pilot/></MemoryRouter>);
