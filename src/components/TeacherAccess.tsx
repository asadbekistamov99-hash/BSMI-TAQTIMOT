import {useState} from 'react';
import {collection,doc,getDocFromServer,getDocsFromServer,limit,query,runTransaction,serverTimestamp,where} from 'firebase/firestore';
import {auth,db} from '../lib/firebase';
import {canUpdateTeacher,teacherLookup,validTeacherCode} from '../lib/teacher';

type Account={uid:string;email:string;name:string;blocked:boolean;enabled:boolean};

export default function TeacherAccess(){
  const [input,setInput]=useState('');
  const [account,setAccount]=useState<Account>();
  const [message,report]=useState('');
  const [busy,setBusy]=useState(false);
  const admin=auth.currentUser;
  function fail(error:unknown){
    setAccount(undefined);
    report((error as {code?:string})?.code==='permission-denied'
      ? 'Firebase ruxsat bermadi. Administrator Google hisobini va Firestore qoidalarini tekshiring.'
      : 'Hisobni tekshirib bo‘lmadi. Ulanishni tekshirib, qayta qidiring.');
  }
  async function search(){
    const lookup=teacherLookup(input);
    setAccount(undefined);
    if(!lookup){report('To‘liq email yoki UID kiriting.');return}
    setBusy(true);
    report('');
    try {
      let uid=lookup.value;
      if(lookup.kind==='email'){
        const values=Array.from(new Set([lookup.original,lookup.value]));
        const matches=await getDocsFromServer(query(collection(db,'users'),where('email','in',values),limit(2)));
        if(matches.size>1){report('Bir nechta profil topildi. Aniq UID orqali qidiring.');return}
        if(matches.empty){report('Email topilmadi. Profil emailini yoki UID ni tekshiring.');return}
        uid=matches.docs[0].id;
      }
      if(!validTeacherCode(uid)){report('Bu hisob kodi qo‘llab-quvvatlanmaydi.');return}
      const profile=await getDocFromServer(doc(db,'users',uid));
      const data=profile.data();
      if(!data || (lookup.kind==='email' && data.email?.toLowerCase()!==lookup.value)){
        report('Hisob topilmadi. Foydalanuvchi avval saytga kirgan bo‘lishi kerak.');return
      }
      const role=await getDocFromServer(doc(db,'teachers',uid));
      setAccount({uid,name:String(data.displayName||'Ism kiritilmagan'),email:String(data.email||''),
        blocked:data.isBlocked!==false,enabled:role.data()?.enabled===true});
    } catch(error){fail(error)} finally {setBusy(false)}
  }
  async function change(){
    if(!account || busy || !admin) return;
    const {uid,email,enabled}=account;
    const action=enabled?'O‘qituvchi huquqi bekor qilinsinmi?':'O‘qituvchi qilib belgilansinmi?';
    if(!window.confirm([action,email,'UID — '+uid].join('\n'))) return;
    setBusy(true);
    report('');
    try {
      const ref=doc(db,'teachers',uid);
      const saved=await runTransaction(db,async tx=>{
        const profile=await tx.get(doc(db,'users',uid));
        const current=await tx.get(ref);
        if(auth.currentUser?.uid!==admin.uid ||
          !canUpdateTeacher(account,admin.uid,profile.data(),current.data()?.enabled===true)) return false;
        tx.set(ref,{enabled:!enabled,updatedAt:serverTimestamp()});
        return true;
      });
      if(!saved){setAccount(undefined);report('Hisob yoki ruxsat o‘zgargan. Qayta qidiring.');return}
      setAccount({...account,enabled:!enabled});
      report(enabled?'O‘qituvchi huquqi bekor qilindi.':'O‘qituvchi kabineti ochildi.');
    } catch(error){fail(error)} finally {setBusy(false)}
  }
  return <section className="p-5 bg-white rounded-2xl mb-4 space-y-4 text-slate-900">
    <h2 className="font-bold text-xl">O‘qituvchi huquqlari</h2>
    {!admin || admin.isAnonymous ? <p>Administrator Google hisobini «Google bilan bog‘lash» tugmasi orqali ulang.</p> : <>
      <p className="text-sm">Ariza talab qilinmaydi. Saytga kirgan foydalanuvchini toping. O‘qituvchi faqat o‘ziga ulashilgan natijalarni ko‘radi.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();if(!busy) void search()}}>
        <label className="grow min-w-0 font-semibold">Google email yoki UID
          <input className="block w-full mt-2 p-3 rounded-xl border" disabled={busy} value={input} maxLength={254}
            autoCapitalize="none" spellCheck={false} placeholder="Email yoki hisob kodi"
            onChange={e=>{setInput(e.target.value);setAccount(undefined);report('')}}/>
        </label>
        <button disabled={busy||!input.trim()} className="bg-brand-primary text-white p-3 rounded-xl disabled:opacity-50">Hisobni topish</button>
      </form>
      {account && <div className="rounded-xl bg-slate-50 p-4 space-y-2 break-words">
        <h3 className="font-bold">{account.name}</h3>
        <p>{account.email||'Email kiritilmagan'}</p>
        <p className="break-all">UID · <code>{account.uid}</code></p>
        <p>{account.enabled?'O‘qituvchi':'O‘qituvchi huquqi berilmagan'}{account.blocked?' · Hisob faol emas':''}</p>
        {admin.uid===account.uid?<p>O‘z hisobingizni o‘zgartira olmaysiz.</p>:<>
          <p className="text-sm">Email profil ma’lumotidan olingan. Tasdiqlashdan oldin UID ni tekshiring.</p>
          <button disabled={busy||(!account.enabled&&account.blocked)} onClick={change}
            className="bg-brand-accent text-white p-3 rounded-xl font-bold disabled:opacity-50">
            {account.enabled?'O‘qituvchi huquqini bekor qilish':'O‘qituvchi qilib belgilash'}
          </button>
        </>}
      </div>}
    </>}
    <p role="status">{busy?'Kuting…':message}</p>
  </section>;
}
