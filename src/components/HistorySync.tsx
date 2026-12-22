import {useEffect,useState} from 'react';
import {collection,doc,onSnapshot,setDoc} from 'firebase/firestore';
import {auth,db} from '../lib/firebase';
import {cleanAttempt,combineAttempts} from '../lib/attemptSync';
import {history,type Attempt} from '../lib/study';

export default function HistorySync({uid}:{uid:string}){
  const [status,report]=useState('Natijalar tekshirilmoqda…');
  const [retry,refresh]=useState(0);
  useEffect(()=>{
    let live=true;
    const current=()=>live && auth.currentUser?.uid===uid && !auth.currentUser.isAnonymous;
    if(!current()) return;
    const attempts=collection(db,'users',uid,'study_attempts');
    const key='anatomy_quiz_history_'+uid;
    const fail=()=>{if(current()) report('Hisob bilan sinxronlash tugamadi. Mahalliy tarixni tekshiring.')};
    const attempted=new Set<string>();
    const timer=setTimeout(fail,15000);
    report('Natijalar tekshirilmoqda…');
    const stop=onSnapshot(attempts,{includeMetadataChanges:true},snap=>{
      if(!current()) return;
      if(snap.metadata.fromCache || snap.metadata.hasPendingWrites){
        report('Server tasdig‘i kutilmoqda…');
        return;
      }
      clearTimeout(timer);
      try{
        const rows=JSON.parse(localStorage.getItem(key)||'[]');
        if(!Array.isArray(rows)) throw new Error();
        const remote=snap.docs.map(d=>({...d.data(),id:d.id}));
        const merged=combineAttempts(rows,remote);
        if(merged.length!==rows.length){
          localStorage.setItem(key,JSON.stringify(merged));
          window.dispatchEvent(new Event('bsmi-history'));
        }
        const seen=new Set(snap.docs.map(d=>d.id));
        const pending=history(uid).map(cleanAttempt).filter((a):a is Attempt=>!!a&&!seen.has(a.id!));
        if(!pending.length){
          report('Hisobda saqlangan natijalar · '+remote.length);
          return;
        }
        report('Natijalar saqlanmoqda…');
        for(const item of pending) {
          if(!current()) return;
          if(attempted.has(item.id!)) continue;
          attempted.add(item.id!);
          void setDoc(doc(attempts,item.id!),item).catch(fail);
        }
      }catch {fail()}
    },fail);
    return ()=>{live=false;clearTimeout(timer);stop()};
  },[uid,retry]);
  return <div className="flex flex-wrap gap-3 items-center justify-between bg-brand-card border border-brand-border rounded-2xl px-4 py-3">
    <span role="status">{status}</span>
    <button className="font-bold text-brand-accent p-2" onClick={()=>refresh(n=>n+1)}>Qayta tekshirish</button>
  </div>
}

export function uploadAttempt(uid:string,row:Attempt){
  const item=cleanAttempt(row);
  if(!item || auth.currentUser?.uid!==uid || auth.currentUser.isAnonymous) return;
  void setDoc(doc(db,'users',uid,'study_attempts',item.id!),item)
    .catch(()=>console.warn('Natija kabinetga kirganda qayta sinxronlanadi.'));
}
