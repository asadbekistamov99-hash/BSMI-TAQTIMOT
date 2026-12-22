import {studyCard,studyTitle,studyAction} from './StudyHeader';
import {useState} from 'react';
import {createUserWithEmailAndPassword,signInWithEmailAndPassword,sendPasswordResetEmail} from 'firebase/auth';
import {auth} from '../lib/firebase';

export default function StudentLogin(){
  const [mode,change]=useState<'login'|'signup'|'reset'>('login');
  const [busy,wait]=useState(false);
  const [message,report]=useState('');
  return <section className={studyCard}>
    <h2 className={studyTitle}>Shaxsiy hisob</h2>
    <div className="flex flex-wrap gap-1 my-4">
      {(['login','signup','reset'] as const).map((m,i)=><button key={m} disabled={busy}
        className="rounded-xl px-3 py-2.5 text-sm font-bold hover:bg-brand-bg aria-pressed:bg-brand-accent/5 aria-pressed:text-brand-accent"
        aria-pressed={mode===m} onClick={()=>{change(m);report('')}}>
        {['Kirish','Ro‘yxatdan o‘tish','Parolni tiklash'][i]}</button>)}
    </div>
    <form key={mode} className="flex flex-wrap gap-3 items-end" onSubmit={async e=>{
      e.preventDefault();
      if(busy) return;
      const fields=new FormData(e.currentTarget);
      const email=String(fields.get('email')).trim();
      const password=String(fields.get('password')||'');
      if(mode==='signup' && password!==fields.get('repeat')) return report('Parollar mos kelmadi.');
      if(!navigator.onLine) return report('Internetga ulanib, qayta urinib ko‘ring.');
      wait(true);report('');
      try{
        if(mode==='reset'){
          await sendPasswordResetEmail(auth,email);
          report('Hisob mavjud bo‘lsa, tiklash havolasi emailingizga yuboriladi.');
        }else if(mode==='signup') await createUserWithEmailAndPassword(auth,email,password);
        else await signInWithEmailAndPassword(auth,email,password);
      }catch(error){
        const code=(error as {code?:string}).code;
        report(code==='auth/operation-not-allowed'?'Email orqali kirish yoqilmagan. Google orqali kiring.':
          code==='auth/network-request-failed'?'Server bilan aloqa yo‘q. Qayta urinib ko‘ring.':
          code==='auth/too-many-requests'?'Urinishlar ko‘p. Keyinroq qayta urinib ko‘ring.':
          'Amal bajarilmadi. Email va parolni tekshiring.');
      }finally{wait(false)}
    }}>
      <label className="min-w-0 flex-1 basis-48 text-sm font-semibold">Email<input className="block border border-brand-border bg-brand-bg/40 mt-2 rounded-xl w-full p-3 text-base font-normal focus:outline-brand-accent" required type="email" name="email" autoComplete="email"/></label>
      {mode!=='reset' && <label className="min-w-0 flex-1 basis-48 text-sm font-semibold">Parol<input className="block border border-brand-border bg-brand-bg/40 mt-2 rounded-xl w-full p-3 text-base font-normal focus:outline-brand-accent" type="password" name="password" required minLength={mode==='signup'?8:1} autoComplete={mode==='signup'?'new-password':'current-password'}/></label>}
      {mode==='signup' && <label className="min-w-0 flex-1 basis-48 text-sm font-semibold">Parolni takrorlang<input className="block border border-brand-border bg-brand-bg/40 mt-2 rounded-xl w-full p-3 text-base font-normal focus:outline-brand-accent" type="password" name="repeat" required minLength={8} autoComplete="new-password"/></label>}
      <button disabled={busy} className={studyAction+" min-h-12"}>{busy?'Kutilmoqda…':mode==='signup'?'Hisob yaratish':mode==='reset'?'Havola olish':'Email orqali kirish'}</button>
    </form>
    {message && <p className="mt-3" role="status">{message}</p>}
  </section>
}
