import type {Topic, TopicReference} from '../../src/types.js';
import { TRIGEMINAL_PDF_REFERENCES, TEACHER_PASTED_TRIGEMINAL_THEORY } from './trigeminalNervePdfContent.js';

const CORE_REFERENCES: TopicReference[] = [
  {id: 'moore-clinical-anatomy', title: 'Clinically Oriented Anatomy', authors: 'Keith L. Moore, Arthur F. Dalley, Anne M. R. Agur', year: '2023', type: 'textbook'},
  {id: 'gray-anatomy', title: "Gray's Anatomy for Students", authors: 'Richard L. Drake, A. Wayne Vogl, Adam W. M. Mitchell', year: '2023', type: 'textbook'},
  {id: 'netter-atlas', title: "Atlas of Human Anatomy", authors: 'Frank H. Netter', year: '2022', type: 'atlas'},
];

const DEEP_NOTES: Record<string, string> = {
  sem_1_top_1: 'Umurtqa pog‘onasi 7 bo‘yin, 12 ko‘krak, 5 bel, 5 dumg‘aza va odatda 3–5 dum umurtqasidan tuziladi. Atlasning tanasi bo‘lmaydi, axis esa dens orqali yuqori aylanish o‘qini beradi. Umurtqalararo disk annulus fibrosus va nucleus pulposusdan iborat; disk churrasida ildiz kompressiyasi dermatom bo‘yicha og‘riq va nevrologik belgilar beradi.',
  sem_1_top_2: 'Ko‘krak qafasi sternum, 12 juft qovurg‘a va ko‘krak umurtqalaridan tuziladi. Qovurg‘a egatida vena–arteriya–nerv tutami joylashadi; plevra punksiyasi qovurg‘aning yuqori qirrasi bo‘ylab bajariladi. Scapula glenoid chuqurchasi, acromion va processus coracoideus orqali yelka bo‘g‘imi harakatlarida qatnashadi.',
  sem_1_top_3: 'Humerus boshchasi scapula glenoid chuqurchasi bilan bo‘g‘im hosil qiladi. Sulcus nervi radialisdagi nerv shikastida bilak va barmoqlar yozilishi susayadi. Radius va ulna pronatsiya-supinatsiyani ta’minlaydi; qo‘l panjasi 8 ta carpal, 5 ta metacarpal va falangalardan tashkil topadi.',
  sem_1_top_4: 'Tos suyagi ilium, ischium va pubis qismlarining qo‘shilishidan hosil bo‘ladi; uchalasi acetabulumda tutashadi. Femur boshchasi son bo‘g‘imining asosiy tayanch qismi, bo‘yin sohasi esa sinishga moyil. Tibia tana og‘irligini ko‘proq ko‘taradi, fibula esa lateral stabilizatsiya va mushaklar birikishida muhim.',
  sem_1_top_5: 'Kalla suyaklari neurocranium va viscerocraniumga bo‘linadi. Ensa suyagidagi foramen magnum orqali miya ustuni va umurtqa arteriyalari o‘tadi. Chakka suyagi piramidasida ichki quloq, canalis caroticus va yuz nervi kanali joylashadi; klinik jihatdan bu soha bosh miya nervlari va eshituv bilan bog‘liq.',
  sem_1_top_6: 'Kalla asosining oldingi, o‘rta va orqa chuqurchalari turli nerv va tomirlar uchun o‘tish yo‘llarini beradi. Orbita suyak devorlari ko‘z olmasi va uning yordamchi apparatini himoya qiladi. Og‘iz bo‘shlig‘i qattiq va yumshoq tanglay, til hamda tishlar orqali chaynash, yutish va nutqda qatnashadi.',
  sem_1_top_7: 'Fossa infratemporalis va fossa pterygopalatina bosh suyagi, tomirlar va nervlar o‘rtasidagi muhim topografik bog‘lanishdir. Pterygopalatina chuqurcha orbitaga, burun bo‘shlig‘iga va kalla ichiga kanallar orqali tutashadi. Bolalarda kalla choklari va fontanellalar miya o‘sishiga moslashuvchi mexanizm hisoblanadi.',
  sem_1_top_8: 'Suyaklar birlashuvi fibroz, tog‘ayli va sinovial turlarga ajratiladi. Umurtqalararo bo‘g‘imlar va disklar harakatni hamda zarbani yumshatishni ta’minlaydi. Yelka kamari yuqori qo‘lni gavdaga bog‘laydi; yelka bo‘g‘imining keng harakatchanligi uning stabilizator mushaklariga ehtiyojini oshiradi.',
  sem_1_top_9: 'Son bo‘g‘imi chuqur acetabulum, labrum acetabulare va kuchli boylamlar bilan mustahkamlangan. Tizza bo‘g‘imida menisklar, xochsimon va yon boylamlar muhim stabilizatorlardir. Pastki jag‘ bo‘g‘imi chaynash harakatlari uchun aylanish va siljishni birga bajaradi.',
  sem_1_top_10: 'Ko‘krak mushaklari yuqori qo‘l va qovurg‘alar harakatini boshqaradi. Diafragma asosiy nafas mushagi bo‘lib, uning markaziy payi va uchta katta teshigi mavjud. Qorin devori mushaklari gavdani ushlab turadi, qorin bosimini boshqaradi va nafas chiqarishda yordam beradi.',
  sem_1_top_11: 'Bo‘yin mushaklari yuzaki va chuqur qatlamlarga bo‘linadi; ular boshni harakatlantirish, yutish va nafas yo‘llarini barqarorlashtirishda qatnashadi. Mimika mushaklari teriga birikadi va yuz ifodasini hosil qiladi. Chaynov mushaklari mandibulani ko‘tarish, tushirish va yon tomonga siljitadi.',
  sem_1_top_12: 'Orqa mushaklari yuzaki va chuqur guruhlarga bo‘linib, yelka kamarini harakatlantiradi va umurtqani tik ushlab turadi. Yelka va bilak mushaklari bukish-yozish hamda pronatsiya-supinatsiyani bajaradi. Qo‘l panjasining mayda mushaklari nozik ushlash va barmoqlar koordinatsiyasini ta’minlaydi.',
  sem_1_top_13: 'Dumba mushaklari tosni barqarorlashtiradi va sonni harakatlantiradi. Sonning oldingi, medial va orqa bo‘limlari mos ravishda ekstensor, adduktor va fleksor funksiyalarga ustun hissa qo‘shadi. Taqim chuqurchasida popliteal arteriya, vena va tibial nerv o‘tadi; bu soha tomir-nerv tekshiruvida muhim.',
  sem_2_top_1: 'Og‘iz bo‘shlig‘i vestibulum oris va cavitas oris propria qismlaridan iborat. Tishning emal, dentin, sement va pulpa qismlari mavjud; doimiy tishlar odatda 32 ta. Til muskullari nutq va yutishda, so‘lak bezlari esa ovqatni namlash va dastlabki hazmda qatnashadi.',
  sem_2_top_2: 'Me’da cardia, fundus, corpus va pylorus qismlariga bo‘linadi; uning mushak qavati aralashtirish va evakuatsiyani ta’minlaydi. Ingichka ichak duodenum, jejunum va ileumdan iborat bo‘lib, asosiy hazm va so‘rilish shu yerda kechadi. Jigar va oshqozon osti bezi ovqat hazm qilish fermentlari hamda safro bilan bog‘liq.',
  sem_2_top_3: 'Qorin parda parietal va visceral varaqlardan iborat bo‘lib, bo‘shliq, boylam, charvi va mezenteriyalarni hosil qiladi. Organlarning intraperitoneal yoki retroperitoneal joylashuvi ularning harakatchanligi va yallig‘lanish tarqalishiga ta’sir qiladi. Qorin topografiyasida to‘qqiz soha va to‘rt kvadrant klinik yo‘naltirgich sifatida ishlatiladi.',
  sem_2_top_4: 'Nafas yo‘llari burun bo‘shlig‘idan boshlanib, hiqildoq, traxeya va bronxlar orqali o‘pkaga davom etadi. Bronx daraxti segmentar tuzilishga ega; o‘pka bo‘laklari va segmentlari jarrohlik anatomiyasida muhim. Plevraning visceral va parietal varaqlari orasidagi bo‘shliqda manfiy bosim saqlanadi.',
  sem_2_top_5: 'Qalqonsimon bez follikullari tiroksin va triyodtironin ishlab chiqaradi, qalqonoldi bezlari paratgormon orqali kalsiy almashinuvini boshqaradi. Buyrak usti bezining po‘stloq va mag‘iz qismlari turli gormonlar ajratadi. Buyrak po‘stloq va mag‘izdan iborat bo‘lib, nefron siydik hosil bo‘lishining struktur-funksional birligidir.',
  sem_2_top_6: 'Ayol jinsiy tizimiga tuxumdon, bachadon naylari, bachadon, qin va tashqi jinsiy a’zolar kiradi. Bachadon tubi, tanasi va bo‘ynidan iborat; uning devori endometrium, myometrium va perimetrium qatlamlariga ega. Sut bezi bo‘lakchali bez bo‘lib, gormonal sikl va homiladorlik davrida o‘zgaradi.',
  sem_2_top_7: 'Erkak jinsiy tizimi moyak, moyak ortig‘i, urug‘ chiqaruvchi yo‘llar, urug‘ pufakchalari, prostata va tashqi a’zolardan tuziladi. Urug‘ hosil bo‘lishi seminifer naychalarda, yetilishi esa moyak ortig‘ida davom etadi. Oraliq tos tubi mushaklari, fasiyalar va urogenital yo‘llar joylashgan topografik sohadir.',
  sem_2_top_8: 'Yurak o‘ng va chap bo‘lmacha-qorincha juftligidan iborat. Katta qon aylanishi chap qorinchadan aorta orqali, kichik qon aylanishi o‘ng qorinchadan o‘pka poyasi orqali boshlanadi. Toj arteriyalari miokardni qon bilan ta’minlaydi; ularning tarmoqlari va venoz oqimi klinik kardiologiyada muhim.',
  sem_2_top_9: 'O‘mrov osti arteriyasi qo‘lning arterial ta’minotiga o‘tishda a. axillaris va a. brachialisga davom etadi. Yelka arteriyasi tirsak chuqurchasida radial va ulnar arteriyalarga bo‘linadi. Qo‘l panjasidagi yuzaki va chuqur kaft yoylari kollateral qon aylanishini ta’minlaydi.',
  sem_2_top_10: 'Ko‘krak aortasi orqa ko‘ks oralig‘ida, qorin aortasi esa diafragmaning aorta teshigidan pastda joylashadi. Qorin aortasining juft tarmoqlari buyrak, jinsiy bez va bel sohalarini ta’minlaydi; toq tarmoqlari esa ichaklar va taloq uchun muhim. Aneurizma va emboliya klinik xavf tug‘dirishi mumkin.',
  sem_2_top_11: 'Umumiy yonbosh arteriyasi ichki va tashqi yonbosh arteriyalariga bo‘linadi. Ichki yonbosh arteriyasi tos a’zolari, dumba va oraliqni; tashqi yonbosh arteriyasi esa son orqali pastki oyoqni qon bilan ta’minlaydi. Femoral, popliteal, tibial va dorsal oyoq arteriyalari klinik puls nuqtalaridir.',
  sem_2_top_12: 'Yuqori kovak vena bosh, bo‘yin, yuqori qo‘l va ko‘krak devoridan venoz qonni yig‘adi. Darvoza venasi ichak, me’da, taloq va oshqozon osti bezidan qonni jigarga olib boradi. Portokaval anastomozlar portal gipertenziyada qizilo‘ngach, kindik va to‘g‘ri ichak venalarida klinik belgilar beradi.',
  sem_2_top_13: 'Pastki kovak vena qorin, tos va pastki oyoqlardan venoz qonni yurakka qaytaradi. Limfa tizimi ortiqcha to‘qima suyuqligini, oqsillarni va immun hujayralarni olib chiqadi. Ko‘krak limfa yo‘li tananing katta qismini, o‘ng limfa yo‘li esa o‘ng yuqori kvadrantni drenaj qiladi.',
  sem_3_top_1: 'Orqa miya segmentlari 8 bo‘yin, 12 ko‘krak, 5 bel, 5 dumg‘aza va 1 dum segmentidan iborat. Kulrang moddaning oldingi shoxida motor, orqa shoxida sezuvchi, ko‘krak-bel sohasida yon shox vegetativ neyronlari joylashadi. Orqa miya pardalari dura, arachnoidea va pia materdan iborat.',
  sem_3_top_2: 'O‘rta miya tectum va tegmentum qismlariga ega; yuqori va pastki tepaliklar ko‘ruv hamda eshituv reflekslarida qatnashadi. Oraliq miyada thalamus sezgi axborotining asosiy rele markazi, hypothalamus esa vegetativ va endokrin boshqaruv markazidir. Uchinchi qorincha bu tuzilmalar orasidagi bo‘shliqni hosil qiladi.',
  sem_3_top_3: 'Bosh miya po‘stlog‘i kulrang moddaning qatlamli plastinkasi bo‘lib, peshona, tepa, chakka va ensa bo‘laklarida funksional zonalarga ega. Corpus callosum yarimsharlar o‘rtasidagi asosiy komissural aloqa yo‘lidir. Bazal o‘zaklar harakatni boshlash va silliqlashtirishda qatnashadi.',
  sem_3_top_4: 'O‘tkazuv yo‘llari afferent va efferent tizimlarga bo‘linadi. Kortikospinal yo‘l ixtiyoriy harakatni, spinotalamik yo‘l og‘riq va haroratni, orqa ustun-medial lemnisk tizimi esa nozik sezgi va propriosepsiyani olib boradi. Refleks yoyida retseptor, afferent neyron, markaz, efferent neyron va effektor qatnashadi.',
  sem_3_top_5: 'Orqa miya nervi oldingi va orqa ildizlarning qo‘shilishidan hosil bo‘ladi. Orqa tarmoqlar chuqur orqa mushaklari va terisini, oldingi tarmoqlar esa nerv chigallari yoki qovurg‘alararo nervlarni hosil qiladi. Dermatom va miotomlar ildiz shikastlanishini topografik aniqlashga yordam beradi.',
  sem_3_top_6: 'Yelka chigali C5–T1 oldingi tarmoqlaridan tuziladi va ildiz, poya, bo‘linma, tutam hamda terminal nervlar bosqichlariga ega. N. musculocutaneus, medianus, ulnaris, axillaris va radialis yuqori qo‘lning asosiy periferik nervlaridir. Chigal shikastida motor va sezgi nuqsonlari segment bo‘yicha baholanadi.',
  sem_3_top_7: 'Bel chigali odatda L1–L4, dumg‘aza chigali esa L4–S4 oldingi tarmoqlaridan hosil bo‘ladi. Femoral nerv sonning oldingi guruhini va boldir medial terisini, obturator nerv adduktorlarni innervatsiya qiladi. Siyatik nerv pastki oyoqning katta qismiga motor va sezgi tolalarini beradi.',
  sem_3_top_8: 'I juft nerv hid bilish, II juft nerv ko‘rish, VIII juft nerv esa eshituv va muvozanat uchun javob beradi. Ko‘ruv yo‘li retina, nervus opticus, chiasma, tractus opticus va po‘stloq markazidan iborat. Vestibulyar apparat bosh harakati va tana muvozanati haqidagi axborotni uzatadi.',
  sem_3_top_9: 'III, IV va VI juft nervlar ko‘z olmasi mushaklarini muvofiqlashtiradi; ularning shikastida diplopiya va ko‘z o‘qining buzilishi paydo bo‘ladi. XI juft nerv sternocleidomastoideus va trapeziusni, XII juft nerv til mushaklarini innervatsiya qiladi. Har bir nervning kalla asosidagi chiqish teshigi alohida yodlanadi.',
  sem_3_top_10: 'Uch shoxli nervning ophthalmicus, maxillaris va mandibularis tarmoqlari yuz sezgisini ta’minlaydi; mandibularis tarkibida chaynov mushaklari uchun motor tolalar ham bor. Ganglion trigeminale kalla bo‘shlig‘ida joylashadi. Yuzdagi sezgi zonalari va reflekslar trigeminal nevralgiyani baholashda qo‘llanadi.',
  sem_3_top_11: 'VII juft nerv mimika mushaklari, ta’mning oldingi uchdan ikki qismi va ayrim bezlar sekretsiyasida qatnashadi. IX juft nerv tilning orqa uchdan bir qismi ta’mi va halqum sezgisini, X juft nerv esa hiqildoq, halqum va ko‘plab ko‘krak-qorin a’zolarini innervatsiya qiladi. Yutish va ovoz reflekslari shu nervlar bilan bog‘liq.',
  sem_3_top_12: 'Simpatik tizim ko‘krak-bel segmentlaridan, parasimpatik tizim esa bosh miya va dumg‘aza segmentlaridan chiqadi. Simpatik tolalar yurak urishini tezlashtiradi va bronxlarni kengaytiradi; parasimpatik tolalar ovqat hazmini va bezlar faoliyatini kuchaytiradi. Vegetativ gangliyalar va ikki neyronli zanjir asosiy sxemadir.',
  sem_3_top_13: 'Tashqi, o‘rta va ichki quloq eshituv tizimining ketma-ket qismlaridir. Cochlea ichidagi Corti a’zosi tovush tebranishini nerv impulsiga aylantiradi. Vestibulyar apparat utriculus, sacculus va uchta yarim doira kanalidan iborat bo‘lib, chiziqli va burchak tezlanishni qabul qiladi.',
};

