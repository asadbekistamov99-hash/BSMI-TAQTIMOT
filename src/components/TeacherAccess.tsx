import {useState} from 'react';
import {doc,setDoc,serverTimestamp} from 'firebase/firestore';
import {db} from '../lib/firebase';
import {validTeacherCode} from '../lib/teacher';

export default function TeacherAccess(){
  const [code,setCode]=useState('');
  const [message,report]=useState('');
  const [busy,setBusy]=useState(false);
  async function change(enabled:boolean){
    const uid=code.trim();
    if(!validTeacherCode(uid)||busy) return;
    if(!window.confirm(uid+' · '+(enabled?'O‘qituvchi huquqi berilsinmi?':'Ruxsat bekor qilinsinmi?'))) return;
    setBusy(true);
    try {
      await setDoc(doc(db,'teachers',uid),{enabled,updatedAt:serverTimestamp()});
      report(enabled?'Ruxsat berildi.':'Ruxsat bekor qilindi.');
    } catch {report('Saqlanmadi. Firebase admin huquqlari va ulanishni tekshiring.')}
    finally {setBusy(false)}
  }
  return <section className="p-5 bg-white rounded-2xl mb-4 space-y-3">
    <h2 className="font-bold">O‘qituvchi huquqlari</h2>
    <label>O‘qituvchining /teacher sahifasidagi hisob kodi
      <input className="block w-full p-3 rounded-xl border" disabled={busy} value={code} onChange={e=>{setCode(e.target.value);report('')}}/>
    </label>
    <fieldset disabled={busy||!validTeacherCode(code.trim())} className="flex flex-wrap gap-3 disabled:opacity-50">
      <button className="bg-teal-700 text-white p-3 rounded-xl" onClick={()=>change(true)}>Ruxsat berish</button>
      <button className="text-red-700 border rounded-xl p-3" onClick={()=>change(false)}>Ruxsatni bekor qilish</button>
    </fieldset>
    <p role="status">{busy?'Saqlanmoqda…':message}</p>
  </section>;
}
