import {googleSessionUid} from '../lib/googleSession';
import {GraduationCap,ChartColumn,BookMarked,History} from 'lucide-react';
import {StudyHeader,studyLayout,studyCard as panel,studyTitle,studyAction} from '../components/StudyHeader';
import {auth,googleProvider} from '../lib/firebase';
import {onIdTokenChanged,signInWithPopup,signInWithRedirect} from 'firebase/auth';
import HistorySync from '../components/HistorySync';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,BookOpen,Clock,Target,ClipboardCheck} from 'lucide-react';
import {history,stats,studentId,studyStore,type Attempt} from '../lib/study';
import {semesters} from '../lib/entitlements';
import {ALL_39_TOPICS} from '../data/allSemesterTopics';

type Completion={topicId:string;titleUz:string;semester:number};
const date=(iso:string)=>new Date(iso).toLocaleString('uz-UZ',{dateStyle:'short',timeStyle:'short'});

export default function Student({user}:{user:any}) {
  const uid=studentId(user);
  const [verified,setVerified]=useState<string>();
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    let generation=0;
    const unsubscribe=onIdTokenChanged(auth,async current=>{
      const n=++generation;
      try {
        const id=await googleSessionUid(uid,current);
        if(n===generation) setVerified(id);
      } catch {
        if(n===generation) {
          setVerified(undefined);
          setError('Kirishni tekshirib bo‘lmadi. Internet aloqasini tekshiring.');
        }
      }
    });
    return ()=>{generation++;unsubscribe()};
  },[uid]);
  async function login(){
    setPending(true);
    setError('');
    try {
      await signInWithPopup(auth,googleProvider);
    } catch(e:any) {
      if(e.code==='auth/popup-blocked'){
        try { await signInWithRedirect(auth,googleProvider); return; } catch {}
      }
      setError('Google orqali kirish yakunlanmadi. Qayta urinib ko‘ring.');
    } finally {setPending(false)}
  }
  if(uid && verified===uid && auth.currentUser?.uid===uid) return <Dashboard user={user} uid={uid}/>;
  return <section className={studyLayout}>
    <StudyHeader icon={GraduationCap} eyebrow="BSMI Anatomy" title="Talaba kabineti"
      actions={<button className={studyAction} disabled={pending} onClick={login}>{pending?'Kirilmoqda…':'Google orqali kirish'}</button>}>
      <p>Shaxsiy natijalar va o‘qish tarixini ko‘rish uchun Google hisobingiz bilan kiring.</p>
      {error && <p role="alert">{error}</p>}
    </StudyHeader>
    <Link to="/cases" className="font-bold text-brand-accent">Klinik mashqlarga o‘tish →</Link>
  </section>;
}

