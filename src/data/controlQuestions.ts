// Generic helpers only. Curated questions and answers live in server/content and must not be imported here.
export interface TheoryQuestion {
  id: string;
  topicOrder?: number;
  semester?: number;
  topicKeywords?: string[];
  question: string;
  questionRu?: string;
  questionEn?: string;
  answer: string;
  answerRu?: string;
  answerEn?: string;
  keyPoints?: string[];
  latinTerms?: string[];
  clinicalSignificance?: string;
  difficulty?: 'basic' | 'medium' | 'advanced' | 'exam';
}

/**
 * Normalizes an array of raw strings or objects into valid TheoryQuestion objects.
 */
export function normalizeRawQuestions(rawList: any[], semester = 1, order = 1, topicTitle = ''): TheoryQuestion[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item, index) => {
    if (typeof item === 'string') {
      return {
        id: `q_custom_${semester}_${order}_${index + 1}`,
        question: item.trim(),
        answer: `${topicTitle} bo'yicha ushbu nazorat savoli talabaning mustaqil o'zlashtirish darajasini aniqlashga mo'ljallangan.`,
        difficulty: index < 10 ? 'basic' : index < 20 ? 'medium' : index < 25 ? 'advanced' : 'exam',
        keyPoints: [
          "Mavzuning asosiy nazariy qoidalariga tayanish",
          "Anatomik lotincha terminlarni to'g'ri qo'llash"
        ]
      };
    }
    return {
      id: item.id || `q_custom_${semester}_${order}_${index + 1}`,
      question: item.question || item.title || `Nazorat savoli #${index + 1}`,
      questionRu: item.questionRu,
      questionEn: item.questionEn,
      answer: item.answer || `${topicTitle} bo'yicha nazorat savoli tahlili.`,
      answerRu: item.answerRu,
      answerEn: item.answerEn,
      difficulty: item.difficulty || (index % 4 === 0 ? 'exam' : index % 3 === 0 ? 'advanced' : index % 2 === 0 ? 'medium' : 'basic'),
      keyPoints: item.keyPoints || [],
      latinTerms: item.latinTerms || [],
      clinicalSignificance: item.clinicalSignificance
    };
  });
}

/**
 * Har qanday mavzu uchun kami 30 ta nazorat savolini kafolatlangan holda qaytaradi.
 * 1. Agar admin tomonidan Firestore/tizimda saqlangan 'controlQuestions' mavjud bo'lsa, ularni oladi.
 * 2. Mavjud savollar soni 30 tadan kam bo'lsa, yetishmayotgan qismini mavzuga mos savollar bilan to'ldiradi (kami 30 ta).
 * 3. Agar hech qanday oldindan tayyorlangan savol bo'lmasa, mavzuning to'liq 30+ ta nazorat savollarini generatsiya qiladi.
 */
export function getTheoryQuestionsForTopic(topic: {
  id?: string;
  order?: number;
  semester?: number;
  title?: any;
  theory?: any;
  controlQuestions?: any[];
}, curated: TheoryQuestion[] = []): TheoryQuestion[] {
  const ord = topic.order || 1;
  const sem = topic.semester || 1;
  const topicTitleStr = typeof topic.title === 'object' ? (topic.title?.uz || '') : (topic.title || '');

  // Teacher-provided PDF is authoritative for this lesson's 12 control
  // questions; do not pad it with the generic 30-question generator.
  if (sem === 3 && ord === 10 && curated.length > 0) return curated;

  let finalQuestions: TheoryQuestion[] = [];

  // 1. Check custom saved control questions (from Firestore / Admin Dashboard)
  if (Array.isArray(topic.controlQuestions) && topic.controlQuestions.length > 0) {
    finalQuestions = normalizeRawQuestions(topic.controlQuestions, sem, ord, topicTitleStr);
  }

  // 2. Otherwise use the curated questions the server returned for this lesson
  if (finalQuestions.length === 0) finalQuestions = [...curated];

  // 3. User explicitly requested: "kami 30 ta savol qoy savolni o'zi bo'lsin yetadi"
  // If we have fewer than 30 questions, dynamically generate topic-specific questions to reach at least 30!
  if (finalQuestions.length < 30) {
    const theoryUz = typeof topic.theory === 'object' ? (topic.theory?.uz || '') : (topic.theory || '');
    const needed = 30 - finalQuestions.length;
    const generated = generate30ControlQuestionsForTopic(topicTitleStr, theoryUz, sem, ord);
    
    // Append unique generated questions that don't duplicate existing ones
    const existingTexts = new Set(finalQuestions.map(q => q.question.trim().toLowerCase()));
    for (const g of generated) {
      if (!existingTexts.has(g.question.trim().toLowerCase())) {
        finalQuestions.push(g);
        existingTexts.add(g.question.trim().toLowerCase());
        if (finalQuestions.length >= 30) break;
      }
    }
  }

  return finalQuestions;
}

