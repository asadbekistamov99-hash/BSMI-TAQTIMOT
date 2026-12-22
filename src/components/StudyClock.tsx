import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {studyStore} from '../lib/study';

export default function StudyClock({uid}:{uid?:string}) {
  const {pathname}=useLocation();
  useEffect(()=>{
    if (!/^\/(topic|quiz|cases|midterm|models|latin-glossary|skelet-mashq|presentation)(\/|$)/.test(pathname)) return;
    const key='bsmi_study_ms_'+(uid || 'guest');
    let start=performance.now(), lastInput=start;
    let active=document.hasFocus() && !document.hidden;
    function tick(){
      const now=performance.now();
      const elapsed=Math.min(now,lastInput+60000)-start;
      if (active && elapsed>0) {
        try {
          const store=studyStore(uid);
          store.setItem(key,String((Number(store.getItem(key))||0)+Math.round(elapsed)));
        } catch { /* Storage may be disabled. Keep the lesson usable. */ }
      }
      start=now;
    }
    function resume(){
      tick();
      active=document.hasFocus() && !document.hidden;
      lastInput=start;
    }
    function pause(){ tick(); active=false; }
    function visibility(){ if(document.hidden) pause(); else resume(); }
    const events=['keydown','pointerdown','scroll','focus','pageshow'];
    const input=()=>{ if(!active || performance.now()-lastInput>=60000) resume(); else lastInput=performance.now(); };
    events.forEach(e=>window.addEventListener(e,input));
    window.addEventListener('blur',pause);
    window.addEventListener('pagehide',pause);
    document.addEventListener('visibilitychange',visibility);
    const timer=window.setInterval(tick,10000);
    return ()=>{
      tick();
      clearInterval(timer);
      events.forEach(e=>window.removeEventListener(e,input));
      window.removeEventListener('blur',pause);
      window.removeEventListener('pagehide',pause);
      document.removeEventListener('visibilitychange',visibility);
    };
  },[uid,pathname]);
  return null;
}
