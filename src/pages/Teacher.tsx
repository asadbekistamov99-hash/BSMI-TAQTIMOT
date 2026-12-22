import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {doc,onSnapshot} from 'firebase/firestore';
import {auth,db} from '../lib/firebase';
import CaseResults from '../components/CaseResults';
import {validTeacherCode} from '../lib/teacher';

export default function Teacher({uid}:{uid?:string}){
  const [status,setStatus]=useState('loading');
  useEffect(()=>{
    if(!validTeacherCode(uid) || auth.currentUser?.uid!==uid || auth.currentUser.isAnonymous) return;
    return onSnapshot(doc(db,'teachers',uid),{includeMetadataChanges:true},snap=>{
      setStatus(snap.metadata.fromCache?'loading':snap.data()?.enabled===true?'active':'denied');
    },()=>setStatus('error'));
  },[uid]);
  return <main className="max-w-4xl mx-auto p-4 space-y-5 text-slate-900">
    <header className="rounded-3xl p-6 bg-slate-900 text-white">
      <Link to="/student" className="text-teal-300">← Talaba kabineti</Link>
      <h1 className="mt-3 text-2xl font-bold">O‘qituvchi kabineti</h1>
      <p className="mt-2">Faqat sizga ulashilgan klinik mashqlar ko‘rinadi.</p>
    </header>
    {!uid ? <p className="bg-white rounded-xl p-5">O‘qituvchi hisobi bilan tizimga kiring.</p> :
      <section className="bg-white p-5 rounded-xl break-all">
        <p>Hisob kodi · <code>{uid}</code></p>
        {status==='active'? 'Ushbu kodni guruhingizga bering.' :
         status==='loading'?'Huquqlar tekshirilmoqda…':
         status==='denied'?'O‘qituvchi huquqini administrator belgilaydi. Ariza talab qilinmaydi.':
         'Hisobni tekshirib bo‘lmadi. Ulanishni tekshiring.'}
      </section>}
    {uid && status==='active' && <CaseResults signedIn teacherId={uid}/>}
  </main>;
}
