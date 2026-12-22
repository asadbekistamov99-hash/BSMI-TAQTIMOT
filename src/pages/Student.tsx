import StudentLogin from '../components/StudentLogin';
import HistorySync from '../components/HistorySync';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,BookOpen,Clock,Target,ClipboardCheck} from 'lucide-react';
import {history,stats,studentId,studyStore,type Attempt} from '../lib/study';
import {semesters} from '../lib/entitlements';
import {ALL_39_TOPICS} from '../data/allSemesterTopics';

type Completion={topicId:string;titleUz:string;semester:number};
const panel='rounded-3xl border border-slate-200 bg-white p-5 sm:p-7';
const date=(iso:string)=>new Date(iso).toLocaleString('uz-UZ',{dateStyle:'short',timeStyle:'short'});

export default function Student({user}:{user:any}) {
  const uid=studentId(user);
  const [filter,setFilter]=useState(0);
  const [query,setQuery]=useState('');
  const [rows,setRows]=useState<Attempt[]>([]);
  const [topics,setTopics]=useState<Completion[]>([]);
  const [ms,setMs]=useState(0);
  const [error,setError]=useState(false);
  const [limit,setLimit]=useState(10);
  useEffect(()=>{
    function load(){
      try {
        const store=studyStore(uid);
        setRows(history(uid).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)));
        setMs(Math.max(0,Number(store.getItem('bsmi_study_ms_'+(uid||'guest')))||0));
        const list=uid ? JSON.parse(store.getItem('anatomy_completed_topics_'+uid)||'[]') : [];
        if (!Array.isArray(list)) throw new Error();
        const seen=new Set();
        setTopics(list.filter(t=>{
          if (!t || typeof t.topicId!=='string' || seen.has(t.topicId)) return false;
          seen.add(t.topicId);
          return true;
        }).reverse());
        setError(false);
      } catch { setError(true); }
    }
    load();
    window.addEventListener('storage',load);
    window.addEventListener('bsmi-history',load);
    return ()=>{
      window.removeEventListener('storage',load);
      window.removeEventListener('bsmi-history',load);
    };
  },[uid]);
  const visible=rows.filter(r=>(!filter || Number(r.semester)===filter) && r.topicNameUz.toLowerCase().includes(query.trim().toLowerCase()));
  const done=topics.filter(t=>!filter || Number(t.semester)===filter);
  const summary=stats(visible);
  const recent=visible.slice(0,7).reverse();
  const active=semesters(user).filter(id=>id!==99);
  const minutes=Math.floor(ms/60000);
  const metrics=[
    [BookOpen,'Tugallangan mavzular',String(done.length)],
    [ClipboardCheck,'Test urinishlari',String(visible.length)],
    [Target,'To‘g‘ri javoblar',summary.percent===null?'—':summary.percent+'%'],
    [Clock,'Jami faol vaqt',minutes?minutes+' daq':Math.floor(ms/1000)+' soniya']
  ] as const;
  return <section lang="uz" className="max-w-6xl mx-auto px-4 py-8 space-y-5 text-slate-900">
    <div className="rounded-3xl bg-slate-900 p-6 sm:p-9 flex flex-wrap justify-between gap-5 items-center text-white">
      <div className="min-w-0">
        <p className="text-teal-300 text-xs font-bold tracking-widest uppercase">Talaba kabineti</p>
        <h1 className="text-3xl font-black mt-2 break-words">{user?.displayName || 'Mehmon'}</h1>
        <p className="mt-2 text-sm text-slate-300">{uid ? 'Test natijalari hisob bilan sinxronlanadi. Faol vaqt shu qurilmada hisoblanadi.' : 'Mehmon natijalari shu varaq yopilguncha saqlanadi. Shaxsiy tarix uchun tizimga kiring.'}</p>
        {uid && <p className="mt-1 text-sm">{active.length?'Ochiq semestrlar · '+active.join(', '):'Faol semestr obunasi yo‘q'}</p>}
      </div>
      <Link to="/teacher" className="text-teal-200 font-bold">O‘qituvchi kabineti →</Link>
      <Link to="/midterm" className="inline-flex gap-3 items-center px-5 py-3 rounded-xl font-bold bg-teal-300 text-slate-900">Oraliq nazorat mashqi <ArrowRight size={18}/></Link>
    </div>
    {uid ? <HistorySync uid={uid}/> : <StudentLogin/>}
    {error && <p role="alert" className="p-4 bg-amber-50">Saqlangan ma’lumotlarni to‘liq o‘qib bo‘lmadi. Brauzer xotirasini tekshiring.</p>}
    <div className="grid grid-cols-2 sm:flex gap-2">{[0,1,2,3].map(n=><button key={n} aria-pressed={filter===n} onClick={()=>{setFilter(n);setLimit(10)}}
      className="rounded-xl border px-3 py-2 text-sm bg-white font-bold aria-pressed:bg-teal-800 aria-pressed:text-white">{n?n+'-semestr':'Barchasi'}</button>)}</div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{metrics.map(([Icon,label,value])=><div key={label} className={panel}>
      <Icon className="text-teal-700" size={21}/><p className="font-black text-2xl mt-3">{value}</p><p className="text-sm text-slate-600">{label}</p>
    </div>)}</div>
    <div className="grid gap-5 md:grid-cols-2">
      <div className={panel}>
        <h2 className="text-lg font-bold">Oxirgi 7 urinish</h2>
        {recent.length ? <>
          <div className="mt-5 h-36 flex gap-2 items-end">{recent.map((r,i)=>{
            const pct=Math.round(100*r.score/r.total);
            return <div key={i} title={r.topicNameUz+' · '+date(r.date)} className="flex-1 h-full flex flex-col justify-end items-center gap-1 text-xs font-bold">
              {pct}%<div className="w-full max-w-12 bg-teal-600 rounded-t-md" style={{height:Math.max(2,pct)+'px'}}/>
            </div>
          })}</div>
          <p className="text-sm mt-3 text-slate-600">Tanlangan testlarda {summary.total} javobdan {summary.score} tasi to‘g‘ri. Eng yangi natija o‘ngda.</p>
        </>:<p className="mt-4 text-slate-500">Birinchi mashqdan so‘ng natijangiz shu yerda ko‘rinadi.</p>}
      </div>
      <div className={panel}>
        <h2 className="text-lg font-bold">O‘rganilgan mavzular</h2>
        <div className="max-h-52 overflow-auto mt-3">{done.map(t=><Link key={t.topicId} className="block py-2 text-teal-800 border-b hover:underline" to={'/topic/'+encodeURIComponent(t.topicId)}>
          {typeof t.titleUz==='string' && t.titleUz || ALL_39_TOPICS.find(c=>c.id===t.topicId)?.title.uz || 'Mavzuni ochish'}</Link>)}
          {!done.length && <p className="text-slate-500 mb-4">Darsni tugatgach, uni mavzu sahifasida o‘rganilgan deb belgilang.</p>}
        </div>
        <Link className="inline-block mt-3 text-teal-800 font-bold" to={'/semester/'+(filter||1)}>Darslarga o‘tish →</Link>
      </div>
    </div>
    <div className={panel}>
      <div className="flex flex-wrap gap-3 items-center justify-between"><h2 className="text-lg font-bold">Testlar tarixi</h2>
        <input type="search" aria-label="Test nomi" placeholder="Test nomini qidiring" value={query} onChange={e=>{setQuery(e.target.value);setLimit(10)}} className="rounded-xl px-4 py-2 border max-w-full"/>
      </div>
      {!visible.length && <p className="py-5 text-slate-500">Bu tanlov bo‘yicha natija yo‘q.</p>}
      {visible.slice(0,limit).map((r,i)=><div className="flex items-center gap-3 py-4 border-b" key={r.id || i}>
        <div className="flex-1 min-w-0"><p className="text-xs text-slate-500">{date(r.date)} · {r.semester ? r.semester+'-semestr' : 'Namuna'}</p>
          <Link className="font-semibold hover:underline break-words" to={r.mode==='case'?'/cases?case='+encodeURIComponent(r.topicId):r.mode==='midterm'||r.mode==='sample'?'/midterm':'/quiz/'+encodeURIComponent(r.topicId)}>{r.topicNameUz}</Link></div>
        <div className="text-right"><b>{Math.round(100*r.score/r.total)}%</b><p className="text-sm text-slate-600">{r.score}/{r.total}</p></div>
      </div>)}
      {visible.length>limit && <button className="mt-4 font-bold text-teal-800" onClick={()=>setLimit(limit+10)}>Yana ko‘rsatish</button>}
    </div>
    <p className="text-xs text-slate-500">Faol vaqt dars va mashq oynasi ochiq bo‘lganda hisoblanadi. Bir daqiqa harakatsiz qolsangiz, hisoblash to‘xtaydi.</p>
  </section>;
}