function cleanTitle(title: string) {
  return title.replace(/^\s*\d+\s*[-–.]?\s*mavzu\s*:\s*/i, '').trim();
}

/** Adds a consistent, exam-oriented study layer without replacing verified lecture text. */
export function enrichTopics(topics: Topic[]): Topic[] {
  return topics.map((topic) => {
    const title = cleanTitle(topic.title.uz || topic.title.en || 'Anatomiya mavzusi');
    const terms = (topic.terms || []).slice(0, 18).map((term) => `${term.latin} — ${term.uzbek}`).join('; ');
    const marker = '## 📚 Imtihon va amaliyot uchun yo‘riqnoma';
    const addition = [
      '',
      '---',
      marker,
      '',
      `**Mavzu:** ${title}`,
      '',
      '### Mavzuga xos kengaytirilgan konspekt',
      DEEP_NOTES[topic.id] || 'Mavzuning kengaytirilgan bayoni asosiy darslik matni, terminlar lug‘ati va kafedra tavsiya qilgan atlas bilan birgalikda o‘rganiladi.',
      '',
      '### O‘quv maqsadlari',
      `- ${title} bo‘yicha asosiy anatomik tuzilmalarni nomlash va topografik jihatdan tavsiflash.`,
      '- Tuzilmalarning qismlari, o‘zaro munosabati va asosiy funksional ahamiyatini izohlash.',
      '- Lotincha terminlarni anatomik holat, rasm yoki 3D model bilan bog‘lab yodlash.',
      '',
      '### Tayanch terminlar',
      terms || 'Mavzuga tegishli terminlar ushbu darslikdagi atamalar lug‘atida berilgan.',
      '',
      '### Mustaqil tayyorgarlik algoritmi',
      '1. Avval anatomik holat va tuzilmaning joylashuvini aniqlang.',
      '2. Tuzilmani qismlarga ajratib, lotincha nomlarini takrorlang.',
      '3. Qon ta’minoti, innervatsiyasi va qo‘shni tuzilmalar bilan munosabatini darslikdan tekshiring.',
      '4. 3D model yoki diagrammada tuzilmani mustaqil toping.',
      '5. Mavzu testini ishlab, xatolarni qayta ko‘rib chiqing.',
      '',
      '### Nazorat savollari',
      `- ${title}ning anatomik chegaralari va asosiy qismlari qaysilar?`,
      '- Ushbu mavzudagi tuzilmalar qanday funksional yoki topografik ahamiyatga ega?',
      '- Amaliy mashg‘ulotda bu tuzilmalarni preparat, atlas yoki 3D modelda qanday aniqlaysiz?',
      '',
      '> Klinik xulosalar tashxis o‘rnini bosmaydi. Muhim ma’lumotlarni kafedra darsligi va tasdiqlangan anatomiya atlaslari bilan solishtiring.',
    ].join('\n');

    const theory = topic.id === 'sem_3_top_10'
      ? TEACHER_PASTED_TRIGEMINAL_THEORY
      : topic.theory?.uz || '';
    return {
      ...topic,
      theory: {
        ...topic.theory,
        uz: topic.id === 'sem_3_top_10'
          ? theory
          : theory.includes(marker) ? theory : `${theory}${addition}`,
      },
      references: [...CORE_REFERENCES, ...(topic.id === 'sem_3_top_10' ? TRIGEMINAL_PDF_REFERENCES : []), ...(topic.references || [])].filter((ref, index, list) => list.findIndex((item) => item.id === ref.id) === index),
    };
  });
}
