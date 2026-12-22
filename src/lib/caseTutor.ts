import type { Step } from '../data/clinicalCases';

const terms:Record<string,string[]> = {
  'Nervus ophthalmicus':['V1','ko‘z nervi','ophthalmic nerve'],
  'Nervus maxillaris':['V2','yuqori jag‘ nervi','maxillary nerve','V2 nervus maxillaris'],
  'Nervus mandibularis':['V3','pastki jag‘ nervi','mandibular nerve'],
  'Foramen rotundum':['yumaloq teshik','dumaloq teshik'],
  'Foramen ovale':['oval teshik'],
  'Fissura orbitalis superior':['yuqori ko‘z kosasi yorig‘i','superior orbital fissure'],
  'Nervus medianus':['o‘rta nerv','o‘rta nervi','median nerve','срединный нерв'],
  'Nervus radialis':['bilak nervi','radial nerv','nursimon nerv','radial nerve','лучевой нерв'],
  'Nervus ulnaris':['tirsak nervi','ulnar nerv','ulnar nerve','локтевой нерв'],
  'Nervus thoracicus longus':['uzun ko‘krak nervi','ko‘krakning uzun nervi','long thoracic nerve','Bell nervi'],
  'Nervus axillaris':['qo‘ltiq nervi','axillary nerve','подмышечный нерв'],
  'Arteria profunda brachii':['yelkaning chuqur arteriyasi','chuqur yelka arteriyasi','deep brachial artery'],
  'Arteria radialis':['bilak arteriyasi','radial artery'],
  'Arteria ulnaris':['tirsak arteriyasi','ulnar artery'],
  'Canalis carpi':['karpal kanal','karpal tunnel','carpal tunnel','bilak kanali'],
  'Guyon kanali':['Guyon kanali','canalis ulnaris','Guyon canal'],
  'Canalis humeromuscularis':['yelka-mushak kanali','spiral kanal'],
  'Musculus deltoideus':['deltasimon mushak','delta mushagi','deltoid'],
  'Musculus serratus anterior':['oldingi tishsimon mushak','oldingi tishli mushak','serratus anterior'],
  'Musculus teres minor':['kichik yumaloq mushak','teres minor'],
  'Musculus adductor pollicis':['bosh barmoqni yaqinlashtiruvchi mushak','adductor pollicis'],
  'Musculus opponens pollicis':['bosh barmoqni qarama-qarshi qo‘yuvchi mushak','opponens pollicis'],
  'Musculus flexor pollicis longus':['bosh barmoqning uzun bukuvchisi','flexor pollicis longus']
};

function normalize(text:string){
  return text.normalize('NFKC').toLowerCase().replace(/[‘’ʻʼ`']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function grams(text:string){
  const padded=' '+text+' ';
  return new Set(Array.from({length:text.length},(_,i)=>padded.slice(i,i+3)));
}
function similarity(a:Set<string>,b:Set<string>){
  let overlap=0;
  for(const token of a) if (b.has(token)) overlap++;
  return 2*overlap/(a.size+b.size);
}

export type Match = {kind:'exact'|'confirm'; index:number} | {kind:'clarify'};
// Nearest-neighbour classifier over character trigrams. It never sees the answer key.
// Approximate and sentence-level matches require explicit confirmation before grading.
export function recognize(choices:Step['choices'],text:string):Match {
  const raw=normalize(text);
  const unclear={kind:'clarify'} as const;
  if (!raw || text.length>320 || /[?\/]/.test(text) ||
      /(?:^| )(?:emas\w*|yoki|balki|yoq|bilmayman|not|no|or|не|или|нет)(?: |$)/u.test(raw)) return unclear;
  const term=raw.replace(/^(?:menimcha|mening javobim|javobim|javob|bu) /,'')
    .replace(/ (?:deb oylayman|zararlangan|shikastlangan|siqilgan|boladi)$/,'');
  const input=grams(term);
  const ranked=choices.map((label,index)=>{
    const short=label.replace(/^Nervus /,'N. ').replace(/^Musculus /,'M. ').replace(/^Arteria /,'A. ');
    const examples=[label,short,...(terms[label]??[])].map(normalize);
    const exact=examples.includes(term);
    const embedded=examples.some(x=>(' '+term+' ').includes(' '+x+' '));
    const score=Math.max(...examples.map(x=>similarity(input,grams(x))));
    return {index,score,exact,embedded};
  }).sort((a,b)=>b.score-a.score);
  const named=ranked.filter(r=>r.embedded);
  if(named.length>1 || !ranked.length) return unclear;
  if(named.length===1) return {kind:named[0].exact?'exact':'confirm',index:named[0].index};
  if(ranked[0].score<0.7 || ranked[0].score-(ranked[1]?.score??0)<0.15) return unclear;
  return {kind:'confirm',index:ranked[0].index};
}

// Vocabulary feedback only. Presence of a clue is not evidence of correct reasoning.
const evidence:Record<string, [string,RegExp][]> = {
  'Nervus radialis':[
    ['Panjani yoza olmaslik yoki osilib qolish',/panja.*(?:yoz|osil)|wrist drop/],
    ['Yelka suyagi tanasidagi shikast',/yelka suyag|humerus|diafiz/]
  ],
  'Nervus medianus':[
    ['Kaft tomonidagi dastlabki uch barmoq',/uch barmoq|bosh.*korsatkich|korsatkich.*orta barmoq/],
    ['Bosh barmoq oppozitsiyasi',/oppo[zn]|qarama qarshi/]
  ],
  'Nervus ulnaris':[
    ['Jimjiloq tomonidagi sezgi',/jimjiloq|beshinchi barmoq/],
    ['Froment belgisi',/froment|qogoz|distal falanga/]
  ],
  'Nervus thoracicus longus':[
    ['Kurak ichki chetining bo‘rtishi',/qanotsimon|kurak.*(?:bort|ichki|medial)/],
    ['Oldinga surish yoki devorga tiralish',/oldinga sur|devor/]
  ],
  'Nervus axillaris':[
    ['Jarrohlik bo‘yni yaqinidagi shikast',/jarrohlik boy|chirurgic/],
    ['Yelka abduksiyasining kuchsizligi',/abduksiya|yon.*kotar|uzoqlashtir/]
  ],
  'Nervus maxillaris':[
    ['Yuqori lab yoki yonoq sezgisi',/yuqori lab|yonoq/],
    ['Yuqori tishlardan keladigan sezgi',/yuqori tish/]
  ]
};
export function reviewClues(term:string, reason:string) {
  const text=normalize(reason);
  return (evidence[term]??[]).map(([label,pattern])=>({label,mentioned:pattern.test(text)}));
}
