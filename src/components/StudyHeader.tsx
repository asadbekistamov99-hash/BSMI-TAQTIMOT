import type {ReactNode} from 'react';
import type {LucideIcon} from 'lucide-react';

export const studyLayout='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6 text-brand-primary';
export const studyCard='min-w-0 rounded-3xl border border-brand-border bg-brand-card p-5 sm:p-7 shadow-sm';
export const studyTitle='text-lg font-extrabold tracking-tight uppercase text-brand-primary';
export const studyAction='inline-flex items-center justify-center gap-2 rounded-xl bg-brand-accent text-white px-5 py-3 font-bold text-sm transition hover:brightness-90 disabled:opacity-50';

export function StudyHeader({icon:Icon,eyebrow,title,children,actions}:{
  icon:LucideIcon;eyebrow:string;title:string;children:ReactNode;actions:ReactNode;
}){
  return <header className="relative isolate overflow-hidden rounded-3xl bg-brand-primary px-5 py-6 sm:p-9 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-5">
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,var(--brand-accent),transparent_65%)] opacity-25"/>
    <svg aria-hidden="true" viewBox="0 0 480 160" className="absolute -z-10 h-full right-0 top-0 text-white opacity-[.075]" fill="none" stroke="currentColor" strokeWidth="2">
      {Array.from({length:10},(_,i)=><path key={i} transform={'translate(0 '+(i*8-36)+')'} d="M0 82 H90 Q102 54 115 82 H151 L164 101 184 12 205 139 222 72 235 82 H280 Q300 33 325 82 H480"/>)}
    </svg>
    <div className="min-w-0 max-w-2xl">
      <div className="flex items-center gap-2.5 text-xs uppercase font-bold tracking-widest text-white/90">
        <Icon aria-hidden size={18}/>{eyebrow}
      </div>
      <h1 className="font-extrabold text-3xl sm:text-4xl tracking-tight break-words mt-3">{title}</h1>
      <div className="mt-2 text-sm leading-relaxed text-slate-200">{children}</div>
    </div>
    <div className="flex flex-wrap items-center gap-3 lg:justify-end">{actions}</div>
  </header>;
}
