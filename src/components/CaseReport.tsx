import {summarize} from '../lib/teacher';
import type {readResult} from '../lib/caseResults';

export function CaseReport({rows,signedIn,error}:{
  rows?: NonNullable<ReturnType<typeof readResult>>[]; signedIn:boolean; error:boolean
}){
  const summary=summarize(rows||[]);
  return <section className="p-6 bg-white rounded-3xl space-y-4">
    <h2 className="font-black text-xl">Klinik mashqlar natijalari</h2>
    <p>Talabalar ulashgan oxirgi 100 yozuv. Ball javob kaliti bo‘yicha qayta hisoblanadi. Bu mashqlar rasmiy imtihon hisoblanmaydi.</p>
    {signedIn && !error && !!rows?.length && <div className="p-4 bg-teal-50 text-teal-950 rounded-xl">
      <b>{summary.students} talaba · {rows.length} urinish</b>
      {summary.topics.map(t=><p key={t.title}>{t.title} · {t.count} urinish · o‘rtacha {t.mean}%</p>)}
    </div>}
    {!signedIn ? <p>Natijalar uchun Firebase admin hisobi bilan kiring.</p> :
      error ? <p role="alert">Natijalarni o‘qib bo‘lmadi. Firebase huquqlarini tekshiring.</p> :
      !rows ? <p>Yuklanmoqda…</p> : !rows.length ? <p>Hozircha natija yo‘q.</p> :
      rows.map((r,i)=><div className="border-t py-3" key={i}>
        <b>{r.title} · {r.score}%</b>
        <p className="text-sm break-all">{r.date?.toLocaleString('uz-UZ')} · {r.mode==='text'?'Yozma':r.mode==='mixed'?'Aralash':'Variantli'} · UID {r.uid}</p>
      </div>)}
  </section>;
}
