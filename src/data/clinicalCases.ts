// Drafts based on semester3TopicsData, lesson 6, sections 2 and 3 (B–D).
// Keep answer keys separate from any language model output.
const nerves = ['Nervus medianus', 'Nervus radialis', 'Nervus ulnaris'];
export type Step = { prompt: string; choices: string[]; correct: number; why: string };
export type Lesson = { topic: 6 | 10; title: string; history: string; section: string; steps: Step[] };
export const cases: Lesson[] = [
  {
    topic: 6, title: 'Panjani yozish qiyinlashdi', section: '3.D',
    history: 'Yelka suyagi tanasining o‘rta qismi singan. Bemor panjasini bilak bo‘g‘imida faol yoza olmaydi. Panja pastga osilib turibdi.',
    steps: [
      { prompt: 'Qaysi nervning shikastlanishi bu belgiga eng mos keladi?', choices: nerves, correct: 1,
        why: 'Bilak nervi panjani yozuvchi mushaklarni innervatsiya qiladi. U yelka suyagining orqa yuzasiga yaqin o‘tadi.' },
      { prompt: 'Yelkaning shu qismida nerv bilan birga qaysi arteriya o‘tadi?', choices: ['Arteria profunda brachii','Arteria radialis','Arteria ulnaris'], correct: 0,
        why: 'Yelkaning chuqur arteriyasi va bilak nervi yelka suyagining spiral egati bo‘ylab birga o‘tadi.' }
    ]
  },
  {
    topic: 6, title: 'Tunda barmoqlar uvishishi', section: '3.B',
    history: 'Bemor kechasi bosh, ko‘rsatkich va o‘rta barmoqlarining kaft tomonida uvishish sezadi. Bosh barmoqni jimjiloqqa qarama-qarshi qo‘yish qiyinlashgan.',
    steps: [
      { prompt: 'Qaysi nervning siqilishi ushbu belgilarni tushuntiradi?', choices: nerves, correct: 0,
        why: 'O‘rta nerv bu barmoqlarning kaft yuzasidan sezgi olib boradi va m. opponens pollicis mushagini innervatsiya qiladi.' },
      { prompt: 'Nerv bilakdan kaftga qaysi kanal orqali o‘tadi?', choices: ['Guyon kanali','Canalis carpi','Canalis humeromuscularis'], correct: 1,
        why: 'O‘rta nerv karpal kanalda bukuvchi mushaklarning paylari bilan birga o‘tadi. Guyon kanalidan tirsak nervi o‘tadi.' }
    ]
  },
  {
    topic: 6, title: 'Qog‘ozni ushlab turish qiyin', section: '3.C',
    history: 'Bemorning jimjilog‘i va nomsiz barmog‘ining jimjiloqqa yaqin yarmi uvishadi. Qog‘ozni bosh va ko‘rsatkich barmoq orasida tutganda bosh barmog‘ining uchini bukib oladi.',
    steps: [
      { prompt: 'Sezgi o‘zgarishi va Froment belgisi qaysi nervga mos?', choices: nerves, correct: 2,
        why: 'Tirsak nervi jimjiloq hamda nomsiz barmoqning medial yarmidan sezgi olib boradi. Uning chuqur shoxi kaftdagi bir qator mushaklarni boshqaradi.' },
      { prompt: 'Bosh barmoqni kaftga yaqinlashtiruvchi qaysi mushak kuchsizlangan?',
        choices: ['Musculus opponens pollicis','Musculus adductor pollicis','Musculus flexor pollicis longus'], correct: 1,
        why: 'Bosh barmoqni yaqinlashtiruvchi mushak kuchsizlanganda bemor qog‘ozni tutish uchun bosh barmoqning uzun bukuvchisini ishga soladi. Shu sababli distal falanga bukiladi.' }
    ]
  },
  {
    topic: 6, title: 'Kurak cheti bo‘rtib chiqadi', section: '2',
    history: 'Bemor kaftlarini devorga tirab itarganda o‘ng kuragining ichki cheti orqaga bo‘rtib chiqadi. Kurakni oldinga surish kuchsizlangan.',
    steps: [
      { prompt: 'Ushbu belgilar qaysi nerv zararlanishiga eng mos?',
        choices: ['Nervus thoracicus longus','Nervus axillaris','Nervus radialis'], correct: 0,
        why: 'Uzun ko‘krak nervi kurakni ko‘krak qafasiga yaqin tutuvchi mushakni innervatsiya qiladi. Devorga tiralish uning kuchsizligini yaqqol ko‘rsatadi.' },
      { prompt: 'Qaysi mushak kurakning ichki chetini ko‘krak qafasiga yaqin tutadi?',
        choices: ['Musculus deltoideus','Musculus teres minor','Musculus serratus anterior'], correct: 2,
        why: 'Oldingi tishsimon mushak kurakni oldinga suradi va uni qovurg‘alarga yaqin ushlab turadi. Uning kuchsizligi medial qanotsimon kurakka olib kelishi mumkin.' }
    ]
  },
  {
    topic: 6, title: 'Yelkani yon tomonga ko‘tarish', section: '2',
    history: 'Yelka suyagining jarrohlik bo‘yni singanidan keyin bemor qo‘lini yon tomonga ko‘tarishda qiynaladi. Yelkaning yuqori tashqi qismida sezgi pasaygan.',
    steps: [
      { prompt: 'Suyakning bu qismiga yaqin o‘tuvchi qaysi nerv zararlangan bo‘lishi mumkin?',
        choices: ['Nervus radialis','Nervus thoracicus longus','Nervus axillaris'], correct: 2,
        why: 'Qo‘ltiq nervi yelka suyagining jarrohlik bo‘yniga yaqin o‘tadi. Uning teri shoxi yelkaning yuqori tashqi qismidan sezgi olib boradi.' },
      { prompt: 'Abduksiya boshlanganidan keyin qo‘lni gorizontal holatgacha ko‘tarishda qaysi mushak asosiy rol o‘ynaydi?',
        choices: ['Musculus deltoideus','Musculus teres minor','Musculus serratus anterior'], correct: 0,
        why: 'Deltasimon mushakning o‘rta tolalari yelkani uzoqlashtiradi. Kichik yumaloq mushak ham qo‘ltiq nervidan innervatsiya oladi, ammo asosan yelkani tashqariga buradi.' }
    ]
  },
  {
    topic: 10, title: 'Yuqori labda sezgi pasayishi', section: 'V2',
    history: 'Chap yonoq, yuqori lab va yuqori tishlarda sezgi pasaygan. Peshona va pastki lab sezgisi saqlangan. Chaynash mushaklari kuchi o‘zgarmagan.',
    steps: [
      { prompt: 'Uch shoxli nervning qaysi shoxi bu sezgi hududlariga mos?',
        choices: ['Nervus ophthalmicus','Nervus maxillaris','Nervus mandibularis'], correct: 1,
        why: 'Yuqori jag‘ nervi (V2) yuqori lab, yonoq va yuqori tishlardan sezgi olib boradi. Peshona asosan V1, pastki lab esa V3 hududidir.' },
      { prompt: 'Shu shox kalla bo‘shlig‘idan qanot-tanglay chuqurchasiga qaysi teshik orqali o‘tadi?',
        choices: ['Foramen rotundum','Foramen ovale','Fissura orbitalis superior'], correct: 0,
        why: 'V2 yumaloq teshik orqali fossa pterygopalatina ga o‘tadi. Oval teshikdan V3, yuqori ko‘z kosasi yorig‘idan V1 o‘tadi.' }
    ]
  }
];

export function percent(lesson: Lesson, answers: number[]) {
  if (answers.length !== lesson.steps.length || answers.some((a,i) =>
    !Number.isInteger(a) || !lesson.steps[i].choices[a])) throw new Error('Javoblar to‘liq emas');
  return Math.round(100 * lesson.steps.filter((q,i) => q.correct === answers[i]).length / answers.length);
}