function Dashboard({user,uid}:{user:any;uid:string}) {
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
  return <section lang="uz" className={studyLayout}>
    <StudyHeader icon={GraduationCap} eyebrow="Talaba kabineti" title={user?.displayName || 'Talaba'} actions={<>
      <Link to="/teacher" className="text-sm font-bold px-4 py-3 rounded-xl border border-white/25 hover:bg-white/10">O‘qituvchi kabineti</Link>
      <Link to="/midterm" className={studyAction}>Oraliq nazorat mashqi <ArrowRight size={17}/></Link>
    </>}>
      <p>Test natijalari hisob bilan sinxronlanadi. Faol vaqt shu qurilmada hisoblanadi.</p>
      {uid && <p className="mt-1 font-bold">{active.length?'Ochiq semestrlar · '+active.join(', '):'Faol semestr obunasi yo‘q'}</p>}
    </StudyHeader>
    <button className="font-bold text-brand-accent" onClick={()=>window.dispatchEvent(new Event('bsmi-open-profile'))}>Profil va statistika (PDF)</button>
    <HistorySync uid={uid}/>
    {error && <p role="alert" className="p-4 bg-amber-50">Saqlangan ma’lumotlarni to‘liq o‘qib bo‘lmadi. Brauzer xotirasini tekshiring.</p>}
    <div className="grid grid-cols-2 sm:inline-flex gap-1 rounded-2xl border border-brand-border bg-brand-card p-1">{[0,1,2,3].map(n=><button key={n} aria-pressed={filter===n} onClick={()=>{setFilter(n);setLimit(10)}}
      className="rounded-xl px-4 py-2.5 text-sm hover:bg-brand-bg font-bold aria-pressed:bg-brand-primary aria-pressed:text-white">{n?n+'-semestr':'Barchasi'}</button>)}</div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{metrics.map(([Icon,label,value])=><div key={label} className="min-w-0 bg-brand-card rounded-3xl border border-brand-border shadow-sm p-4 sm:p-6">
      <div className="flex justify-between gap-1 items-center"><Icon className="bg-brand-accent/5 text-brand-accent rounded-xl p-2.5" size={42}/></div>
      <p className="font-extrabold tracking-tight text-2xl sm:text-3xl mt-3">{value}</p><p className="text-sm text-slate-600">{label}</p>
    </div>)}</div>
    <div className="grid gap-5 md:grid-cols-2">
      <div className={panel}>
        <h2 className={studyTitle+" flex items-center gap-2"}><ChartColumn size={20} className="text-brand-accent"/>Oxirgi 7 urinish</h2>
        {recent.length ? <>
          <div className="mt-5 h-36 flex gap-2 items-end">{recent.map((r,i)=>{
            const pct=Math.round(100*r.score/r.total);
            return <div key={i} title={r.topicNameUz+' · '+date(r.date)} className="flex-1 h-full flex flex-col justify-end items-center gap-1 text-xs font-bold">
              {pct}%<div className="w-full max-w-12 bg-brand-accent rounded-t-md" style={{height:Math.max(2,pct)+'px'}}/>
            </div>
          })}</div>
          <p className="text-sm mt-3 text-slate-600">Tanlangan testlarda {summary.total} javobdan {summary.score} tasi to‘g‘ri. Eng yangi natija o‘ngda.</p>
        </>:<p className="mt-4 text-slate-500">Birinchi mashqdan so‘ng natijangiz shu yerda ko‘rinadi.</p>}
      </div>
      <div className={panel}>
        <h2 className={studyTitle+" flex items-center gap-2"}><BookMarked size={20} className="text-brand-accent"/>O‘rganilgan mavzular</h2>
        <div className="max-h-52 overflow-auto mt-3">{done.map(t=><Link key={t.topicId} className="block py-2 text-brand-accent border-b hover:underline" to={'/topic/'+encodeURIComponent(t.topicId)}>
          {typeof t.titleUz==='string' && t.titleUz || ALL_39_TOPICS.find(c=>c.id===t.topicId)?.title.uz || 'Mavzuni ochish'}</Link>)}
          {!done.length && <p className="text-slate-500 mb-4">Darsni tugatgach, uni mavzu sahifasida o‘rganilgan deb belgilang.</p>}
        </div>
        <Link className="inline-block mt-3 text-brand-accent font-bold" to={'/semester/'+(filter||1)}>Darslarga o‘tish →</Link>
      </div>
    </div>
    <div className={panel}>
      <div className="flex flex-wrap gap-3 items-center justify-between"><h2 className={studyTitle+" flex items-center gap-2"}><History size={20} className="text-brand-accent"/>Testlar tarixi</h2>
        <input type="search" aria-label="Test nomi" placeholder="Test nomini qidiring" value={query} onChange={e=>{setQuery(e.target.value);setLimit(10)}} className="rounded-xl px-4 py-2 border border-brand-border bg-brand-bg/50 focus:outline-brand-accent max-w-full"/>
      </div>
      {!visible.length && <p className="py-5 text-slate-500">Bu tanlov bo‘yicha natija yo‘q.</p>}
      {visible.slice(0,limit).map((r,i)=><div className="flex items-center gap-3 py-4 border-b border-brand-border" key={r.id || i}>
        <div className="flex-1 min-w-0"><p className="text-xs text-slate-500">{date(r.date)} · {r.semester ? r.semester+'-semestr' : 'Namuna'}</p>
          <Link className="font-semibold hover:underline break-words" to={r.mode==='case'?'/cases?case='+encodeURIComponent(r.topicId):r.mode==='midterm'||r.mode==='sample'?'/midterm':'/quiz/'+encodeURIComponent(r.topicId)}>{r.topicNameUz}</Link></div>
        <div className="text-right"><b>{Math.round(100*r.score/r.total)}%</b><p className="text-sm text-slate-600">{r.score}/{r.total}</p></div>
      </div>)}
      {visible.length>limit && <button className="mt-4 font-bold text-brand-accent" onClick={()=>setLimit(limit+10)}>Yana ko‘rsatish</button>}
    </div>
    <p className="text-xs text-slate-500">Faol vaqt dars va mashq oynasi ochiq bo‘lganda hisoblanadi. Bir daqiqa harakatsiz qolsangiz, hisoblash to‘xtaydi.</p>
  </section>;
}
