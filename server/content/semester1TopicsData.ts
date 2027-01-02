import { Topic } from '../../src/types.js';
import { SEMESTER_1_GLOSSARY_TERMS } from '../../src/data/semester1GlossaryTerms.js';
import { enrichTopics } from './enrichTopics.js';

export const SEMESTER_1_DETAILED_TOPICS: Topic[] = enrichTopics([
  // 1-mavzu
  {
    id: "sem_1_top_1",
    semester: 1,
    order: 1,
    title: {
      uz: "1-Mavzu: Sath to‘g‘risida tushuncha. Anatomik terminologiya. Umurtqa pog‘onasi",
      ru: "Тема 1: Анатомическая терминология, плоскости и оси. Позвоночный столб",
      en: "Topic 1: Anatomical Terminology, Planes & Axes. Vertebral Column"
    },
    theory: {
      uz: `## 🦴 Anatomik Sathlar, Terminologiya va Umurtqa Pog'onasi (*Columna vertebralis*)

---

### 📌 MAVZU REJASI VA ASOSIY QISMLAR
1. **Norma anatomica (Anatomik holat):** Tana tekisliklari (sagittal, frontal, gorizontal) va o'qlari.
2. **Umumiy anatomik yo'nalishlar:** Cranialis, caudalis, ventralis, dorsalis, medialis, lateralis, proximalis, distalis.
3. **Umurtqa pog'onasi (*Columna vertebralis*):** Bo'limlari, umurtqalar soni, umumiy tuzilishi.
4. **Bo'yin umurtqalari (*Vertebrae cervicales*):** Xususiyatlari, Atlas (C1) va Axis (C2) tuzilishi.
5. **Ko'krak umurtqalari (*Vertebrae thoracicae*):** Qovurg'a chuqurchalari (*fovea costalis*).
6. **Bel umurtqalari (*Vertebrae lumbales*):** Massiv tana, qo'shimcha va so'rg'ichsimon o'simtalar.
7. **Dumg'aza suyagi (*Os sacrum*) va Dum suyagi (*Os coccygis*):** Sinostoz birlashmalar.
8. **Fiziologik egriliklar:** Lordoz (*lordosis*) va kifoz (*kyphosis*), ularning shakllanishi.
9. **Klinik korrelyatsiyalar:** Skolioz, protruziya va churralar (grija), spina bifida, lyumbal punksiya.

---

### 1. ANATOMIK TEKISLIKLAR VA O'QLAR (*PLANA ET AXES*)
Odam tanasining topografik tavsifida 3 ta o'zaro perpendikulyar tekislikdan foydalaniladi:
* **Planum sagittale (Sagittal tekislik):** Tanani vertikal ravishda olddan orqaga qarab kesib o'tadi. O'rtadan o'tib, tanani teng o'ng va chap yarimlarga bo'luvchi tekislik **Planum medianum** deyiladi.
* **Planum frontale (Frontal tekislik):** Peshonaga parallel o'tib, tanani oldingi (*anterior / ventralis*) va orqa (*posterior / dorsalis*) qismlarga ajratadi.
* **Planum transversum seu horizontale (Gorizontal tekislik):** Tanani ko'ndalangiga kesib, yuqori (*superior / cranialis*) va pastki (*inferior / caudalis*) qismlarga bo'ladi.

---

### 2. UMURTQA POG'ONASI (*COLUMNA VERTEBRALIS*)
Kattalarda umurtqa pog'onasi **32–34 ta** umurtqadan (*vertebrae*) tashkil topgan bo'lib, uzunligi 60–75 sm ni tashkil etadi:
* Bo'yin umurtqalari (*Vertebrae cervicales*): **7 ta (C1–C7)**
* Ko'krak umurtqalari (*Vertebrae thoracicae*): **12 ta (Th1–Th12)**
* Bel umurtqalari (*Vertebrae lumbales*): **5 ta (L1–L5)**
* Dumg'aza umurtqalari (*Vertebrae sacrales*): **5 ta (S1–S5)** — birikib *Os sacrum*ni hosil qiladi
* Dum umurtqalari (*Vertebrae coccygeae*): **3–5 ta (Co1–Co5)** — *Os coccygis*

#### Tipik umurtqaning umumiy tuzilishi:
1. **Corpus vertebrae (Umurtqa tanasi):** Oldinda joylashgan, tayanch vazifasini bajaruvchi gubkasimon suyak massasi.
2. **Arcus vertebrae (Umurtqa yoyi):** Tanaga pediculus orqali birikib, *foramen vertebrale*ni hosil qiladi. Barcha teshiklar yig'ilib *canalis vertebralis* (orqa miya kanali)ni tashkil etadi.
3. **O'simtalari (7 ta):**
   * *Processus spinosus* (1 ta toq, orqaga qaragan o'tkir o'simta)
   * *Processus transversus* (2 ta ko'ndalang o'simta)
   * *Processus articulares superiores et inferiores* (4 ta yuqori va pastki bo'g'im o'simtalari)

---

### 3. BO'YIN UMURTQALARI (*VERTEBRAE CERVICALES*)
Asosiy farqlovchi belgisi — **ko'ndalang o'simtasida teshik (*foramen transversarium*) borligi**. Bu teshiklardan bosh miyani qon bilan ta'minlovchi umurtqa arteriyasi va venasi (*a. et v. vertebralis*) o'tadi.
* **C1 — Atlas (Bo'yin I umurtqasi):** Tanasi va o'tkir o'simtasi yo'q. Oldingi (*arcus anterior*) va orqa yoy (*arcus posterior*) hamda yon massalar (*massa lateralis*)dan iborat. Ensa suyagi bo'g'im do'mboqlari bilan tutashadi (*articulatio atlantooccipitalis*).
* **C2 — Axis (Bo'yin II umurtqasi, epistropheus):** Tanasidan yuqoriga qarab tishsimon o'simta — **Dens axis** ko'tariladi. U atlasning orqa yuzasidagi *fovea dentis* bilan bo'g'im hosil qilib, boshning o'ngga-chapga burilish o'qi vazifasini bajaradi.
* **C7 — Vertebra prominens:** O'tkir o'simtasi yorilmagan, juda uzun va bo'rtib turadi. Tirik odamda oson paypaslanadi (topografik yo'naltirgich).

---

### 4. KO'KRAK, BEL VA DUMG'AZA UMURTQALARI
* **Ko'krak umurtqalari (Th1–Th12):** Tanasida qovurg'a boshchalari birikishi uchun yarim chuqurchalar (*fovea costalis superior et inferior*) hamda ko'ndalang o'simtasida *fovea costalis processus transversi* mavjud.
* **Bel umurtqalari (L1–L5):** Eng yirik loviyasimon tanaga ega, umurtqa teshigi uchburchak shaklda. So'rg'ichsimon (*processus mammillaris*) va qo'shimcha (*processus accessorius*) o'simtalari bor.
* **Dumg'aza suyagi (Os sacrum):** 5 ta umurtqaning sinostoz birikmasi. Asosi (*basis*), uchi (*apex*), tos yuzasi (*facies pelvica*) va dorsal yuzasi (*facies dorsalis*) bor. O'rtasida *canalis sacralis* o'tadi va pastda *hiatus sacralis* bilan tugaydi.

---

### 5. FIZIOLOGIK EGRILIKLAR VA KLINIK AHAMIYATI
Tik turuvchi insonda 4 ta fiziologik egrilik mavjud:
1. **Lordozlar (oldinga qavariq):** Bo'yin lordozi (chaqaloq boshini ko'targanda, 2-3 oyligida) va bel lordozi (bola o'tirib yura boshlaganda, 9-12 oyligida shakllanadi).
2. **Kifozlar (orqaga qavariq):** Ko'krak kifozi va dumg'aza kifozi.
* **Skolioz (*Scoliosis*):** Umurtqa pog'onasining patologik yon tomonga qiyshayishi.
* **Lumbal punksiya:** L3–L4 yoki L4–L5 umurtqalararo sohasidan orqa miyaning subaraxnoid bo'shlig'idan likvor olish uchun xavfsiz igna kiritiladi (orqa miya L1–L2 da tugaydi).`,
      ru: `## Позвоночный столб, терминология и анатомические плоскости. Подробный академический конспект.`,
      en: `## Vertebral column, anatomical planes, and terminology. Comprehensive lecture notes.`
    },
    defaultModelId: "vertebral-column",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 1).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 1)
  },

  // 2-mavzu
  {
    id: "sem_1_top_2",
    semester: 1,
    order: 2,
    title: {
      uz: "2-Mavzu: Qovurg‘alar. Kurak suyagi. To‘sh suyagi. O‘mrov suyagi",
      ru: "Тема 2: Ребра. Лопатка. Грудина. Ключица",
      en: "Topic 2: Ribs. Scapula. Sternum. Clavicle"
    },
    theory: {
      uz: `## 🩻 Ko'krak Qafasi Suyaklari va Yelka Kamari (*Skeleton thoracis et Cingulum pectorale*)

---

### 📌 MAVZU REJASI
1. **To'sh suyagi (*Sternum*):** Qismlari (dastasi, tanasi, xanjarsimon o'simta), Louis burchagi.
2. **Qovurg'alar (*Costae*):** Haqiqiy, soxta va tebranuvchi qovurg'alar tasnifi.
3. **Qovurg'aning tuzilishi:** Boshchasi, bo'yinchasi, do'mbog'i, tanasi, egati (*sulcus costae*).
4. **I qovurg'a (*Costa prima*):** Lisfrank do'mbog'i, o'mrov osti tomirlari egatlari.
5. **O'mrov suyagi (*Clavicula*):** S-simon egriligi, to'sh va akromial uchlari, sinish mexanizmi.
6. **Kurak suyagi (*Scapula*):** Yuzalari, qirralari, burchaklari, akromion, gaga-simon o'simta, bo'g'im chuqurchasi.
7. **Klinik ahamiyati:** Qovurg'alar sinishi, pnevmotoraks, gemotoraks, sternal punksiya.

---

### 1. TO'SH SUYAGI (*STERNUM*)
To'sh suyagi yassi suyak bo'lib, ko'krak qafasining old devorida joylashgan:
* **Manubrium sterni (Dasta):** Yuqorisida *incisura jugularis* (bo'yinuruq o'ymasi), yon tomonlarida *incisura clavicularis* (o'mrov o'ymasi) va I qovurg'a birikadigan o'yma bor.
* **Corpus sterni (Tana):** Yon qirralarida II–VII qovurg'alar birikishi uchun 6 juft qovurg'a o'ymalari (*incisurae costales*) mavjud. Dasta bilan tana tutashgan joyda oldinga turtib chiqqan burchak — **Angulus sterni (Louis burchagi)** hosil bo'ladi (II qovurg'ani sanash uchun asosiy yo'naltirgich).
* **Processus xiphoideus (Xanjarsimon o'simta):** Pastki o'zgaruvchan shakldagi qism.

---

### 2. QOVURG'ALAR (*COSTAE*)
Odamda **12 juft qovurg'a** bo'lib, orqada suyak qismi (*os costale*), oldinda tog'ay qismi (*cartilago costalis*)dan iborat:
* **Costae verae (Haqiqiy qovurg'alar, 1–7 juft):** O'z tog'aylari bilan bevosita to'sh suyagiga birikadi.
* **Costae spuriae (Soxta qovurg'alar, 8–10 juft):** To'shga yetib bormay, yuqoridagi qovurg'a tog'ayiga birikib, **Arcus costalis (qovurg'a yoyi)**ni hosil qiladi.
* **Costae fluctuantes (Tebranuvchi qovurg'alar, 11–12 juft):** Oldingi uchlari qorin mushaklari qatlamida erkin tugaydi.

#### Qovurg'aning tuzilishi:
* **Caput costae:** Umurtqa tanalari bilan tutashuvchi bo'g'im yuzasi.
* **Collum costae:** Toraygan bo'yin qismi.
* **Tuberculum costae:** Ko'ndalang o'simta bilan tutashuvchi do'mboqcha (11 va 12-qovurg'ada bo'lmaydi).
* **Corpus costae va Angulus costae:** Qovurg'a tanasi va burchagi.
* **Sulcus costae:** Tananing ichki yuzasining pastki qirrasidagi egat bo'lib, unda qovurg'alararo nerv, arteriya va vena (*V-A-N dastasi*) o'tadi. Plevra punksiyasi qovurg'aning yuqori qirrasi ustidan o'tkaziladi.

---

### 3. YELKA KAMARI: O'MROV VA KURAK
* **Clavicula (O'mrov):** S-simon naysimon suyak. To'sh uchi (*extremitas sternalis*) va akromial uchi (*extremitas acromialis*) mavjud. Pastki yuzasida *tuberculum conoideum* va *linea trapezoidea* bor.
* **Scapula (Kurak):** Yassi uchburchak suyak.
  * **Yuzalari:** *Facies costalis* (oldingi qovurg'a yuzasi — *fossa subscapularis*) va *Facies posterior* (orqa yuzasi).
  * **Orqa relyefi:** Kurak qirrasi (*Spina scapulae*) yuqoriga va lateral tomonga qarab **Acromion** o'simtasiga aylanadi. U kurak orqasini *fossa supraspinata* va *fossa infraspinata*ga bo'ladi.
  * **Lateral burchak:** Yelka suyagi boshi kiradigan **Cavitas glenoidalis** bo'g'im chuqurchasi va uning ustida-ostida *tuberculum supraglenoidale* hamda *infraglenoidale* joylashgan. Oldinga qarab **Processus coracoideus (gagasimon o'simta)** yo'nalgan.`,
      ru: `## Кости грудной клетки и пояса верхней конечности. Полная теория.`,
      en: `## Bones of the Thorax and Shoulder Girdle. Detailed clinical anatomy.`
    },
    defaultModelId: "thorax-ribcage",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 2).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 2)
  },

  // 3-mavzu
  {
    id: "sem_1_top_3",
    semester: 1,
    order: 3,
    title: {
      uz: "3-Mavzu: Yelka suyagi. Bilak va tirsak suyaklari. Qo‘l panja suyaklari",
      ru: "Тема 3: Плечевая кость. Кости предплечья (лучевая и локтевая). Кости кисти",
      en: "Topic 3: Humerus. Radius and Ulna. Bones of the Hand"
    },
    theory: {
      uz: `## 🦾 Erkin Qo'l Skeleti (*Skeleton membri superioris liberi*)

---

### 📌 MAVZU REJASI
1. **Yelka suyagi (*Humerus*):** Proksimal epifiz (boshi, anatomik va xirurgik bo'yin), diafiz (spiral egat), distal epifiz (kondilus, epikondiluslar).
2. **Tirsak suyagi (*Ulna*):** Olecranon, processus coronoideus, incisura trochlearis, incisura radialis.
3. **Bilak suyagi (*Radius*):** Caput radii, tuberositas radii, processus styloideus, incisura ulnaris.
4. **Qo'l panja suyaklari (*Ossa manus*):** Bilak usti suyaklari (8 ta), kaft suyaklari (5 ta), barmoq suyaklari (falangalar).
5. **Klinik sindromlar:** Xirurgik bo'yin sinishi (n. axillaris zararlanishi), diafiz sinishi (n. radialis falaji), bilakning tipik joydan sinishi (Colles va Smith).

---

### 1. YELKA SUYAGI (*HUMERUS*)
Uzun naysimon suyak:
* **Proksimal epifiz:** *Caput humeri* (yarimsharsimon boshcha), *Collum anatomicum* (anatomik bo'yin), *Tuberculum majus et minus* (katta va kichik do'mboqlar) hamda *Sulcus intertubercularis* (do'mboqlararo egat — m. biceps brachii uzun boshining payi o'tadi).
* **Collum chirurgicum (Xirurgik bo'yin):** Boshchaning diafizga o'tish joyidagi torayma. Bu yerda yelka suyagi eng ko'p sinadi va unga yaqin o'tuvchi **n. axillaris** hamda *a. circumflexa humeri posterior* zararlanishi mumkin.
* **Diafiz (Corpus humeri):** O'rta qismida deltasimon mushak yopishadigan *tuberositas deltoidea* va orqa yuzasida **Sulcus nervi radialis (spiral egat)** joylashgan. Suyak tanasi singanda bilak nervi ezilib, "osilgan panja" (*wrist drop*) yuzaga keladi.
* **Distal epifiz (Condylus humeri):**
  * Medial tomonda g'altak — *Trochlea humeri* (tirsak suyagi uchun) va *Fossa coronoidea*.
  * Lateral tomonda boshcha — *Capitulum humeri* (bilak suyagi uchun) va *Fossa radialis*.
  * Orqada tirsak o'simtasi chuqurchasi — *Fossa olecrani*.
  * Yon tomonlarida paypaslanadigan *Epicondylus medialis* (n. ulnaris o'tadigan egat bor) va *Epicondylus lateralis*.

---

### 2. BILAK VA TIRSAK SUYAKLARI (*RADIUS ET ULNA*)
* **Ulna (Tirsak suyagi):** Medial tomonda joylashgan. Proksimal uchida tirsak o'simtasi (*Olecranon*), toj o'simta (*Processus coronoideus*), g'altaksimon o'yma (*Incisura trochlearis*) va *Incisura radialis* bor. Distal uchida *Caput ulnae* va *Processus styloideus* joylashadi.
* **Radius (Bilak suyagi):** Lateral tomonda joylashgan. Proksimal uchida *Caput radii* (bo'g'im chuqurchasi va aylanmasi — *circumferentia articularis*) hamda *Tuberositas radii* (biceps payi birikadi) bor. Distal uchida *Facies articularis carpalis* va *Processus styloideus radii* bor.
* Suyaklar orasidagi bo'shliq suyaklararo parda (*Membrana interossea antebrachii*) bilan to'lgan.

---

### 3. QO'L PANJA SUYAKLARI (*OSSA MANUS*)
Panja suyaklari 3 qismga bo'linadi:
1. **Kaftusti suyaklari (*Ossa carpi*, 8 ta):** 2 qatorda 4 tadan joylashgan gubkasimon suyaklar:
   * **Proksimal qator (bosh barmoqdan kichik barmoqqa):** *Os scaphoideum* (qayiqsimon), *Os lunatum* (oymon), *Os triquetrum* (uchburchak), *Os pisiforme* (no'xatsimon — sesamosimon suyak).
   * **Distal qator:** *Os trapezium* (trapetsiya), *Os trapezoideum* (trapetsiyasimon), *Os capitatum* (boshchali — eng yirigi), *Os hamatum* (ilmoqli — *hamulus*i bor).
   * **Mnemonika:** *"She Looks Too Pretty, Try To Catch Her"* (Scaphoid, Lunate, Triquetrum, Pisiform, Trapezium, Trapezoid, Capitate, Hamate).
2. **Kaft suyaklari (*Ossa metacarpi*, I–V):** Naysimon suyaklar. Asosi (*basis*), tanasi (*corpus*) va boshchasi (*caput*) bor.
3. **Barmoq suyaklari (*Ossa digitorum / Phalanges*):** I barmoq (Pollex) 2 ta falangadan (proksimal, distal), II–V barmoqlar 3 tadan falangadan (proksimal, o'rta, distal) iborat.`,
      ru: `## Кости свободной верхней конечности. Плечо, предплечье и кисть.`,
      en: `## Skeleton of the upper limb. Humerus, forearm, and carpals.`
    },
    defaultModelId: "hand-wrist-bones",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 3).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 3)
  },

  // 4-mavzu
  {
    id: "sem_1_top_4",
    semester: 1,
    order: 4,
    title: {
      uz: "4-Mavzu: Chanoq suyagi. Son, boldir va oyoq panja suyaklari",
      ru: "Тема 4: Тазовая кость. Бедренная кость, кости голени и стопы",
      en: "Topic 4: Pelvic Bone. Femur, Tibia, Fibula, and Bones of the Foot"
    },
    theory: {
      uz: `## 🦿 Oyoq Skeleti (*Skeleton membri inferioris*)

---

### 📌 MAVZU REJASI
1. **Chanoq suyagi (*Os coxae*):** Yonbosh (*os ilii*), qov (*os pubis*) va quymich (*os ischii*) suyaklarining birlashishi.
2. **Kosa suyagi chuqurchasi (*Acetabulum*):** Bo'g'im yuzasi, quymich teshigi (*foramen obturatum*).
3. **Katta va kichik tos (*Pelvis major et minor*):** Chegara chizig'i (*linea terminalis*), jinsiy tafovutlar.
4. **Son suyagi (*Femur*):** Boshi, bo'yinchasi, katta va kichik ko'stlar (*trochanter major et minor*), kondiluslar.
5. **Tizza qopqog'i (*Patella*):** Eng katta sesamosimon suyak.
6. **Boldir suyaklari:** Katta boldir (*Tibia*) va kichik boldir (*Fibula*). Ichki va tashqi to'piqlar (*malleolus medialis et lateralis*).
7. **Oyoq panja suyaklari (*Ossa pedis*):** Kaftusti (oshig'ich, tovon va boshqalar), kaft va falangalar.

---

### 1. CHANOQ SUYAGI (*OS COXAE*)
16–18 yoshgacha 3 ta alohida suyakdan iborat bo'lib, keyin sirka kosasi (*Acetabulum*) sohasida o'zaro sinostoz birikadi:
* **Os ilii (Yonbosh suyagi):** Tanasi va qanoti (*ala ossis ilii*) bor. Qanot qirrasi — *crista iliaca*. Unda *spina iliaca anterior superior (SIAS)*, *spina iliaca anterior inferior (SIAI)*, *spina iliaca posterior superior va inferior* mavjud. Ichki yuzasida *fossa iliaca* va quloqsimon bo'g'im yuzasi (*facies auricularis*) bor.
* **Os ischii (Quymich suyagi):** Tanasi, shoxi (*ramus*) va o'tirganda tayanch bo'luvchi qalin quymich do'mbog'i — *Tuber ischiadicum* bor. Katta va kichik quymich o'ymalari (*incisura ischiadica major et minor*) o'rtasida *spina ischiadica* joylashgan.
* **Os pubis (Qov suyagi):** Tanasi, yuqori va pastki shoxlari bor. O'zaro simfiz yuzasi (*facies symphysialis*) orqali birikadi.
* **Foramen obturatum (Yopqich teshik):** Qov va quymich suyaklari orasidagi eng katta teshik bo'lib, membrana obturatoria bilan qoplangan.

---

### 2. SON SUYAGI (*FEMUR*) VA TIZZA QOPQOG'I (*PATELLA*)
* **Femur:** Odam tanasidagi eng uzun va eng mustahkam naysimon suyak.
  * **Proksimal uch:** *Caput femoris* (o'rtasida *fovea capitis* — ligamentum capitis femoris yopishadi), *Collum femoris* (bo'yin-diafiz burchagi 125–130°). Bo'yin va tana tutashgan joyda **Trochanter major** (lateralda) va **Trochanter minor** (medial-orqada) joylashgan.
  * **Diafiz:** Orqa yuzasida mushaklar yopishadigan g'adir-budur chiziq — *Linea aspera* (labium mediale et laterale) o'tadi.
  * **Distal uch:** Bo'g'im do'mboqlari — *Condylus medialis et lateralis*, orqasida do'mboqlararo chuqur (*Fossa intercondylaris*), oldinda tizza qopqog'i yuzasi (*Facies patellaris*) bor.
* **Patella:** *M. quadriceps femoris* payi ichida rivojlangan eng yirik sesamosimon suyak. Asosi (*basis*), uchi (*apex*) va bo'g'im yuzasi bor.

---

### 3. BOLDIR SUYAKLARI (*TIBIA ET FIBULA*)
* **Tibia (Katta boldir suyagi):** Medialda joylashgan, og'irlikni ko'taruvchi qalin suyak.
  * Proksimal uch: *Condylus medialis et lateralis*, ularning ustida *Eminentia intercondylaris*. Old yuzasida kvadritseps payi yopishadigan g'adir-budurlik — **Tuberositas tibiae**.
  * Distal uch: Ichki to'piq — **Malleolus medialis** va pastki bo'g'im yuzasi.
* **Fibula (Kichik boldir suyagi):** Lateralda joylashgan ingichka suyak. Proksimalda *Caput fibulae*, distalda tashqi to'piq — **Malleolus lateralis** mavjud.

---

### 4. OYOQ PANJA SUYAKLARI (*OSSA PEDIS*)
1. **Ossa tarsi (Kaftusti suyaklari, 7 ta):**
   * Proksimal qator: **Talus (Oshig'ich suyagi)** — boldir suyaklari bilan bo'g'im hosil qiladi, va **Calcaneus (Tovon suyagi)** — eng yirik suyak, orqasida *tuber calcanei* (Axill payi yopishadi) bor.
   * Distal qator: *Os naviculare* (qayiqsimon), 3 ta ponasimon suyak (*Ossa cuneiformia mediale, intermedium, laterale*) va *Os cuboideum* (kubsimon).
2. **Ossa metatarsi (I–V):** 5 ta naysimon suyak.
3. **Phalanges:** Bosh barmoqda (Hallux) 2 ta, qolganlarida 3 tadan falanga bor.`,
      ru: `## Скелет нижней конечности. Таз, бедро, голень и стопа.`,
      en: `## Skeleton of the lower limb. Pelvis, femur, leg, and foot.`
    },
    defaultModelId: "pelvic-bone",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 4).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 4)
  },

  // 5-mavzu
  {
    id: "sem_1_top_5",
    semester: 1,
    order: 5,
    title: {
      uz: "5-Mavzu: Kalla suyaklari (umumiy). Ensa, tepa, peshona, chakka, ponasimon suyaklar. Yuz suyaklari",
      ru: "Тема 5: Кости черепа (общий обзор). Затылочная, теменная, лобная, височная, клиновидная кости",
      en: "Topic 5: Bones of the Skull. Occipital, Parietal, Frontal, Temporal, Sphenoid Bones"
    },
    theory: {
      uz: `## 💀 Kalla Suyaklari: Miya Qutisi Suyaklari (*Ossa cranii / Neurocranium*)

---

### 📌 MAVZU REJASI
1. **Kallaning umumiy bo'linishi:** Miya qutisi (*Neurocranium*) va Yuz skeleti (*Viscerocranium*).
2. **Ensa suyagi (*Os occipitale*):** Pars basilaris, partes laterales, squama occipitalis, foramen magnum, canalis hypoglossalis.
3. **Peshona suyagi (*Os frontale*):** Squama frontalis, partes orbitales, pars nasalis, sinus frontalis.
4. **Tepa suyagi (*Os parietale*):** Yuzalari, qirralari, choklari (sagittalis, coronalis, lambdoideus).
5. **Ponasimon suyak (*Os sphenoidale*):** Corpus, sella turcica (turk egari), alae majores, alae minores, processus pterygoidei, teshiklari (rotundum, ovale, spinosum, canalis opticus).
6. **Chakka suyagi (*Os temporale*):** Pars petrosa (piramida), pars tympanica, pars squamosa, ichki eshituv yo'li, yuz nervi kanali.
7. **G'alvirsimon suyak (*Os ethmoidale*):** Lamina cribrosa, crista galli, lamina perpendicularis, labyrinthus ethmoidalis.

---

### 1. ENSA SUYAGI (*OS OCCIPITALE*)
Kallaning orqa-pastki qismida joylashgan toq suyak:
* **Foramen magnum (Katta ensa teshigi):** Orqa miyaning uzunchoq miyaga o'tish joyi, umurtqa arteriyalari o'tadi.
* **Pars basilaris:** Teshikdan oldinda yotadi, ponasimon suyak tanasi bilan qo'shilib nishablik — **Clivus (qiyalik)**ni hosil qiladi.
* **Partes laterales:** Yon tomonlarida I bo'yin umurtqasi bilan tutashuvchi *condyli occipitales* (ensa bo'g'im do'mboqlari) va ularning asosida XII kalla nervi o'tuvchi **Canalis nervi hypoglossi** joylashgan.
* **Squama occipitalis:** Kalla gumbazini hosil qiladi. Tashqi yuzasida *Protuberantia occipitalis externa* (inion) va mushaklar yopishadigan *linea nuchae superior et inferior* bor.

---

### 2. CHAKKA SUYAGI (*OS TEMPORALE*)
Kalla asosining eng murakkab juft suyagi bo'lib, eshitish va muvozanat a'zolarini o'z ichiga oladi:
1. **Pars petrosa (Piramida):** 3 ta yuza (oldingi, orqa, pastki) va cho'qqiga ega.
   * Orqa yuzasida: **Porus acusticus internus** (ichki eshituv teshigi — VII va VIII kalla nervlari kiradi).
   * Cho'qqi sohasida: Uyqu arteriyasi kanali — **Canalis caroticus**ning ichki teshigi.
   * Pastki yuzasida: *Processus styloideus* (bigizsimon o'simta), *Foramen stylomastoideum* (yuz nervi chiqadi) va *Fossa jugularis*.
   * Lateral-orqada: Havoli katakchalarga ega **Processus mastoideus** (so'rg'ichsimon o'simta).
2. **Pars squamosa (Palla qismi):** Yuz suyagi bilan tutashib *Arcus zygomaticus* (yonoq yoyi)ni hosil qiluvchi *Processus zygomaticus* va pastki jag' bilan bo'g'im hosil qiluvchi *Fossa mandibularis*ga ega.
3. **Pars tympanica (Nog'ora qismi):** *Porus acusticus externus* (tashqi eshituv teshigi) atrofini o'raydi.

---

### 3. PONASIMON SUYAK (*OS SPHENOIDALE*)
Kalla asosining markazidagi "kapalaksimon" suyak:
* **Corpus (Tana):** Ichida havoli bo'shliq — *Sinus sphenoidalis* mavjud. Yuqori yuzasida gipofiz bezi yotadigan **Sella turcica (Turk egari)** va *Fossa hypophysialis* joylashgan.
* **Alae minores (Kichik qanotlar):** Asosida ko'ruv nervi o'tadigan **Canalis opticus** joylashgan. Kichik va katta qanotlar orasida kalla bo'shlig'ini ko'z kosasi bilan bog'lovchi **Fissura orbitalis superior** yotadi.
* **Alae majores (Katta qanotlar):** 3 ta muhim teshikka ega:
  1. *Foramen rotundum* (yumaloq teshik — V nervning 2-shoxi: n. maxillaris o'tadi).
  2. *Foramen ovale* (oval teshik — V nervning 3-shoxi: n. mandibularis o'tadi).
  3. *Foramen spinosum* (qirrali teshik — *a. meningea media* o'tadi).
* **Processus pterygoideus (Qanotsimon o'simta):** Lamina medialis va lateralisdan iborat bo'lib, asosida *Canalis pterygoideus (Vidiev kanali)* o'tadi.`,
      ru: `## Кости мозгового черепа. Затылочная, лобная, височная, клиновидная, решетчатая.`,
      en: `## Neurocranium bones. Occipital, Frontal, Temporal, Sphenoid, Ethmoid bones.`
    },
    defaultModelId: "skull-anatomy-kumar",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 5).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 5)
  },

  // 6-mavzu
  {
    id: "sem_1_top_6",
    semester: 1,
    order: 6,
    title: {
      uz: "6-Mavzu: Kallaning miya qismi va yuz qismi. Ko‘z kosasi. Og‘iz bo‘shlig‘i. Burun bo‘shlig‘i",
      ru: "Тема 6: Мозговой и лицевой череп. Глазница. Полость носа. Костное нёбо",
      en: "Topic 6: Cranial Cavities. Orbit. Nasal Cavity. Bony Palate"
    },
    theory: {
      uz: `## 👁️ Kalla Bo'shliqlari: Ko'z Kosasi, Burun va Og'iz Bo'shliqlari (*Cavitas cranii topographica*)

---

### 📌 MAVZU REJASI
1. **Yuz skeleti suyaklari (*Viscerocranium*):** Yuqori jag' (*Maxilla*), pastki jag' (*Mandibula*), yonoq suyagi (*Os zygomaticum*), tanglay suyagi (*Os palatinum*), til osti suyagi (*Os hyoideum*).
2. **Ko'z kosasi (*Orbita*):** Devorlari (yuqori, pastki, medial, lateral), teshiklari va aloqalari.
3. **Suyakli burun bo'shlig'i (*Cavitas nasi ossea*):** Devorlari, to'siq (*septum nasi osseum*), burun chig'anoqlari va yo'llari (meatus nasi superior, medius, inferior).
4. **Burun yondosh bo'shliqlari (*Sinus paranasales*):** Haymor, peshona, ponasimon, g'alvir katakchalari va ularning ochilish joylari.
5. **Suyakli qattiq tanglay (*Palatum osseum*):** Processus palatinus maxillae va lamina horizontalis ossis palatini.

---

### 1. KO'Z KOSASI (*ORBITA*)
Piramidasimon 4 devorli bo'shliq:
* **Paries superior (Yuqori devor):** Peshona suyagining ko'z kosasi qismi va ponasimon suyakning kichik qanoti.
* **Paries inferior (Pastki devor):** Yuqori jag' tanasining ko'z kosasi yuzasi, yonoq suyagi va tanglay suyagi o'simtasi.
* **Paries lateralis (Lateral devor):** Yonoq suyagining ko'z kosasi yuzasi va ponasimon suyak katta qanoti.
* **Paries medialis (Medial devor):** Yuqori jag'ning peshona o'simtasi, ko'z yoshi suyagi (*os lacrimale*), g'alvir suyagining qog'ozsimon plastinkasi (*lamina orbitalis / papyracea*) va ponasimon suyak tanasi.

#### Ko'z kosasining teshiklari:
1. **Canalis opticus:** O'rta kalla chuqurchasiga ochiladi (n. opticus, a. ophthalmica).
2. **Fissura orbitalis superior:** O'rta kalla chuqurchasiga ochiladi (III, IV, VI kalla nervlari, n. ophthalmicus — V1, v. ophthalmica superior).
3. **Fissura orbitalis inferior:** Qanot-tanglay va chakkaosti chuqurchalariga ochiladi (n. infraorbitalis, n. zygomaticus, v. ophthalmica inferior).
4. **Canalis nasolacrimalis:** Burun-ko'z yoshi kanali pastki burun yo'liga (*meatus nasi inferior*) ochiladi.

---

### 2. SUYAKLI BURUN BO'SHLIG'I (*CAVITAS NASI*)
Oldinda noksimon teshik (*Apertura piriformis*), orqada halqumga ochiluvchi ikkita **Xoana (*Choanae*)** bilan chegaralangan. O'rtasidan suyak to'siq (*Septum nasi osseum* — vomer va lamina perpendicularis ossis ethmoidalis) orqali ikkiga bo'linadi.
* **Meatus nasi superior (Yuqori burun yo'li):** Yuqori va o'rta chig'anoqlar orasida. Bunga ponasimon bo'shliq (*Sinus sphenoidalis*) va g'alvir suyagining orqa katakchalari ochiladi.
* **Meatus nasi medius (O'rta burun yo'li):** O'rta va pastki chig'anoqlar orasida. Bunga **Haymor bo'shlig'i (*Sinus maxillaris*)**, **Peshona bo'shlig'i (*Sinus frontalis*)** va g'alvir suyagining oldingi/o'rta katakchalari ochiladi.
* **Meatus nasi inferior (Pastki burun yo'li):** Pastki chig'anoq bilan burun tubi orasida. Bunga **ko'z yoshi-burun kanali (*canalis nasolacrimalis*)** ochiladi (yig'laganda burundan suv oqishi shu sababli).`,
      ru: `## Глазница, полость носа и околоносовые пазухи. Топография черепа.`,
      en: `## The Orbit, Nasal Cavity, and Paranasal Sinuses. Detailed topography.`
    },
    defaultModelId: "skull-anatomy-hannah",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 6).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 6)
  },

  // 7-mavzu
  {
    id: "sem_1_top_7",
    semester: 1,
    order: 7,
    title: {
      uz: "7-Mavzu: Chakka osti va qanot-tanglay chuqurchalari. Bolalarda kalla suyaklari",
      ru: "Тема 7: Подвисочная и крыловидно-нёбная ямки. Череп новорожденного (роднички)",
      en: "Topic 7: Infratemporal & Pterygopalatine Fossae. Pediatric Skull (Fontanelles)"
    },
    theory: {
      uz: `## 📐 Chakkaosti va Qanot-Tanglay Chuqurchalari. Yangi Tug'ilgan Chaqaloq Kallasi (*Fossa pterygopalatina et Craniologia pediatrica*)

---

### 📌 MAVZU REJASI
1. **Chakka chuqurchasi (*Fossa temporalis*):** Chegaralari va chakka mushagining yotishi.
2. **Chakka osti chuqurchasi (*Fossa infratemporalis*):** Devorlari, chaynov mushaklari, n. mandibularis va a. maxillaris yo'li.
3. **Qanot-tanglay chuqurchasi (*Fossa pterygopalatina*):** 3 ta devori, 5 ta aloqa teshigi (super-topografiya).
4. **Yangi tug'ilgan chaqaloq kallasi xususiyatlari:** Yuz va miya qismlari nisbati (1:8), choklarning yo'qligi.
5. **Liqildoqlar (*Fonticuli cranii*):** Oldingi (katta), orqa (kichik), ponasimon va so'rg'ichsimon liqildoqlar, ularning bitish muddatlari.

---

### 1. QANOT-TANGLAY CHUQURCHASI (*FOSSA PTERYGOPALATINA*)
Kalla topografiyasining eng muhim va klinik jihatdan boy chuqurchasi:
* **Oldingi devori:** Yuqori jag' do'mbog'i (*Tuber maxillae*).
* **Orqa devori:** Ponasimon suyak qanotsimon o'simtasi (*Processus pterygoideus*).
* **Medial devori:** Tanglay suyagining perpendikulyar plastinkasi (*Lamina perpendicularis ossis palatini*).
* **Lateral devori:** Devor yo'q, *fissura pterygomaxillaris* orqali to'g'ridan-to'g'ri chakka osti chuqurchasiga tutashadi.

#### Qanot-tanglay chuqurchasining 5 ta teshigi va aloqalari:
1. **Foramen rotundum:** O'rta kalla chuqurchasi bilan bog'laydi (*Nervus maxillaris* — V2 kiradi).
2. **Canalis pterygoideus (Vidiev kanali):** Kalla asosi tashqi yuzasi bilan bog'laydi (vegetativ nervlar kiradi).
3. **Foramen sphenopalatinum:** Medial devorida joylashgan bo'lib, burun bo'shlig'ining yuqori yo'liga ochiladi (*a. sphenopalatina* o'tadi — burundan qon ketish manbai).
4. **Canalis palatinus major:** Og'iz bo'shlig'iga (qattiq tanglayga) ochiladi (*n. palatinus major* va *a. palatina major*).
5. **Fissura orbitalis inferior:** Ko'z kosasining pastki devoriga ochiladi (*n. infraorbitalis* o'tadi).

---

### 2. CHAQALOQ KALLASI VA LIQILDOQLAR (*FONTICULI*)
Chaqaloq kallasida suyaklararo suyaklanmagan biriktiruvchi to'qima qatlamlari — **Liqildoqlar (*Fonticuli*)** mavjud:
1. **Fonticulus anterior (Oldingi / Katta liqildoq):** Romb shaklida, peshona va tepa suyaklari orasida joylashgan. Hajmi 2x2.5 sm. Odatda **1–1.5 yoshda (12–18 oylikda)** to'liq suyaklanib bitadi. Pediatriyada miya ichi bosimi va suvsizlanish darajasini aniqlashda asosiy ko'rsatkich.
2. **Fonticulus posterior (Orqa / Kichik liqildoq):** Uchburchak shaklida, tepa va ensa suyaklari orasida. Tug'ruq paytida ochiq bo'lishi mumkin, hayotning **2–3 oyligida** bitadi.
3. **Fonticulus sphenoidalis (Ponasimon liqildoq, juft):** Katta qanot, peshona, tepa va chakka suyaklari tutashmasida. Tug'ilgandan keyin tezda bitadi.
4. **Fonticulus mastoideus (So'rg'ichsimon liqildoq, juft):** Tepa, ensa va chakka suyagi so'rg'ichsimon o'simtasi orasida.`,
      ru: `## Крыловидно-нёбная ямка и череп новорожденного. Роднички.`,
      en: `## Pterygopalatine Fossa and Neonatal Skull. Fontanelles.`
    },
    defaultModelId: "fetal-skull-childhood",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 7).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 7)
  },

  // 8-mavzu
  {
    id: "sem_1_top_8",
    semester: 1,
    order: 8,
    title: {
      uz: "8-Mavzu: Umurtqalar birlashuvi. Ko‘krak qafasi. Yelka kamari va qo‘l suyaklari birlashuvi",
      ru: "Тема 8: Соединения позвонков. Соединения костей грудной клетки и пояса верхней конечности. Плечевой и локтевой суставы",
      en: "Topic 8: Vertebral Joints. Thoracic Wall Joints. Shoulder and Elbow Joints"
    },
    theory: {
      uz: `## 🦴 Suyaklar Birlashmasi (*Arthrosyndesmologia*): Umurtqalar, Ko'krak Qafasi va Qo'l Bo'g'imlari

---

### 📌 MAVZU REJASI
1. **Suyaklar birlashuv turlari:** Sinartrozlar (uzluksiz — sindesmoz, sinxondroz, sinostoz) va Diartrozlar (bo'g'imlar / sinovial birlashmalar).
2. **Bo'g'imning majburiy elementlari:** Bo'g'im yuzalari (*facies articulares*), bo'g'im tog'ayi, bo'g'im xaltasi (*capsula articularis*), bo'g'im bo'shlig'i (*cavitas articularis*), sinovial suyuqlik.
3. **Umurtqalararo disklar (*Disci intervertebrales*):** Anulus fibrosus va nucleus pulposus, protruziya mexanizmi.
4. **Yelka bo'g'imi (*Articulatio humeri*):** Sharsimon, ko'p o'qli, bo'g'im labi (*labrum glenoidale*), chiqishga moyilligi.
5. **Tirsak bo'g'imi (*Articulatio cubiti*):** Murakkab bo'g'im (3 ta bo'g'im bitta kapsulada).
6. **Kaftusti bo'g'imi (*Articulatio radiocarpalis*):** Ellipssimon bo'g'im.

---

### 1. BO'G'IMNING ASOSIY VA YORDAMCHI ELEMENTLARI
* **Majburiy 4 ta elementi:**
  1. *Facies articulares* — gialin tog'ayi bilan qoplangan bo'g'im yuzalari.
  2. *Capsula articularis* — tashqi fibroz (*stratum fibrosum*) va ichki sinovial qavat (*stratum synoviale*).
  3. *Cavitas articularis* — germetik berk yoriqsimon bo'shliq (manfiy bosim mavjud).
  4. *Synovia* — bo'g'imni soqlovchi, ishqalanishni kamaytiruvchi suyuqlik.
* **Yordamchi elementlar:** Bo'g'im boylamlari (*ligamenta*), bo'g'im labi (*labrum articulare*), bo'g'im disklari va menisklari (*disci et menisci articulares*), sinovial xaltachalar (*bursae*).

---

### 2. YELKA BO'G'IMI (*ARTICULATIO HUMERI*)
* **Hosil qiluvchi suyaklar:** *Caput humeri* va kurakning *Cavitas glenoidalis*i.
* **Xususiyatlari:** Bo'g'im chuqurchasi yelka boshchasidan 3-4 marta kichik bo'lib, chuqurlikni oshirish uchun chetida tolali tog'aydan iborat **Labrum glenoidale (bo'g'im labi)** mavjud.
* **Shakli va harakatlari:** Sharsimon (*articulatio spheroidea*), ko'p o'qli (frontal — bukish/yozish, sagittal — uzoqlashtirish/yaqinlashtirish, vertikal — pronatsiya/supinatsiya, sirkumduksiya).
* **Muhim klinik anatomik xususiyat:** Bo'g'im xaltasi ichidan *m. biceps brachii* uzun boshining payi o'tadi. Bo'g'imning pastki qismi mushaklar bilan mustahkamlanmagan, shuning uchun yelka chiqishlarining 95% pastki va oldingi tomonga yuz beradi.

---

### 3. TIRSAK BO'G'IMI (*ARTICULATIO CUBITI*)
Bitta umumiy bo'g'im xaltasi ichida **3 ta alohida bo'g'im** birlashgan murakkab (*articulatio composita*) bo'g'im:
1. **Articulatio humeroulnaris (Yelka-tirsak bo'g'imi):** G'altaksimon (*ginglymus*), bukish va yozish.
2. **Articulatio humeroradialis (Yelka-bilak bo'g'imi):** Sharsimon (*articulatio spheroidea*).
3. **Articulatio radioulnaris proximalis (Proksimal bilak-tirsak bo'g'imi):** Silindrsimon, aylanma harakat (pronatsiya/supinatsiya).`,
      ru: `## Соединения позвонков, грудной клетки и верхней конечности. Суставы.`,
      en: `## Articulations of the vertebral column, thorax, and upper limb.`
    },
    defaultModelId: "shoulder-joint-ligaments-arloopa",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 8).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 8)
  },

  // 9-mavzu
  {
    id: "sem_1_top_9",
    semester: 1,
    order: 9,
    title: {
      uz: "9-Mavzu: Chanoq va oyoq suyaklari birlashuvi. Chanoq-son bo‘g‘imi. Jag‘ bo‘g‘imi. Rentgen anatomiyasi",
      ru: "Тема 9: Соединения костей таза и нижней конечности. Тазобедренный и коленный суставы. ВНЧС",
      en: "Topic 9: Pelvic and Lower Limb Joints. Hip and Knee Joints. TMJ. Radiological Anatomy"
    },
    theory: {
      uz: `## 🦵 Oyoq Bo'g'imlari va Pastki Jag' Bo'g'imi (*Articulatio coxae, genus et TMJ*)

---

### 📌 MAVZU REJASI
1. **Chanoq-son bo'g'imi (*Articulatio coxae*):** Yong'oqsimon bo'g'im, labrum acetabulare, lig. iliofemorale (Bertin boylami), lig. capitis femoris.
2. **Tizza bo'g'imi (*Articulatio genus*):** Murakkab va kompleks bo'g'im, menisklar (medial va lateral), xochsimon boylamlar (ACL va PCL).
3. **Oshig'ich-boldir bo'g'imi (*Articulatio talocruralis*):** G'altaksimon bo'g'im.
4. **Pastki jag' bo'g'imi (*Articulatio temporomandibularis - TMJ*):** Bo'g'im diski, harakat turlari, chaynash mexanikasi.
5. **Klinik sindromlar:** Son bo'yinchasi sinishi va aseptik nekroz, menisk yirtilishi, "baxtsiz uchlik" (unhappy triad / O'Donoghue triad).

---

### 1. CHANOQ-SON BO'G'IMI (*ARTICULATIO COXAE*)
* **Hosil bo'lishi:** *Acetabulum* (kosa suyagi) va *Caput femoris* (son suyagi boshi).
* **Turi:** Yong'oqsimon / kosasimon (*articulatio cotylica*) — ko'p o'qli sharsimon bo'g'imning bir turi bo'lib, chuqurligi yelka bo'g'imidan ancha katta, shuning uchun juda barqaror.
* **Labrum acetabulare:** Bo'g'im chetidagi tolali-tog'ayli xalqasimon lab.
* **Boylamlari:**
  * **Ligamentum iliofemorale (Yonbosh-son / Bertin boylami):** Inson tanasidagi eng baquvvat boylam (300 kg yukka chidaydi). Tananing orqaga ketib qolishiga to'sqinlik qiladi va tik turishni ta'minlaydi.
  * **Ligamentum capitis femoris:** Son boshi chuqurchasidan chiqadi, uning ichida son boshini qon bilan ta'minlovchi arteriya shoxi (*ramus acetabularis a. obturatoriae*) o'tadi. Keksalarda bu arteriya obliteratsiyaga uchraydi va son bo'yni singanda boshchaning aseptik nekrozi yuzaga keladi.

---

### 2. TIZZA BO'G'IMI (*ARTICULATIO GENUS*)
Inson tanasidagi eng katta, eng murakkab va kompleks bo'g'im:
* **Hosil bo'lishi:** *Condylus medialis et lateralis femoris*, *Facies articularis superior tibiae* va *Patella*.
* **Menisklar (*Meniscus medialis et lateralis*):** Bo'g'im yuzalarining nomutanosibligini (inkongruentlik) to'g'irlaydi va amortizatsiya beradi. Medial menisk "C" shaklida bo'lib, medial kollateral boylamga qattiq yopishgan (shuning uchun tez shikastlanadi). Lateral menisk "O" shaklida va harakatchanroq.
* **Bo'g'im ichi boylamlari:**
  * **Ligamentum cruciatum anterius (ACL - Oldingi xochsimon boylam):** Boldirning son suyagiga nisbatan oldinga siljib ketishiga yo'l qo'ymaydi ("oldingi tortmacha" simptomi).
  * **Ligamentum cruciatum posterius (PCL - Orqa xochsimon boylam):** Boldirning orqaga siljishini to'sadi.

---

### 3. PASTKI JAG' BO'G'IMI (*ARTICULATIO TEMPOROMANDIBULARIS - TMJ*)
* **Hosil bo'lishi:** Chakka suyagining *fossa mandibularis*i va pastki jag'ning *caput mandibulae*si.
* **Discus articularis:** Bo'g'im bo'shlig'ini yuqori va pastki qavatlarga ajratib turadi (kompleks bo'g'im). Ikkala tomon bir vaqtda ishlaydigan kombinatsiyalangan bo'g'imdir. Pastki qavatda boshchaning aylanishi (og'iz ochilishi), yuqori qavatda oldinga siljishi (*protrusio*) yuz beradi.`,
      ru: `## Тазобедренный, коленный, голеностопный суставы и ВНЧС. Рентгенанатомия.`,
      en: `## Hip, knee, ankle joints and TMJ. Functional biomechanics.`
    },
    defaultModelId: "tmj-articular-disc-dundee",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 9).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 9)
  },

  // 10-mavzu
  {
    id: "sem_1_top_10",
    semester: 1,
    order: 10,
    title: {
      uz: "10-Mavzu: Ko‘krak mushaklari va fastsiyalari. Diafragma. Qorin mushaklari va topografiyasi",
      ru: "Тема 10: Мышцы и фасции груди. Диафрагма. Мышцы и топография живота. Паховый канал",
      en: "Topic 10: Muscles of the Thorax. Diaphragm. Abdominal Muscles. Inguinal Canal"
    },
    theory: {
      uz: `## 💪 Ko'krak, Diafragma va Qorin Mushaklari (*Myologia thoracis et abdominis*)

---

### 📌 MAVZU REJASI
1. **Ko'krak mushaklari (*Musculi thoracis*):**
   * Yuzaki qatlam (yelka kamariga boruvchi): m. pectoralis major, m. pectoralis minor, m. subclavius, m. serratus anterior.
   * Chuqur qatlam (xususiy): mm. intercostales externi et interni.
2. **Diafragma (*Diaphragma*):** Qismlari (pars sternalis, costalis, lumbalis), payli markaz (*centrum tendineum*), asosiy teshiklari (aorta, qizilo'ngach, kovak vena).
3. **Qorin mushaklari (*Musculi abdominis*):**
   * Yon devor: m. obliquus externus, m. obliquus internus, m. transversus abdominis.
   * Old devor: m. rectus abdominis, uning qini (*vagina m. recti abdominis*).
4. **Chov kanali (*Canalis inguinalis*):** 4 ta devori, 2 ta xalqasi, chov churralari (qiyshiq va to'g'ri).

---

### 1. DIAFRAGMA (*DIAPHRAGMA / PHREN*)
Ko'krak va qorin bo'shliqlarini ajratib turuvchi asosiy nafas mushagi:
* **Periferik mushak qismlari:** *Pars lumbalis* (bel umurtqalaridan), *Pars costalis* (pastki 6 ta qovurg'adan), *Pars sternalis* (xanjarsimon o'simtadan). Barcha tolalar markazdagi payli markaz — **Centrum tendineum**ga yig'iladi.
* **Diafragmaning 3 ta asosiy teshigi:**
  1. **Foramen venae cavae (Th8 darajasida):** Payli markazda joylashgan, pastki kovak vena (*vena cava inferior*) o'tadi. Mushak qisqarganda teshik kengayadi va venoz qon oqimi osonlashadi.
  2. **Hiatus oesophageus (Th10 darajasida):** Mushak tolalari orasida joylashgan, qizilo'ngach va ikkala sayyor nerv (*nervus vagus*) o'tadi.
  3. **Hiatus aorticus (Th12 darajasida):** Orqada umurtqa tanasi oldida joylashgan, aorta va ko'krak limfa yo'li (*ductus thoracicus*) o'tadi.

---

### 2. QORIN MUSHAKLARI VA TO'G'RI MUSHAK QINI
* **M. rectus abdominis:** Qorin to'g'ri mushagi. 3–4 ta payli kesishmalar (*intersectiones tendineae*)ga ega.
* **Vagina m. recti abdominis (Qorin to'g'ri mushagi qini):**
  * *Kindikdan yuqorida:* Oldingi devorini tashqi qiya mushak aponevrozi va ichki qiya aponevrozining oldingi yarmi hosil qiladi; orqa devorini ichki qiya aponevrozining orqa yarmi va ko'ndalang mushak aponevrozi hosil qiladi.
  * *Kindikdan pastda (Lineae arcuata dan pastda):* Barcha 3 ta qiya mushak aponevrozi to'g'ri mushak oldiga o'tadi! Orqa devor faqat yupqa ko'ndalang fastsiya (*fascia transversalis*)dan iborat bo'lib qoladi.
* **Linea alba (Oq chiziq):** Ikkala tomon aponevrozlarining o'rtada chigallashuvidan hosil bo'ladi.

---

### 3. CHOV KANALI (*CANALIS INGUINALIS*)
Chov sohasida qorin devorining pastki qismida joylashgan, uzunligi **4–5 sm** bo'lgan tirqish:
* Erkaklarda uning ichidan **urug' tizimchasi (*funiculus spermaticus*)**, ayollarda **bachadonning yumaloq boylami (*ligamentum teres uteri*)** o'tadi.
* **4 ta devori:**
  1. *Oldingi devor:* Qorin tashqi qiya mushagining aponevrozi.
  2. *Orqa devor:* Fascia transversalis (ko'ndalang fastsiya).
  3. *Yuqori devor:* Ichki qiya va ko'ndalang mushaklarning pastki erkin qirralari.
  4. *Pastki devor:* Chov boylami (*Ligamentum inguinale / Poupart boylami*).
* **2 ta halqasi:**
  * *Anulus inguinalis superficialis (Yuzaki halqa):* Tashqi qiya aponevrozining medial va lateral oyoqchalari orasidagi tirqish.
  * *Anulus inguinalis profundus (Chuqur halqa):* Ichki tomonda ko'ndalang fastsiyaning chuqurchasi (*fossa inguinalis lateralis* sohasida).`,
      ru: `## Мышцы и фасции груди, диафрагма, мышцы живота и паховый канал.`,
      en: `## Muscles of the thorax, diaphragm, abdominal wall, and inguinal canal.`
    },
    defaultModelId: "muscular-system-simplified",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 10).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 10)
  },

  // 11-mavzu
  {
    id: "sem_1_top_11",
    semester: 1,
    order: 11,
    title: {
      uz: "11-Mavzu: Bo‘yin mushaklari. Bosh mushaklari. Chaynov va mimika mushaklari",
      ru: "Тема 11: Мышцы и фасции шеи. Мышцы головы (мимические и жевательные)",
      en: "Topic 11: Muscles and Fasciae of the Neck. Muscles of the Head (Mimic and Masticatory)"
    },
    theory: {
      uz: `## 👤 Bosh va Bo'yin Mushaklari (*Myologia capitis et colli*)

---

### 📌 MAVZU REJASI
1. **Bosh mushaklari (*Mm. capitis*):** Mimika va chaynov mushaklari tafovuti.
2. **Mimika mushaklari (*Mm. faciales*):** Fasial nerv (VII) innervatsiyasi, suyakka birikmay teriga yopishishi, fastsiyaga ega emasligi.
3. **Chaynov mushaklari (*Mm. masticatorii*):** 4 juft (m. masseter, m. temporalis, m. pterygoideus medialis et lateralis), V3 (n. mandibularis) innervatsiyasi.
4. **Bo'yin mushaklari (*Mm. colli*):** Yuzaki (platysma, m. sternocleidomastoideus), til osti suyak mushaklari (suprahyoid va infrahyoid), chuqur qatlam (narvonsimon mushaklar — mm. scaleni).
5. **Bo'yin fastsiyalari (V.N. Shevkunenko bo'yicha 5 ta parda):** Topografik bo'shliqlar va flegmonalar tarqalishi.
6. **Bo'yin uchburchaklari:** Trigonum caroticum, submandibulare, omotracheale, omoclaviculare.

---

### 1. MIMIKA VA CHAYNOV MUSHAKLARI FARQI
* **Mimika mushaklari:** Boshning tabiiy teshiklari (ko'z, og'iz, burun) atrofida sfinkter yoki dilatator sifatida joylashadi. Kamida bitta uchi yuz terisiga yopishadi, fastsiyasi bo'lmaydi. Barchasini **VII kalla nervi (Nervus facialis)** innervatsiya qiladi. Falajlanganda yuz asimmetriyasi (Bell falaji) yuzaga keladi.
  * Muhimlari: *M. orbicularis oculi* (ko'zning aylanma mushagi), *M. orbicularis oris* (og'izning aylanma mushagi), *M. buccinator* (lunj mushagi).
* **Chaynov mushaklari:** Chanoq-jag' bo'g'imiga ta'sir qilib, pastki jag'ni harakatga keltiradi. Fasstsiya bilan qoplangan, barchasini **V kalla nervining 3-shoxi (Nervus mandibularis)** innervatsiya qiladi.
  1. *M. masseter (Chaynov mushagi):* Jag'ni yuqoriga ko'taradi va qisadi.
  2. *M. temporalis (Chakka mushagi):* Orqa tolalari jag'ni orqaga tortadi.
  3. *M. pterygoideus medialis (Medial qanotsimon):* Jag'ni ko'taradi.
  4. *M. pterygoideus lateralis (Lateral qanotsimon):* Ikki tomonlama qisqarsa jag'ni oldinga suradi; bir tomonlama qisqarsa qarama-qarshi tomonga siljitadi.

---

### 2. BO'YIN FASTSIYALARI (V.N. SHEVKUNENKO BO'YICHA)
1. **Fascia colli superficialis (1-fastsiya):** Teri ostida yotadi, *m. platysma* (teri osti mushagi) uchun g'ilof hosil qiladi.
2. **Lamina superficialis fasciae colli propriae (2-fastsiya):** Bo'yinni yoqa kabi o'raydi, *m. sternocleidomastoideus* va *m. trapezius* uchun qin hosil qiladi.
3. **Lamina pretrachealis (3-fastsiya / Til osti aponevrozi):** Faqat til osti suyagidan pastdagi to'sh-til osti mushaklarini o'raydi ("Ritsarning ko'krak nishoni").
4. **Fascia endocervicalis (4-fastsiya):** Parietal va visseral varaqlarga ega bo'lib, bo'yin ichki a'zolarini (traxeya, qizilo'ngach, qalqonsimon bez) o'raydi.
5. **Fascia prevertebralis (5-fastsiya):** Umurtqa oldi va narvonsimon mushaklarni o'raydi.

#### Bo'yinning klinik bo'shliqlari:
* **Spatium suprasternale (To'sh usti bo'shlig'i):** 2 va 3-fastsiyalar orasida, unda *arcus venosus juguli* yotadi.
* **Spatium retropharyngeum (Halqum orqasi bo'shlig'i):** Infeksiya to'g'ridan-to'g'ri orqa ko'ks oralig'iga (*mediastinum posterius*) tushib ketishi mumkin (retrofarinjeal abssess).`,
      ru: `## Мышцы головы и шеи. Мимические и жевательные мышцы. Фасции и треугольники шеи.`,
      en: `## Muscles of the head and neck. Facial and masticatory muscles. Cervical triangles.`
    },
    defaultModelId: "facial-muscles-ecorche",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 11).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 11)
  },

  // 12-mavzu
  {
    id: "sem_1_top_12",
    semester: 1,
    order: 12,
    title: {
      uz: "12-Mavzu: Orqa mushaklari. Yelka, bilak va qo‘l panja mushaklari",
      ru: "Тема 12: Мышцы спины. Мышцы плеча, предплечья и кисти. Топография верхней конечности",
      en: "Topic 12: Muscles of the Back. Muscles of the Upper Limb (Shoulder, Arm, Forearm, Hand)"
    },
    theory: {
      uz: `## 🏋️ Orqa va Qo'l Mushaklari hamda Topografiyasi (*Mm. dorsi et membri superioris*)

---

### 📌 MAVZU REJASI
1. **Orqa mushaklari (*Mm. dorsi*):**
   * Yuzaki qatlam: m. trapezius, m. latissimus dorsi, mm. rhomboidei, m. levator scapulae.
   * Chuqur qatlam: m. erector spinae (eng baquvvat umurtqa yozuvchi mushak), transversospinal tizim.
2. **Yelka kamari va yelka mushaklari:**
   * Yelka kamari: m. deltoideus, rotatorkuff (m. supraspinatus, infraspinatus, teres minor, subscapularis).
   * Yelka oldingi guruhi (bukuvchilar): m. biceps brachii, m. brachialis, m. coracobrachialis.
   * Yelka orqa guruhi (yozuvchilar): m. triceps brachii.
3. **Bilak mushaklari (*Mm. antebrachii*):** Oldingi (bukuvchi va pronatorlar) hamda orqa guruh (yozuvchi va supinatorlar).
4. **Qo'ltiq chuqurchasi (*Fossa axillaris*):** 4 ta devori, foramen trilaterum va foramen quadrilaterum.
5. **Kanal va egatlar:** Canalis carpi (karpal kanal sindromi), sulcus bicipitalis medialis va lateralis.

---

### 1. QO'LTIQ CHUQURCHASI VA TESHIKLARI (*FOSSA AXILLARIS*)
* **Foramen trilaterum (Uchburchak teshik):**
  * Chegaralari: yuqoridan *m. subscapularis*, pastdan *m. teres major*, lateral tomondan *m. triceps brachii*ning uzun boshi.
  * Ichidan o'tadi: **Arteria circumflexa scapulae**.
* **Foramen quadrilaterum (To'rtburchak teshik):**
  * Chegaralari: yuqoridan *m. subscapularis*, pastdan *m. teres major*, medialdan tricepsning uzun boshi, lateral tomondan yelka suyagining xirurgik bo'yni.
  * Ichidan o'tadi: **Nervus axillaris** va **Arteria circumflexa humeri posterior**. Yelka xirurgik bo'yni singanda bu nerv ezilib, deltasimon mushak falajlanadi.

---

### 2. BILAK MUSHAKLARI VA KARPAL KANAL (*CANALIS CARPI*)
* **Canalis carpi (Karpal kanal):** Bilakusti suyaklarining egati (*sulcus carpi*) va uning ustini yopib turuvchi *retinaculum flexorum* (ushlab turuvchi boylam) orasida hosil bo'ladi.
  * Ichidan o'tadi: Barmoqlarni bukuvchi mushaklarning 9 ta payi hamda **Nervus medianus (o'rta nerv)**!
  * **Karpal kanal sindromi:** Paylar yallig'langanda nerv ezilib, I, II, III va IV barmoq yarmida uvishish, og'riq va *thenar* atrofiyasi yuzaga keladi.`,
      ru: `## Мышцы спины и верхней конечности. Топография подмышечной ямки и предплечья.`,
      en: `## Muscles of the back and upper extremity. Axillary fossa and carpal tunnel.`
    },
    defaultModelId: "arm-muscles-sgu",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 12).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 12)
  },

  // 13-mavzu
  {
    id: "sem_1_top_13",
    semester: 1,
    order: 13,
    title: {
      uz: "13-Mavzu: Chanoq, son, boldir va oyoq panja mushaklari",
      ru: "Тема 13: Мышцы таза, бедра, голени и стопы. Бедренный канал и топография нижней конечности",
      en: "Topic 13: Muscles of the Lower Limb (Pelvis, Thigh, Leg, Foot). Femoral Canal"
    },
    theory: {
      uz: `## 🦵 Chanoq va Oyoq Mushaklari hamda Topografiyasi (*Mm. membri inferioris*)

---

### 📌 MAVZU REJASI
1. **Chanoq mushaklari (*Mm. pelvis*):**
   * Ichki guruh: m. iliopsoas (bel-yonbosh mushagi — sonning asosiy bukuvchisi).
   * Tashqi guruh: m. gluteus maximus (eng katta dumba mushagi — sonni yozuvchi), m. gluteus medius et minimus, m. piriformis (noksimon mushak).
2. **Son mushaklari (*Mm. femoris*):**
   * Oldingi guruh: m. sartorius (tikuvchi mushak — eng uzun mushak), m. quadriceps femoris (tizzani yozuvchi).
   * Medial guruh (yaqinlashtiruvchilar): m. gracilis, mm. adductores (longus, brevis, magnus).
   * Orqa guruh (bukuvchilar — "hamstring" mushaklar): m. biceps femoris, m. semitendinosus, m. semimembranosus.
3. **Boldir mushaklari (*Mm. cruris*):**
   * Oldingi guruh: m. tibialis anterior.
   * Orqa guruh: m. triceps surae (m. gastrocnemius va m. soleus — Axill payi orqali tovon do'mbog'iga yopishadi).
4. **Oyoq topografiyasi:** Foramen suprapiriforme va infrapiriforme, Trigonum femorale (Skorpa uchburchagi), Canalis femoralis (son kanali), Canalis cruropopliteus (Gruber kanali), Fossa poplitea (taqim chuqurchasi).

---

### 1. CHANOQ TOPOGRAFIYASI: NOKSIMON MUSHAK TESHIKLARI
Katta quymich teshigidan *m. piriformis* o'tib, uni 2 ta teshikka ajratadi:
* **Foramen suprapiriforme (Nok usti teshigi):** *A., v. et n. gluteus superior* o'tadi.
* **Foramen infrapiriforme (Nok osti teshigi):** Inson tanasidagi eng yirik nerv — **Nervus ischiadicus (quymich nervi)**, shuningdek *n. gluteus inferior*, *n. pudendus*, *a. et v. pudenda interna* o'tadi.

---

### 2. SON KANALI (*CANALIS FEMORALIS*) VA SON UCHBURCHAGI
* **Trigonum femorale (Skorpa uchburchagi):** Yuqoridan *lig. inguinale*, lateral tomondan *m. sartorius*, medial tomondan *m. adductor longus* bilan chegaralangan. Ichida **V-A-N dastasi (medialdan lateralga: Vena femoralis, Arteria femoralis, Nervus femoralis)** yotadi.
* **Canalis femoralis (Son kanali):** Normada mavjud emas! Faqat son churrasi chiqqandagina hosil bo'ladi.
  * Uzunligi 1–2 sm.
  * **Chuqur halqasi (Anulus femoralis):** Tomirlar bo'shlig'ining medial burchagida joylashgan. Chegaralari: oldindan chov boylami, orqadan qov suyagi ustligi, lateral tomondan *v. femoralis*, medial tomondan lakunar boylam (*lig. lacunare*).
  * **Yuzaki halqasi:** Keng fastsiyadagi *Hiatus saphenus* (oval chuqurcha).
* **Fossa poplitea (Taqim chuqurchasi):** Romb shaklida bo'lib, chuqurlikdagi elementlar yuzakidan chuqurga qarab **N-E-V-A** qoidasi bo'yicha yotadi: Nervus tibialis, Vena poplitea, Arteria poplitea.`,
      ru: `## Мышцы таза, бедра, голени и стопы. Бедренный канал и сосудисто-нервные пучки.`,
      en: `## Muscles of the lower limb. Femoral triangle, popliteal fossa, and biomechanics.`
    },
    defaultModelId: "leg-muscles",
    latinTerms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 13).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_1_GLOSSARY_TERMS.filter(t => t.topicOrder === 13)
  }
]);