/**
 * 30 ta eng muhim, chuqur va aniq tibbiy-anatomik nazorat savollarini shakllantiruvchi generator.
 */
export function generate30ControlQuestionsForTopic(
  title: string,
  theory: string,
  semester: number,
  order: number
): TheoryQuestion[] {
  const cleanTitle = title.replace(/^\d+[-–]\s*mavzu\s*[:–-]\s*/i, '').trim() || `Anatomiya Mavzusi #${order}`;

  // Extraction of headings or key terms if available in theory text
  const headings = (theory.match(/^##+\s+(.+)$/gm)?.map((h) => h.replace(/^##+\s+/, '').trim()) || [])
    .filter(h => h.length > 3 && !h.includes('CreativeAnatomyDiagram'));

  const baseQuestionsList: { q: string; a: string; diff: 'basic' | 'medium' | 'advanced' | 'exam' }[] = [
    // 1-5: Ta'rif, umumiy morfologiya va lotincha nomenklatura
    {
      q: `${cleanTitle}ning umumiy anatomik ta'rifi, inson tanasidagi o'rni va asosiy fiziologik vazifalari nimalardan iborat?`,
      a: `${cleanTitle} inson tanasining tayanch, himoya yoki a'zolar tizimidagi muhim anatomik tuzilma hisoblanadi. Uning xalqaro Terminologia Anatomica bo'yicha rasmiy nomi va joylashuvi imtihonning asosiy savolidir.`,
      diff: 'basic'
    },
    {
      q: `${cleanTitle}ning xalqaro Lotin nomenklaturasi (Terminologia Anatomica) bo'yicha rasmiy nomlanishi va sinonimlari.`,
      a: `Ushbu anatomik tuzilma lotin tilida to'g'ri nomlanishi, kelishik qo'shimchalari va tegishli lotincha iboralari bilan yod olinishi lozim.`,
      diff: 'basic'
    },
    {
      q: `${cleanTitle}ning golotopiyasi (tana sohalariga nisbatan joylashuvi) va skeletotopiyasi (umurtqa yoki suyaklarga nisbatan balandligi).`,
      a: `Golotopik jihatdan tegishli tana bo'shlig'i yoki sohasida lokalizatsiyalangan. Skeletotopiyasi aniq umurtqa pog'onasi yoki suyak orientirlari bo'yicha belgilanadi.`,
      diff: 'exam'
    },
    {
      q: `${cleanTitle}ning sintopiyasi: uning oldingi, orqa, yuqori, pastki va yon tomonlarida joylashgan qo'shni a'zolar.`,
      a: `Sintopiya jarrohlikda eng muhim ko'rsatkich hisoblanadi: atrofdagi yirik tomirlar, nervlar va qo'shni a'zolar bilan tutashuv chegaralari ko'rsatiladi.`,
      diff: 'exam'
    },
    {
      q: `${cleanTitle}ning embrional rivojlanishi (embriogenezi) qaysi murtak varaqasidan boshlanadi va ontogenez bosqichlari qanday?`,
      a: `Embrional davrda tegishli mezoderma, endoderma yoki ektoderma qatlamidan rivojlanib, shakllanish davrida murakkab burilish va o'sish fazalarini o'taydi.`,
      diff: 'advanced'
    },

    // 6-10: Yuzalari, qirralari, o'simtalari va relyefi
    {
      q: `${cleanTitle}ning asosiy yuzalari (facies) va ularning anatomik farqlanish belgilari.`,
      a: `Yuzalari shakli, yo'nalishi (oldingi, orqa, medial, lateral) va qo'shni a'zolarga tegib turish relyefi bilan tavsiflanadi.`,
      diff: 'basic'
    },
    {
      q: `${cleanTitle}ning chegaralari, chetlari (margines) va burchaklari (anguli) qanday yo'nalgan?`,
      a: `Chetlari o'tkir, silliq yoki notekis bo'lib, bo'g'im, boylam yoki fassiyalar birikadigan chiziqlarni hosil qiladi.`,
      diff: 'medium'
    },
    {
      q: `${cleanTitle} relyefidagi asosiy bo'rtiqlar (tuber, tuberculum), qirlar (crista) va o'simtalar (processus) qanday nomlanadi?`,
      a: `Ushbu suyak va to'qima relefi muskullar tortishi natijasida shakllanadi va paylar birikadigan maydonchalar hisoblanadi.`,
      diff: 'medium'
    },
    {
      q: `${cleanTitle} yuzasidagi chuqurchalar (fossa, fovea) va egatlar (sulcus) qanday hosil bo'ladi va ularning ichida nima yotadi?`,
      a: `Egatlarda odatda qon tomirlar, nerv tolalari yoki muskullarning boshlang'ich paylari joylashadi.`,
      diff: 'medium'
    },
    {
      q: `${cleanTitle}ning o'ng (dexter) va chap (sinister) tomonlarini bir-biridan qanday anatomik belgilar orqali farqlash mumkin?`,
      a: `Topografik mezonlar (oldingi yuzasi, pastki qirrasi, medial bo'rtig'i) orqali o'ng va chap a'zolarni laboratoriya preparatida aniqlash talab etiladi.`,
      diff: 'exam'
    },

    // 11-15: Teshiklar, kanallar va bo'shliqlar
    {
      q: `${cleanTitle} tarkibidagi teshiklar (foramina) va ulardan o'tuvchi tomir hamda nerv tutamlari ro'yxati.`,
      a: `Har bir foramen orqali o'tuvchi oziqlantiruvchi arteriya, vena va sezuvchi yoki harakatlantiruvchi nerv tarmoqlari imtihon kollokviumining kalit savolidir.`,
      diff: 'exam'
    },
    {
      q: `${cleanTitle} ichidagi kanallar (canales): ularning boshlanish, tugash teshiklari va yo'nalishi.`,
      a: `Kanallarning kranial va kaudal yo'nalishi hamda ularning ichki devorlarining klinik ahamiyati ko'rsatiladi.`,
      diff: 'advanced'
    },
    {
      q: `${cleanTitle} sohasidagi yoriqlar (fissurae) va ularning qo'shni bo'shliqlar bilan tutashuvi.`,
      a: `Kalla suyagi, ko'krak qafasi yoki tos sohasidagi yoriqlar infeksiyaning tarqalish yo'llari va tomir-nervlar o'tishi uchun xizmat qiladi.`,
      diff: 'advanced'
    },
    {
      q: `${cleanTitle} bo'shlig'i (cavitas): hajmi, devorlari va uning ichidagi suyuqlik yoki a'zolar.`,
      a: `Bo'shliq devorlarining qatlamlari, seroz parda (plevra, perikard, qorin pardasi) bilan qoplanishi va bo'shliq bosimi.`,
      diff: 'medium'
    },
    {
      q: `${cleanTitle}ning mikroanatomik va gistologik qatlamlari (ichki, o'rta va tashqi pardalari).`,
      a: `Shilliq qavat, shilliq osti qavati, muskul qavati va seroz (adventitsial) qavatlarning o'ziga xos xususiyatlari.`,
      diff: 'advanced'
    },

    // 16-20: Bo'g'imlar, boylamlar va harakat mexanikasi
    {
      q: `${cleanTitle} qatnashadigan bo'g'imlar (articulationes) va suyaklararo birikmalar (sindesmoz, sinxondroz).`,
      a: `Bo'g'im yuzalarining shakli (sharsimon, ellipsimon, g'altaksimon, egarsimon) va ularning bo'g'im sinflanishidagi o'rni.`,
      diff: 'medium'
    },
    {
      q: `${cleanTitle}ning bo'g'im kapsulasi, sinovial pardasi va bo'g'im ichki yordamchi tuzilmalari (menisk, disk, labrum).`,
      a: `Bo'g'im bo'shlig'ini germetiklovchi kapsula boylamlar bilan mustahkamlanadi, sinovial suyuqlik ishqalanishni kamaytiradi.`,
      diff: 'medium'
    },
    {
      q: `${cleanTitle}ni mustahkamlovchi asosiy boylamlar (ligamenta) va ularning birikish joylari.`,
      a: `Kollateral, kapsuladan tashqari va bo'g'im ichki boylamlar a'zoni haddan tashqari siljish va chiqishdan himoya qiladi.`,
      diff: 'exam'
    },
    {
      q: `${cleanTitle} sohasida qanday harakatlar (bukilish, yozilish, yaqinlashish, uzoqlashish, aylanish) amalga oshiriladi?`,
      a: `Frontal, sagittal va vertikal o'qlar atrofidagi harakat turlari hamda biomekanik erkinlik darajalari.`,
      diff: 'basic'
    },
    {
      q: `${cleanTitle}ga birikuvchi yoki uni harakatlantiruvchi asosiy mushaklar (musculi) guruhlari.`,
      a: `Fleksorlar, ekstenzorlar, rotatorlar, adduktorlar va abduktorlarning boshlanish va birikish nuqtalari.`,
      diff: 'exam'
    },

    // 21-25: Qon bilan ta'minlanishi (vaskulyarizatsiya) va innervatsiya
    {
      q: `${cleanTitle}ni arterial qon bilan ta'minlovchi asosiy manbalar (arteriae) va ularning shoxlanishi.`,
      a: `Magistral arteriya havzasidan ajraluvchi oziqlantiruvchi tarmoqlar a'zoning chuqur va yuzaki qatlamlariga qon yetkazadi.`,
      diff: 'exam'
    },
    {
      q: `${cleanTitle} sohasidagi arterial anastomozlar va kollateral qon aylanish yo'llari qanday tuzilgan?`,
      a: `Asosiy magistral tomir to'silib qolganda (tromboz, ezilish) qon oqimini ta'minlovchi aylanma anastomotik to'rlar.`,
      diff: 'advanced'
    },
    {
      q: `${cleanTitle}dan venoz qon oqimi qaysi venalar (venae) orqali va qaysi yirik venalarga quyiladi?`,
      a: `Chuqur (juft) venalar va teri osti venalari orqali yuqori yoki pastki kovak venalar tizimiga venoz qonning qaytishi.`,
      diff: 'medium'
    },
    {
      q: `${cleanTitle}dan limfa suyuqligining oqib ketish yo'llari va 1-bosqich mintaqaviy limfa tugunlari (nodi lymphoidei).`,
      a: `Onkologik jarayonlarda metastaz tarqalishining oldini olish uchun regional limfatik kollektorlar topografiyasini bilish shart.`,
      diff: 'advanced'
    },
    {
      q: `${cleanTitle}ning sezuvchi (afferent) va harakatlantiruvchi (efferent) somatik innervatsiyasi qaysi nervlar hisobiga amalga oshadi?`,
      a: `Orqa miya nervlarining oldingi shoxlari, periferik chigallar yoki tegishli kalla nervlari tolalari orqali innervatsiya qilinadi.`,
      diff: 'exam'
    },

    // 26-30: Vegetativ tizim, yoshga oid anatomiyasi va klinik ahamiyati
    {
      q: `${cleanTitle}ning vegetativ (simpatik va parasimpatik) innervatsiyasi qaysi tugunlar va chigallar (plexus) orqali boshqariladi?`,
      a: `Simpatik tolalari chegaraviy simpatik ustundan, parasimpatik tolalari esa tegishli kranial yoki sakral markazlardan keladi.`,
      diff: 'advanced'
    },
    {
      q: `${cleanTitle}ning bolalikdagi, o'smirlikdagi va keksa yoshdagi anatomik-morfologik o'zgarishlari.`,
      a: `Suyaklanish yadrolarining paydo bo'lish muddatlari, elastiklik darajasi, atrofiyasi va yoshga oid involution jarayonlari.`,
      diff: 'medium'
    },
    {
      q: `${cleanTitle}ning rentgenografiya, kompyuter tomografiyasi (KT) va MRT tasvirlarida normal anatomik ko'rinishi.`,
      a: `Rentgenogrammada suyak to'qimasi konturlari, kompakt va g'ovak modda qatlamlari hamda bo'g'im yorig'i tahlil qilinadi.`,
      diff: 'exam'
    },
    {
      q: `${cleanTitle} sohasida eng ko'p uchraydigan travmalar, sinishlar, chiqishlar va ularning anatomik mexanizmi.`,
      a: `Travmada suyak sinishi bo'laklarining siljishi yoki yumshoq to'qimalarning ezilishida anatomik tuzilmalar ta'siri baholanadi.`,
      diff: 'exam'
    },
    {
      q: `${cleanTitle}ga oid patologiyalar (yallig'lanish, qisilish, deformatsiya)da qaysi nerv yoki tomirlar zararlanish xavfi eng yuqori?`,
      a: `Topografik xavfli anatomik zonalar (sulcus, canalis, foramen) sohasida kechuvchi asoratlar va ularning klinik sindromlari.`,
      diff: 'exam'
    },
    {
      q: `${cleanTitle} bo'yicha imtihon va kollokvium biletlarida talabadan preparatda amaliy ko'rsatib berish talab etiladigan 5 ta asosiy anatomik orientir.`,
      a: `Laboratoriya mashg'ulotida preparatda a'zoning asosiy yuzasi, proyeksiyasi, o'simtasi, teshigi va tomir-nerv yo'nalishini ko'rsatish talab qilinadi.`,
      diff: 'exam'
    }
  ];

  // Map to TheoryQuestion objects
  return baseQuestionsList.map((item, idx) => ({
    id: `dyn30_${semester}_${order}_${idx + 1}`,
    question: item.q,
    answer: item.a,
    difficulty: item.diff,
    keyPoints: [
      `${cleanTitle}ning topografiyasi va morfologiyasini bilish`,
      "Lotincha terminlarni xatosiz aytish",
      "Klinik amaliyot bilan bog'lay olish"
    ],
    latinTerms: [cleanTitle, "Facies", "Processus", "Sulcus", "Foramen"],
    clinicalSignificance: `${cleanTitle} sohasidagi normal anatomiya mezonlarini buzilishi turli patologik sindromlarga sabab bo'ladi.`
  }));
}

