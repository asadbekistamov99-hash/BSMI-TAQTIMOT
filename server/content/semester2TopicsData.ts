import { Topic } from '../../src/types.js';
import { SEMESTER_2_GLOSSARY_TERMS } from '../../src/data/semester2GlossaryTerms.js';
import { enrichTopics } from './enrichTopics.js';

export const SEMESTER_2_DETAILED_TOPICS: Topic[] = enrichTopics([
  // 1-mavzu
  {
    id: "sem_2_top_1",
    semester: 2,
    order: 1,
    title: {
      uz: "Og’iz bo’shlig’i, devorlari, og’iz dahlizi. Tishlar. Doimiy tishlar. Tishlarning rentgen anatomiyasi. Prikus. Tishlarning anatomik va klinik formulasi. Til. Qattiq tanglay. Yumshoq tanglay. Halqum. Pirogov xalqasi. Qizilo’ngach.",
      ru: "Тема 1: Полость рта. Зубы. Язык. Нёбо. Глотка. Пищевод",
      en: "Topic 1: Oral Cavity. Teeth. Tongue. Palate. Pharynx. Esophagus"
    },
    theory: {
      uz: `## 👄 Ovqat Hazm Qilish Tizimining Boshlang'ich Bo'limi (*Systema digestorium*)

---

### 📌 MAVZU REJASI
1. **Og'iz bo'shlig'i (*Cavitas oris*):** Og'iz dahlizi (*vestibulum oris*) va xususiy og'iz bo'shlig'i (*cavitas oris propria*).
2. **Tishlar (*Dentes*):** Anatomik tuzilishi (toj, bo'yin, ildiz, pulpa, dentin, emal), tish formulasi (sut va doimiy tishlar).
3. **Til (*Lingua / Glossa*):** Qismlari, so'rg'ichlari (papillae filiformes, fungiformes, vallatae, foliatae), tushunish va ta'm innervatsiyasi.
4. **Tanglay (*Palatum*):** Qattiq tanglay va yumshoq tanglay (tanglay pardasi va tili, murtaklar).
5. **Halqum (*Pharynx*):** 3 bo'limi (pars nasalis, oralis, laryngea), Pirogov-Valdeyer limfoepitelial halqasi.
6. **Qizilo'ngach (*Oesophagus*):** Skeletotopiyasi (C6–Th11), 3 qismi (bo'yin, ko'krak, qorin), 3 ta anatomik va 2 ta fiziologik toraymalari.

---

### 1. OG'IZ BO'SHLIG'I VA TISHLAR (*DENTES*)
Og'iz bo'shlig'i milklar va tish qatorlari orqali 2 qismga ajraladi:
* **Vestibulum oris (Og'iz dahlizi):** Lablar va lunjlarning ichki shilliq qavati hamda tishlar va milklar orasidagi yoriq.
* **Cavitas oris propria (Xususiy og'iz bo'shlig'i):** Yuqoridan tanglay, pastdan og'iz diafragmasi (*m. mylohyoideus*), old va yon tomondan tishlar bilan chegaralangan.
* **Tish formulasi (doimiy 32 ta tish):**
  * Har bir jag'ning yarmi uchun: **2.1.2.3** (2 ta kurak — *incisivi*, 1 ta qoziq — *caninus*, 2 ta kichik oziq — *premolares*, 3 ta katta oziq — *molares*).
  * Sut tishlari (20 ta): **2.1.0.2** (premolarlar bo'lmaydi).

---

### 2. TIL (*LINGUA*) VA TA'M SEZGISI
* **Qismlari:** Uchi (*apex*), tanasi (*corpus*), ildizi (*radix*) va orqasi (*dorsum linguae*). Orqa yuzasida chegara egati (*sulcus terminalis*) va ko'r teshik (*foramen caecum*) mavjud.
* **Til so'rg'ichlari:**
  * Ip-simon (*papillae filiformes*): eng ko'p, umumiy sezgi (taktil, og'riq, harorat). Ta'm piyozchalari yo'q!
  * Qo'ziqorinsimon (*papillae fungiformes*): til uchida va yonida (shirin, sho'r).
  * Novsimon (*papillae vallatae*): sulcus terminalis bo'ylab 7–12 ta, achchiq ta'm.
  * Yaproqsimon (*papillae foliatae*): tilning yon qirralarida, nordon ta'm.
* **Innervatsiyasi:**
  * Harakatlantiruvchi: **N. hypoglossus (XII juft)**.
  * Oldingi 2/3 ta'm sezgisi: **Chorda tympani (VII nervdan)**.
  * Orqa 1/3 qismi umumiy va ta'm sezgisi: **N. glossopharyngeus (IX juft)**.

---

### 3. HALQUM VA PIROGOV-VALDEYER HALQASI
Halqum kalla asosidan VI bo'yin umurtqasigacha cho'zilgan nay:
* **Limfoepitelial halqa (Pirogov-Valdeyer halqasi, 6 ta murtak):**
  1. *Tonsilla pharyngealis (adenoidea)* — tomoq murtagi (toq).
  2. *Tonsilla lingualis* — til murtagi (toq).
  3. *Tonsillae palatinae* — tanglay murtaklari (juft, eng yirik).
  4. *Tonsillae tubariae* — nay murtaklari (juft, Yevstaxiy nayi teshigi atrofida).

---

### 4. QIZILO'NGACH (*OESOPHAGUS*)
Uzunligi 25–30 sm. **3 ta anatomik toraymasi bor:**
1. *Faringeal torayma:* C6 sathida, halqumning qizilo'ngachga o'tish joyida (diametri ~14 mm).
2. *Bronxial torayma:* Th4–Th5 sathida, chap bosh bronx va aorta yoyi bilan kesishgan joyda.
3. *Diafragmal torayma:* Th10 sathida, diafragmaning *hiatus oesophageus* teshigidan o'tish joyida.`,
      ru: `## Полость рта, зубы, язык, глотка и пищевод. Лимфоидное кольцо Пирогова-Вальдейера.`,
      en: `## Oral cavity, teeth, tongue, pharynx, and esophagus. Waldeyer's tonsillar ring.`
    },
    defaultModelId: "pharynx-floor-of-mouth",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 1).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 1)
  },

  // 2-mavzu
  {
    id: "sem_2_top_2",
    semester: 2,
    order: 2,
    title: {
      uz: "Qorin bo’shlig’idagi a’zolarning umumiy ko’rinishi. Me’da. Ingichka va yo’g’on ichak Jigar. Me’da osti bezi. Taloq.O’t pufagi va o’t yo’llari.",
      ru: "Тема 2: Органы брюшной полости: желудок, кишечник, печень, желчный пузырь, поджелудочная железа",
      en: "Topic 2: Abdominal Organs: Stomach, Intestines, Liver, Gallbladder, Pancreas"
    },
    theory: {
      uz: `## 🥘 Qorin Bo'shlig'i Hazm A'zolari (*Organa cavitatis abdominis*)

---

### 📌 MAVZU REJASI
1. **Oshqozon (*Gaster / Ventriculus*):** Qismlari (pars cardiaca, fundus, corpus, pars pylorica), devor qavatlari, sfinkterlari.
2. **Ingichka ichak (*Intestinum tenue*):** O'n ikki barmoqli ichak (*Duodenum*), och ichak (*Jejunum*), yonbosh ichak (*Ileum*).
3. **Yo'g'on ichak (*Intestinum crassum*):** Farqlovchi 3 belgisi (teniae, haustrae, appendices omentales), Baugin qopqog'i, appendiks.
4. **Jigar (*Hepar*):** Yuzalari, bo'laklari (lobus dexter, sinister, quadratus, caudatus), jigar darvozasi (*porta hepatis*), segmentar tuzilishi (Kino bo'yicha 8 segment).
5. **O't pufagi va o't yo'llari (*Vesica biliaris et ductus biliares*):** Umumiy o't yo'li (*ductus choledochus*), Fater so'rg'ichi va Oddi sfinkteri.
6. **Oshqozon osti bezi (*Pancreas*):** Boshi, tanasi, dumi, ekzokrin va endokrin (Langergans orolchalari) qismlari.

---

### 1. OSHQOZON (*GASTER*)
* **Skeletotopiyasi:** Kirish qismi (Cardia) — Th11 umurtqa chapida; Chiqish qismi (Pylorus) — L1 umurtqa o'ngida; Tubi — V qovurg'a oraliq chap o'rta o'mrov chizig'ida.
* **Tuzilishi:** Kichik egrilik (*curvatura minor*) va katta egrilik (*curvatura major*). Devori: shilliq, shilliq osti, 3 qavatli mushak (bo'ylama, aylanma, qiyshiq) va seroz qavat.
* Pilorik sfinkter (*m. sphincter pylori*) ozuqa bo'tqasining (ximus) 12 barmoq ichakka o'tishini boshqaradi.

---

### 2. JIGAR (*HEPAR*) VA O'T YO'LLARI
Odam organizmidagi eng katta parenximatoz bez (vazni ~1.5 kg).
* **Porta hepatis (Jigar darvozasi):** Jigar visseral yuzasidagi ko'ndalang egat. Bu yerga **D-V-A** qoidasi bo'yicha elementlar kiradi/chiqadi:
  * O'ngda: **Ductus hepaticus communis** (umumiy jigar yo'li).
  * O'rtada/orqada: **Vena portae** (darvoza venasi).
  * Chapda: **Arteria hepatica propria** (xususiy jigar arteriyasi).
* **O't yo'llari tizimi:**
  * *Ductus hepaticus dexter et sinister* birlashib -> *Ductus hepaticus communis* hosil qiladi.
  * Unga o't pufagi yo'li (*Ductus cysticus*) qo'shilib -> **Ductus choledochus (umumiy o't yo'li)**ni hosil qiladi.
  * Ductus choledochus oshqozon osti bezi bosh yo'li (*ductus pancreaticus*) bilan qo'shilib, 12 barmoq ichakning pastga tushuvchi qismidagi **Papilla duodeni major (Katta Fater so'rg'ichi)**ga ochiladi. Ochilish teshigi **Oddi sfinkteri** bilan o'ralgan.

---

### 3. INGICHKA VA YO'G'ON ICHAK FARQI
Yo'g'on ichak ingichka ichakdan quyidagi **3 ta anatomik xususiyati** bilan yaqqol ajraladi:
1. **Teniae coli:** Bo'ylama mushak qavati 3 ta lenta (erkin, tutqich va charvi lentasi) shaklida yig'ilgan.
2. **Haustrae coli:** Bo'rtiqsimon xaltachalar.
3. **Appendices omentales (epiploicae):** Seroz parda bilan qoplangan yog'li o'simtalar.`,
      ru: `## Органы брюшной полости. Желудок, кишечник, печень, желчные пути, поджелудочная железа.`,
      en: `## Abdominal organs. Stomach, intestines, liver, biliary tree, and pancreas.`
    },
    defaultModelId: "digestive-system",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 2).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 2)
  },

  // 3-mavzu
  {
    id: "sem_2_top_3",
    semester: 2,
    order: 3,
    title: {
      uz: "Qorin parda. Qorin bo’shlig’ining topografiyasi.",
      ru: "Тема 3: Брюшина и топография брюшной полости. Сальники, сумки, синусы и карманы",
      en: "Topic 3: Peritoneum and Peritoneal Cavity Topography. Bursae, Spaces, Recesses"
    },
    theory: {
      uz: `## 🛡️ Qorin Pardasi Topografiyasi (*Peritoneum et Cavitas peritonealis*)

---

### 📌 MAVZU REJASI
1. **Qorin pardasi tuzilishi:** Parietal va visseral varaqlar, intraperitoneal, mezoperitoneal va ekstraperitoneal yotish turlari.
2. **Katta va kichik charvi (*Omentum majus et minus*):** Hosil bo'lishi, boylamlari.
3. **Qorin parda bo'shlig'i qavatlari:**
   * Yuqori qavat: Jigar xaltasi (*bursa hepatica*), oshqozon oldi xaltasi (*bursa pregastrica*), charvi xaltasi (*bursa omentalis*).
   * O'rta qavat: O'ng va chap tutqich sinusi (*sinus mesentericus dexter et sinister*), yon ariqlar.
   * Pastki qavat (chanoq bo'shlig'i): Duglas bo'shlig'i (*excavatio rectouterina*), qov-pufak chuqurchasi.
4. **Charvi teshigi (*Foramen omentale / Winslowi*):** Chegaralari va klinik ahamiyati.

---

### 1. A'ZOLARNING QORIN PARDASIGA NISBATAN YOTISHI
* **Intraperitoneal (hamma tomondan qoplangan):** Oshqozon, och va yonbosh ichaklar, ko'r ichak va appendiks, ko'ndalang chambar va sigmasimon ichak, taloq.
* **Mezoperitoneal (3 tomondan qoplangan):** Jigar, ko'tariluvchi va tushuvchi chambar ichaklar, to'g'ri ichakning yuqori 1/3 qismi, to'lgan qovuq.
* **Retroperitoneal / Ekstraperitoneal (orqada yotgan, 1 tomondan):** Buyraklar, buyrak usti bezlari, siydik naylari, oshqozon osti bezi, o'n ikki barmoqli ichakning ko'p qismi, qorin aortasi va pastki kovak vena.

---

### 2. CHARVI XALTASI (*BURSA OMENTALIS*) VA VINSLOV TESHIGI
Qorin parda bo'shlig'ining eng chuqur va berk xaltasi oshqozon va kichik charvi orqasida joylashgan.
* **Foramen omentale (Winslowi teshigi):** Charvi xaltasining umumiy qorin parda bo'shlig'i bilan yagona aloqa yo'li!
  * **Oldindan:** *Ligamentum hepatoduodenale* (ichida o't yo'li, darvoza venasi va jigar arteriyasi — D-V-A o'tadi). Xirurgiyada jigar qon ketishini to'xtatish uchun shu boylam qisiladi (Pringl manevri).
  * **Orqadan:** *Ligamentum hepatorenale* va pastki kovak vena ustidagi qorin pardasi.
  * **Yuqoridan:** Jigarning dumli bo'lagi (*lobus caudatus*).
  * **Pastdan:** O'n ikki barmoqli ichakning yuqori gorizontal qismi.

---

### 3. DUGLAS BO'SHLIG'I (*EXCAVATIO RECTOUTERINA*)
Ayollarda to'g'ri ichak va bachadon orasidagi qorin pardasining eng chuqur pastki cho'ntagi.
* Qorin bo'shlig'iga qon, yiring yoki ekssudat to'planganda u gravitatsiya kuchi bilan Duglas bo'shlig'iga oqib tushadi. Ginekologiyada qin orqa gumbazi orqali punksiya (*kuldotsentez*) qilinadi.`,
      ru: `## Топография брюшины. Сальники, сумки, синусы и углубления. Винслово отверстие.`,
      en: `## Topography of the Peritoneum. Omenta, bursae, recesses, and Douglas pouch.`
    },
    defaultModelId: "abdomen-topography-umcg",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 3).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 3)
  },

  // 4-mavzu
  {
    id: "sem_2_top_4",
    semester: 2,
    order: 4,
    title: {
      uz: "Burun bo’shlig’i. Hiqildoq. Traxeya. Bronxlar. O’pka. Plevra. Ko’ks oralig’i.",
      ru: "Тема 4: Дыхательная система: нос, гортань, трахея, бронхи, легкие, плевра",
      en: "Topic 4: Respiratory System: Nose, Larynx, Trachea, Bronchi, Lungs, Pleura"
    },
    theory: {
      uz: `## 🫁 Nafas Olish Tizimi (*Systema respiratorium*)

---

### 📌 MAVZU REJASI
1. **Hiqildoq (*Larynx*):** Tog'aylari (juft va toq), bo'g'imlari, ovoz apparati (glottis, plica vocalis).
2. **Traxeya va Bronxial daraxt (*Arbor bronchialis*):** Tog'ay yarim halqalari, karina, bosh bronxlar tafovuti (o'ng va chap).
3. **O'pkalar (*Pulmones*):** Bo'laklari, segmentlari (o'ngda 10 ta, chapda 10 ta), o'pka darvozasi (*hilum pulmonis*) topografiyasi.
4. **Alveolyar daraxt (Atsinus):** Gazlar almashinuvi sodir bo'ladigan anatomik-funksional birlik.
5. **Plevra va Plevra sinuslari (*Sinus pleurae*):** Parietal va visseral plevra, qovurg'a-diafragma sinusi, plevra punksiyasi.

---

### 1. HIQILDOQ TOG'AYLARI VA OVOZ BOYLAMLARI
* **Toq tog'aylar:** Qalqonsimon (*cartilago thyroidea* — erkaklarda tomoq olmasi / Adam olmasi), uzuksimon (*cartilago cricoidea* — asosi), hiqildoq usti tog'ayi (*epiglottis* — yutinganda kirishni yopadi).
* **Juft tog'aylar:** Cho'michsimon (*cartilago arytenoidea* — ovoz o'simtasi bor), shoxsimon (*cartilago corniculata*), ponasimon (*cartilago cuneiformis*).
* **Ovoz apparati:** Cho'michsimon tog'ayning *processus vocalis*i bilan qalqonsimon tog'ay ichki yuzasi orasida **Plica vocalis (ovoz burmasi)** tortilgan. Ular orasidagi tirqish — *Rima glottidis*.
* **Innervatsiya:** Vagus nervining (X juft) tarmoqlari: *n. laryngeus superior* va **n. laryngeus recurrens (qaytuvchi hiqildoq nervi)**. Qalqonsimon bez operatsiyasida qaytuvchi nerv zararlansa, ovoz xirillashi yoki yo'qolishi yuz beradi.

---

### 2. O'NG VA CHAP BOSHI BRONXLAR FARQI
* **Bronchus principalis dexter (O'ng bosh bronx):** Kengroq, qisqaroq (2.5–3 sm) va deyarli vertikal yo'nalgan (traxeyaning davomi kabi). Shuning uchun bolalarda nafas yo'liga tushgan yod jismlar 80% hollarda o'ng bronxga tushadi!
* **Bronchus principalis sinister (Chap bosh bronx):** Ingichkaroq, uzunroq (4–5 sm) va gorizontallashgan.

---

### 3. O'PKA DARVOZASI (*HILUM PULMONIS*) TOPOGRAFIYASI
O'pka ildizidagi tomirlar va bronxlar joylashuvi:
* **O'ng o'pka darvozasida (yuqoridan pastga):** **B-A-V**
  * **B**ronx (*Bronchus principalis dexter*) — eng yuqorida.
  * **A**rteriya (*Arteria pulmonalis*) — o'rtada.
  * **V**ena (*Venae pulmonales*) — eng pastda.
* **Chap o'pka darvozasida (yuqoridan pastga):** **A-B-V**
  * **A**rteriya (*Arteria pulmonalis*) — eng yuqorida.
  * **B**ronx (*Bronchus principalis sinister*) — o'rtada.
  * **V**ena (*Venae pulmonales*) — eng pastda.

---

### 4. PLEVRAL PUNKSIYA QOIDASI
Plevra bo'shlig'ida suyuqlik to'planganda eng pastki chuqur cho'ntak — **Sinus costodiaphragmaticus**ga yig'iladi. Punksiyada qovurg'a ostidagi tomir-nerv tutamiga (V-A-N) ziyon yetkazmaslik uchun igna **qovurg'aning yuqori qirrasi ustidan** kiritiladi (odatda 7 yoki 8-qovurg'alar oralig'i bo'yicha orqa qo'ltiq chizig'ida).`,
      ru: `## Дыхательная система. Гортань, трахея, бронхи, топография ворот легких, плевра.`,
      en: `## Respiratory system. Larynx, tracheobronchial tree, hilum of lung, pleural sinuses.`
    },
    defaultModelId: "lungs-neshallads",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 4).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 4)
  },

  // 5-mavzu
  {
    id: "sem_2_top_5",
    semester: 2,
    order: 5,
    title: {
      uz: "Qalqonsimon, qalqonoldi, ayrisimon bezlar,buyrak usti bezi. Buyrak. Siydik yo’li. Siydik pufagi. Siydik chiqaruv kanali.",
      ru: "Тема 5: Эндокринная система: щитовидная, паращитовидные, надпочечники, гипофиз",
      en: "Topic 5: Endocrine System: Thyroid, Parathyroid, Adrenal Glands, Pituitary"
    },
    theory: {
      uz: `## 🧬 Ichki Sekretsiya Bezlari (*Glandulae endocrinae*)

---

### 📌 MAVZU REJASI
1. **Gipofiz (*Hypophysis / Glandula pituitaria*):** Adenogipofiz va neyrogipofiz, turk egari sohasidagi topografiyasi, gipotalamus bilan bog'liqligi.
2. **Qalqonsimon bez (*Glandula thyroidea*):** Bo'laklari, bo'yinbog'i (*isthmus*), xususiy kapsulasi va fastsial qini, tiroksin (T4), triyodtironin (T3), kalsitonin.
3. **Qalqonoldi bezlari (*Glandulae parathyroideae*):** 4 ta mayda bez, paratgormon, kalsiy-fosfor gomeostazi.
4. **Buyrak usti bezlari (*Glandula suprarenalis*):** Po'stloq modda (zona glomerulosa, fasciculata, reticularis) va mag'iz modda (adrenalin, noradrenalin).
5. **Epifiz (*Glandula pinealis*):** Melatonin, sirkad ritmlar.

---

### 1. GIPOFIZ (*HYPOPHYSIS*)
Kalla asosi ponasimon suyagining turk egari chuqurchasida (*fossa hypophysialis*) yotadi:
* **Adenohypophysis (Oldingi bo'lak):** Epitelial to'qima bo'lib, trop gormonlar ishlab chiqaradi: STH (somatotrop), ACTH (adrenokortikotrop), TSH (tireotrop), FSH, LH, Prolaktin.
* **Neurohypophysis (Orqa bo'lak):** Gipotalamusning supraoptik va paraventrikulyar yadrolaridan tushgan aksonlar terminali bo'lib, **Oksitotsin** va **Vazopressin (ADH)** qonga ajraladi.
* **Klinik sindrom:** Gipofiz adenomasi kattalashganda uning ustida yotgan *Chiasma opticum*ni ezib qo'yadi va **Bitemporal gemianopsiya** (ikkala ko'zning chakka tomondan ko'rmay qolishi) yuzaga keladi.

---

### 2. QALQONSIMON BEZ (*GLANDULA THYROIDEA*)
Traxeyaning oldingi va yon yuzalarida C5–Th1 sathida yotadi:
* **Tuzilishi:** O'ng va chap bo'laklar hamda ularni birlashtiruvchi **Isthmus**dan iborat. Ba'zan yuqoriga yo'nalgan piramidasimon bo'lak (*lobus pyramidalis*) ham uchraydi.
* **Qon bilan ta'minlanishi:** Bo'yindagi eng kuchli qonlanuvchi a'zolardan biri:
  * *A. thyroidea superior* (tashqi uyqu arteriyasidan).
  * *A. thyroidea inferior* (o'mrov osti arteriyasining qalqon-bo'yin poyasidan).

---

### 3. BUYRAK USTI BEZI (*GLANDULA SUPRARENALIS*)
Har bir buyrakning yuqori qutbida yotadi (Th11–L1). 2 xil embriologik manbadan rivojlanadi:
* **Cortex (Po'stloq modda, 80%):**
  1. *Zona glomerulosa (Koptokchasimon zona):* **Mineralokortikoidlar** (Aldosteron — natriyni saqlab, kaliyni chiqaradi).
  2. *Zona fasciculata (Dastasimon zona):* **Glyukokortikoidlar** (Kortizol — stress gormoni, yallig'lanishga qarshi).
  3. *Zona reticularis (To'rsimon zona):* **Androgenlar** (Jinsiy steroidlar).
  * *Mnemonika:* **GFR** -> **Salt, Sugar, Sex** (Tuz, Shakar, Jins).
* **Medulla (Mag'iz modda, 20%):** Xromaffin hujayralar bo'lib, simpatik nerv tizimining bevosita davomi sifatida qonga **Adrenalin (80%)** va **Noradrenalin (20%)** chiqaradi.`,
      ru: `## Эндокринная система. Гипофиз, щитовидная железа, надпочечники.`,
      en: `## Endocrine glands. Pituitary, thyroid, parathyroid, and adrenal glands.`
    },
    defaultModelId: "thyroid-shapeshiftingblob",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 5).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 5)
  },

  // 6-mavzu
  {
    id: "sem_2_top_6",
    semester: 2,
    order: 6,
    title: {
      uz: "Ayollar jinsiy a’zolari.Sut bezi.",
      ru: "Тема 6: Мочевыделительная система: почки, мочеточники, мочевой пузырь, уретра",
      en: "Topic 6: Urinary System: Kidneys, Ureters, Urinary Bladder, Urethra"
    },
    theory: {
      uz: `## 🫘 Siydik Tizimi (*Systema urinarium*)

---

### 📌 MAVZU REJASI
1. **Buyrak (*Ren / Nephros*):** Skeletotopiyasi (Th12–L3), holati, qobiqlari (fibroz, yog' kapsulasi, Gerota fastsiyasi).
2. **Buyrak ichki tuzilishi:** Po'stloq modda (*cortex renalis*), mag'iz modda (*medulla renalis*), piramidalar, Bertin ustunlari.
3. **Nefron:** Anatomik-funksional birlik (Malpigi tanachasi, koptokcha, Genle halqasi, yig'uvchi naycha).
4. **Siydik yo'li (*Ureter*):** Qismlari (pars abdominalis, pelvica, intramuralis), 3 ta anatomik toraymasi.
5. **Siydik pufagi (*Vesica urinaria*):** Cho'qqisi, tanasi, tubi, Lieutaud uchburchagi (*trigonum vesicae*).

---

### 1. BUYRAK TOPOGRAFIYASI VA QOBLARI
* **Joylashuvi:** Qorin parda orqasida (retroperitoneal), umurtqa pog'onasining ikkala tomonida. Jigar bosib turgani sababli **o'ng buyrak chap buyrakka nisbatan 1.5–2 sm pastroqda** yotadi (o'ngi Th12–L3, chapi Th11–L2).
* **Buyrak fiksatsiya apparati (qobiqlari):**
  1. *Capsula fibrosa:* Ichki zich biriktiruvchi to'qimali parda.
  2. *Capsula adiposa:* Buyrak atrofidagi qalin yog' qoplami (buyrakni sovuqdan va mexanik zarbalardan asraydi). Tez ozganda buyrak tushishi (*nefroptoz*) yuzaga keladi.
  3. *Fascia renalis (Gerota fastsiyasi):* Oldingi va orqa varaqlari bor.
* **Hilum renale (Buyrak darvozasi):** Elementlar olddan orqaga qarab **V-A-U** qoidasi bo'yicha yotadi:
  * **V**ena renalis (eng oldinda).
  * **A**rteria renalis (o'rtada).
  * **U**reter / Pelvis renalis (eng orqada).

---

### 2. SIYDIK NAYINING 3 TA TORAYMASI (*URETER*)
Siydik tosh kasalligida (urolitiaz) toshlar tiqilib qoladigan 3 ta muhim torayma mavjud:
1. **Birinchi torayma:** Buyrak jomi (*pelvis renalis*)ning siydik nayiga o'tish joyida.
2. **Ikkinchi torayma:** Kichik chanoqqa kirishda umumiy yonbosh tomirlari (*vasa iliaca*) bilan kesishgan joyda.
3. **Uchinchi torayma (eng tor qismi):** Siydik nayining pufak devoridan qiyshiq o'tuvchi intramural qismida (*pars intramuralis*).

---

### 3. SIYDIK PUFAGI (*VESICA URINARIA*)
* **Trigonum vesicae (Lieutaud uchburchagi):** Siydik pufagi tubining shilliq qavatida joylashgan uchburchak maydoncha.
  * Bu yerda **shilliq osti qavati yo'qligi sababli burmalar hosil bo'lmaydi**, silliq turadi.
  * Yuqori burchaklarida ikkita siydik nayi teshiklari (*ostium ureteris*), pastki uchida esa ichki siydik chiqaruv teshigi (*ostium urethrae internum*) joylashgan.`,
      ru: `## Мочевыделительная система. Почки, нефрон, ворота почек, мочеточники и мочевой пузырь.`,
      en: `## Urinary system. Kidneys, nephron structure, ureteral constrictions, urinary bladder.`
    },
    defaultModelId: "urinary-system",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 6).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 6)
  },

  // 7-mavzu
  {
    id: "sem_2_top_7",
    semester: 2,
    order: 7,
    title: {
      uz: "Erkaklar jinsiy a’zolari. Oraliq.",
      ru: "Тема 7: Женская половая система. Матка, яичники, маточные трубы. Молочная железа",
      en: "Topic 7: Female Reproductive System: Ovaries, Uterine Tubes, Uterus, Vagina, Breast"
    },
    theory: {
      uz: `## 🌸 Ayollar Jinsiy A'zolari (*Systema genitalium femininum*)

---

### 📌 MAVZU REJASI
1. **Tuxumdon (*Ovarium*):** Po'stloq va mag'iz modda, follikulogenez, sariq tana, boylamlari.
2. **Bachadon nayi (*Tuba uterina / Salpinx*):** Qismlari (infundibulum, ampulla, isthmus, pars uterina), fimbriyalar, urug'lanish joyi.
3. **Bachadon (*Uterus / Metra*):** Qismlari (tubi, tanasi, bo'yinchasi), normal holati (Anteversio-anteflexio), devor qavatlari (endometriy, miometriy, perimetriy), boylamlari.
4. **Qin (*Vagina / Colpos*):** Qismlari, gumbazlari (fornix vaginae), qizlik pardasi (*hymen*).
5. **Sut bezi (*Mamma*):** Bo'laklari, Kuper boylamlari, sut yo'llari va ampulalari, limfa oqimi.

---

### 1. BACHADON NAYI (*TUBA UTERINA*)
Uzunligi 10–12 sm bo'lgan juft nay:
1. **Infundibulum:** Voronkasimon kengaygan uchi bo'lib, chetlarida fimbriyalar (*fimbriae tubae*) bor. Ulardan biri tuxumdon bilan tutashgan (*fimbria ovarica*).
2. **Ampulla tubae uterinae:** Nayning eng uzun va keng qismi. **Tuxum hujayraning spermatozoid bilan urug'lanishi aynan shu ampulla sohasida yuz beradi!**
3. **Isthmus:** Toraygan bo'yinbog' qismi.
4. **Pars uterina:** Bachadon devori ichidagi intramural qism.
* *Klinika:* Nay torayganda urug'langan zigota bachadonga tusha olmay, nay devoriga yopishib qolishi — **Nay homiladorligi (Graviditas tubaria)** yuzaga keladi.

---

### 2. BACHADON (*UTERUS*) VA UNING HOLATI
* **Oddiy anatomik holati:** **Anteversio-anteflexio**:
  * *Anteversio:* Bachadon butun tanasi bilan oldinga qarab yotadi (qovuq ustiga egilgan).
  * *Anteflexio:* Bachadon tanasi bilan bo'yinchasi orasida oldinga qaragan ochiq burchak (120–140°) hosil bo'ladi.
* **Bachadon boylamlari:**
  * *Ligamentum latum uteri (Keng boylam):* Qorin pardasining ikki qavatli dublikaturasi.
  * *Ligamentum teres uteri (Yumaloq boylam):* Chov kanali orqali katta jinsiy lablarga boradi.
  * *Ligamentum cardinale (Makenrodt boylami):* Bachadon bo'ynini chanoq devoriga fiksatsiya qiluvchi asosiy ushlab turuvchi boylam.`,
      ru: `## Женская половая система. Матка, яичники, маточные трубы и топография малого таза.`,
      en: `## Female reproductive system. Uterus, ovaries, fallopian tubes, and ligaments.`
    },
    defaultModelId: "uterus-vagina-adnexia",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 7).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 7)
  },

  // 8-mavzu
  {
    id: "sem_2_top_8",
    semester: 2,
    order: 8,
    title: {
      uz: "Yurak. Qon aylanish doirasi. Aorta . Umumiy uyqu arteriyasi . Ichki uyqu arteriyasi. Tashqi uyqu arteriyasi Yuz- jag’ sohasining qon bilan ta’minlanishi.",
      ru: "Тема 8: Мужская половая система: яички, придатки, семявыносящий проток, простата",
      en: "Topic 8: Male Reproductive System: Testes, Epididymis, Ductus Deferens, Prostate"
    },
    theory: {
      uz: `## ♂️ Erkaklar Jinsiy A'zolari (*Systema genitalium masculinum*)

---

### 📌 MAVZU REJASI
1. **Moyak (*Testis / Orchis*):** Qismlari, tunica albuginea, bo'lakchalari, buralma urug' naychalari (spermatogenez), Sertoli va Leydig hujayralari.
2. **Moyak ortig'i (*Epididymis*):** Boshi, tanasi, dumi, spermatozoidlarning yetilishi.
3. **Urug' olib ketuvchi yo'l (*Ductus deferens*):** Qismlari, ampulasi, urug' otuvchi yo'l (*ductus ejaculatorius*).
4. **Urug' tizimchasi (*Funiculus spermaticus*):** Tarkibi, moyak qobiqlari (7 qavat).
5. **Prostata bezi (*Prostata*):** Asosi, uchi, bo'laklari, siydik chiqaruv kanalini o'rashi.
6. **Urug' pufakchalari (*Vesiculae seminales*) va Kuper bezlari (*Glandulae bulbourethrales*).

---

### 1. MOYAKNING 7 QAVATLI QOBIQLARI
Moyak qorin bo'shlig'idan yorg'oqqa tushayotganda qorin devorining barcha qatlamlarini o'zi bilan birga tortib tushadi:
1. **Cutis** — Yorg'oq terisi.
2. **Tunica dartos** — Go'shtdor parda (teri osti yog'i o'rnida, termoregulyatsiyani ta'minlaydi).
3. **Fascia spermatica externa** — Qorin tashqi qiya mushak aponevrozidan hosil bo'ladi.
4. **Fascia cremasterica** — Ichki qiya va ko'ndalang mushaklar fastsiyasidan.
5. **Musculus cremaster** — Moyakni ko'taruvchi mushak.
6. **Fascia spermatica interna** — Fascia transversalis (qorin ko'ndalang fastsiyasi)dan.
7. **Tunica vaginalis testis** — Qorin pardasi hosilasi (parietal va visseral varaqlar, orasida bo'shliq bor). Bo'shliqda suyuqlik to'planishi — **Gidrotsele (Moyak istisqosi)** deyiladi.

---

### 2. PROSTATA BEZI (*PROSTATA*)
Kichik chanoqda siydik pufagining ostida joylashgan muskulli-bezli a'zo:
* O'rtasidan siydik chiqaruv nayining prostata qismi (*pars prostatica urethrae*) o'tadi.
* **Klinik ahamiyati:** Yoshi kattalarda bez to'qimasining giperplaziyasi (adenoma) siydik nayini siqib qo'yadi va siyish qiyinlashadi. U orqa tomondan to'g'ri ichakka yondoshganligi sababli to'g'ri ichak orqali barmoq bilan oson paypaslanadi.`,
      ru: `## Мужская половая система. Яички, семенной канатик, предстательная железа.`,
      en: `## Male reproductive system. Testes, spermatic cord, and prostate gland.`
    },
    defaultModelId: "male-genital-system-ahmed",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 8).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 8)
  },

  // 9-mavzu
  {
    id: "sem_2_top_9",
    semester: 2,
    order: 9,
    title: {
      uz: "O’mrov osti arteriyasi . Qo’l arteriyalari.",
      ru: "Тема 9: Сердце. Круги кровообращения. Аорта. Сонные артерии",
      en: "Topic 9: Heart. Circulatory Loops. Aorta. Carotid Arteries"
    },
    theory: {
      uz: `## ❤️ Yurak va Qon Aylanish Doiralari (*Cor et Circulatio sanguinis*)

---

### 📌 MAVZU REJASI
1. **Yurak kamerasi va klapanlari:** O'ng va chap bo'lmachalar, o'ng va chap qorinchalar. Trikuspidal, mitral, aortal va o'pka poyasi klapanlari.
2. **Katta va kichik qon aylanish doiralari:** Boshlanishi, tugashi, vazifasi.
3. **Yurakning o'tkazuvchi tizimi:** SA tugun (Keys-Flak — ritm yetakchisi), AV tugun (Ashoff-Tavara), Gis tutami va Purkinye tolalari.
4. **Yurak devori qavatlari:** Endokard, miokard, epikard va perikard bo'shlig'i.
5. **Aorta va uning bo'limlari:** Ko'tariluvchi aorta, aorta yoyi (*arcus aortae*), tarmoqlari (truncus brachiocephalicus, a. carotis communis sinistra, a. subclavia sinistra).
6. **Umumiy va ichki/tashqi uyqu arteriyalari (*Aa. carotides*):** Karotid sinus va glomus, Willis aylanasi.

---

### 1. QON AYLANISH DOIRALARI
* **Katta qon aylanish doirasi (Tana doirasi):**
  * **Boshlanadi:** Chap qorinchadan (*Ventriculus sinister*) Aorta orqali kislorodga boy arterial qon bilan.
  * **Tugaydi:** O'ng bo'lmachada (*Atrium dextrum*) yuqori va pastki kovak venalar (*Vena cava superior et inferior*) orqali venoz qon bilan.
* **Kichik qon aylanish doirasi (O'pka doirasi):**
  * **Boshlanadi:** O'ng qorinchadan (*Ventriculus dexter*) O'pka poyasi (*Truncus pulmonalis*) orqali venoz qon bilan.
  * O'pka alveolalarida gaz almashinib qon kislorodga to'yinadi.
  * **Tugaydi:** Chap bo'lmachada (*Atrium sinistrum*) **4 ta o'pka venasi (*Venae pulmonales*)** orqali arterial qon bilan.

---

### 2. AORTA YOYI TARMOQLARI (*ARCUS AORTAE*)
Aorta yoyidan o'ngdan chapga qarab **3 ta yirik arteriya** chiqadi:
1. **Truncus brachiocephalicus (Yelka-bosh poyasi):** O'ng to'sh-o'mrov bo'g'imi sohasida *a. carotis communis dextra* va *a. subclavia dextra*ga bo'linadi.
2. **Arteria carotis communis sinistra (Chap umumiy uyqu arteriyasi):** To'g'ridan-to'g'ri aorta yoyidan chiqadi.
3. **Arteria subclavia sinistra (Chap o'mrov osti arteriyasi):** To'g'ridan-to'g'ri aorta yoyidan chiqadi.

---

### 3. UYQU ARTERIYASI VA KAROTID REFLEKS ZONA
* Umumiy uyqu arteriyasi qalqonsimon tog'ayning yuqori qirrasi (C4) darajasida 2 ga bo'linadi:
  * **Arteria carotis interna (Ichki uyqu arteriyasi):** Bo'yinda hech qanday tarmoq bermaydi! Kalla bo'shlig'iga *canalis caroticus* orqali kirib, bosh miya va ko'zni qon bilan ta'minlaydi.
  * **Arteria carotis externa (Tashqi uyqu arteriyasi):** Bo'yin va yuz to'qimalarini ta'minlovchi 8 ta tarmoq beradi (oldingi, orqa, medial va oxirgi tarmoqlar: *a. maxillaris* va *a. temporalis superficialis*).
* **Sinus caroticus:** Bifurkatsiya sohasidagi kengayma bo'lib, uning devorida qon bosimini nazorat qiluvchi baroretseptorlar va qon gazlarini sezuvchi Xemoretseptorlar (**Glomus caroticum**) joylashgan (IX kalla nervi innervatsiyasi).`,
      ru: `## Сердце, клапанный аппарат, круги кровообращения. Дуга аорты и сонные артерии.`,
      en: `## Heart chambers, cardiac valves, circulatory loops, aortic arch, and carotid arteries.`
    },
    defaultModelId: "heart-freddan",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 9).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 9)
  },

  // 10-mavzu
  {
    id: "sem_2_top_10",
    semester: 2,
    order: 10,
    title: {
      uz: "Ko’krak aortasi . Qorin aortasining juft tarmoqlari. Qorin aortasining toq tarmoqlari .",
      ru: "Тема 10: Артерии верхней конечности. Подключичная, подмышечная и плечевая артерии",
      en: "Topic 10: Arteries of the Upper Limb: Subclavian, Axillary, Brachial, Radial, Ulnar"
    },
    theory: {
      uz: `## 🩸 Qo'l Tomirlari (*Arteriae membri superioris*)

---

### 📌 MAVZU REJASI
1. **O'mrov osti arteriyasi (*A. subclavia*):** Topografik 3 bo'limi (spatium antescalenum, spatium interscalenum, narvon orqasi). Tarmoqlari: a. vertebralis, a. thoracica interna, truncus thyrocervicalis, truncus costocervicalis.
2. **Qo'ltiq arteriyasi (*A. axillaris*):** 3 ta uchburchak bo'yicha tarmoqlari (trigonum clavipectorale, pectorale, subpectorale).
3. **Yelka arteriyasi (*A. brachialis*):** Sulcus bicipitalis medialis bo'ylab yo'nalishi, a. profunda brachii, qon bosimini o'lchash joyi.
4. **Bilak va tirsak arteriyalari (*A. radialis et ulnaris*):** Puls paypaslanadigan sohalar.
5. **Qo'l panjasining arterial yoylari:** Yuzaki kaft yoyi (*arcus palmaris superficialis*) va chuqur kaft yoyi (*arcus palmaris profundus*).

---

### 1. O'MROV OSTI ARTERIYASI BO'LIMLARI VA TARMOQLARI
* **1-bo'lim (Spatium interscalenumgacha):**
  1. *Arteria vertebralis (Umurtqa arteriyasi):* C6–C1 umurtqalarining *foramen transversarium* teshiklaridan o'tib, foramen magnum orqali kalla ichiga kiradi va ikkala tomon birlashib **Arteria basilaris**ni hosil qiladi.
  2. *Arteria thoracica interna (Ichki ko'krak arteriyasi):* To'sh qirrasidan 1-2 sm lateral tushadi. Kardiologiyada aortal qon-tomir shuntlashda (CABG) ishlatiladi.
  3. *Truncus thyrocervicalis:* Qalqon-bo'yin poyasi.
* **2-bo'lim (Spatium interscalenum ichida):**
  * *Truncus costocervicalis:* Qovurg'a-bo'yin poyasi.
* **3-bo'lim (Spatium interscalenumdan chiqqach):**
  * *Arteria transversa colli:* Bo'yinning ko'ndalang arteriyasi.

---

### 2. KAFTNING ARTERIAL YOYLARI
Qo'l panjasining boy kollateral qon ta'minoti 2 ta yoy orqali amalga oshadi:
* **Arcus palmaris superficialis (Yuzaki kaft yoyi):** Asosan **Arteria ulnaris**ning davomi bo'lib, bilak arteriyasining yuzaki shoxi bilan birlashadi. Aponevroz ostida yotadi.
* **Arcus palmaris profundus (Chuqur kaft yoyi):** Asosan **Arteria radialis**ning davomi bo'lib, tirsak arteriyasining chuqur shoxi bilan birlashadi. Bukuvchi mushaklar paylarining ostida, suyak ustida yotadi.
* **Allen testi:** Radial va ulnar arteriyalarning kaft yoylari orqali o'zaro to'liq tutashganligini tekshirish uchun arterial qon olishdan oldin qo'llaniladi.`,
      ru: `## Артерии верхней конечности. Подключичная, плечевая, лучевая, локтевая и ладонные дуги.`,
      en: `## Arteries of the upper limb. Subclavian, axillary, brachial, and palmar arches.`
    },
    defaultModelId: "arteries-head-neck-chair",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 10).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 10)
  },

  // 11-mavzu
  {
    id: "sem_2_top_11",
    semester: 2,
    order: 11,
    title: {
      uz: "Ichki va tashqi yonbosh arteriyalar Oyoq arteriyalari .",
      ru: "Тема 11: Грудная и брюшная аорта. Париетальные и висцеральные ветви",
      en: "Topic 11: Thoracic and Abdominal Aorta. Parietal and Visceral Branches"
    },
    theory: {
      uz: `## 🫀 Ko'krak va Qorin Aortasi (*Aorta thoracica et abdominalis*)

---

### 📌 MAVZU REJASI
1. **Ko'krak aortasi (*Aorta thoracica*):** Th4 dan Th12 gacha, visseral (bronxial, qizilo'ngach, perikardial) va parietal tarmoqlari (aa. intercostales posteriores).
2. **Qorin aortasi (*Aorta abdominalis*):** Th12 dan L4 gacha, bifurkatsiyasi (aa. iliacae communes).
3. **Qorin aortasining toq visseral tarmoqlari:**
   * Truncus coeliacus (Qorin poyasi — 3 ta shoxi).
   * Arteria mesenterica superior (Yuqori tutqich arteriyasi).
   * Arteria mesenterica inferior (Pastki tutqich arteriyasi).
4. **Qorin aortasining juft visseral tarmoqlari:** Buyrak usti, buyrak va moyak/tuxumdon arteriyalari.
5. **Umumiy, ichki va tashqi yonbosh arteriyalari (*Aa. iliacae*).**

---

### 1. QORIN POYASI (*TRUNCUS COELIACUS*)
Diafragmaning hiatus aorticus teshigidan chiqishi bilanoq Th12 sathida qorin aortasidan chiqadigan qisqa va yo'g'on poya (Galler uchburchagi). **3 ta yirik shoxga bo'linadi:**
1. **Arteria gastrica sinistra (Chap oshqozon arteriyasi):** Oshqozon kichik egriligi bo'ylab boradi.
2. **Arteria hepatica communis (Umumiy jigar arteriyasi):** *A. hepatica propria* (jigarga) va *a. gastroduodenalis* (oshqozon va 12 barmoq ichakka) tarmoqlariga bo'linadi.
3. **Arteria lienalis / splenica (Taloq arteriyasi):** Eng uzun, buralma yo'nalishdagi arteriya bo'lib, oshqozon osti bezi yuqori qirrasi bo'ylab taloq darvozasiga boradi.

---

### 2. TUTQICH ARTERIYALARI (*AA. MESENTERICAE*)
* **Arteria mesenterica superior (L1 darajasida):**
  * O'n ikki barmoqli ichakning pastki qismi, butun ingichka ichak (och va yonbosh ichaklar), ko'r ichak va appendiks, ko'tariluvchi chambar va ko'ndalang chambar ichakning o'ng 2/3 qismini qon bilan ta'minlaydi.
* **Arteria mesenterica inferior (L3 darajasida):**
  * Ko'ndalang chambar ichakning chap 1/3 qismi, tushuvchi chambar ichak, sigmasimon ichak va to'g'ri ichakning yuqori qismini (*a. rectalis superior*) qon bilan ta'minlaydi.
* **Riollan anastomozi:** Yuqori va pastki tutqich arteriyalari orasidagi yirik aylanma qon yo'li.`,
      ru: `## Грудная и брюшная аорта. Чревный ствол, брыжеечные артерии, подвздошные артерии.`,
      en: `## Thoracic and abdominal aorta. Celiac trunk, mesenteric arteries, and iliac vessels.`
    },
    defaultModelId: "artery-vein-system",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 11).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 11)
  },

  // 12-mavzu
  {
    id: "sem_2_top_12",
    semester: 2,
    order: 12,
    title: {
      uz: "Yuqori kovak vena . Darvoza venasi .",
      ru: "Тема 12: Верхняя и нижняя полые вены. Воротная вена. Портокавальные и кава-кавальные анастомозы",
      en: "Topic 12: Superior and Inferior Vena Cava. Portal Vein. Portocaval & Cavocaval Anastomoses"
    },
    theory: {
      uz: `## 🩸 Katta Venoz Tizimlar va Anastomozlar (*Systema venosum*)

---

### 📌 MAVZU REJASI
1. **Yuqori kovak vena tizimi (*Vena cava superior*):** Hosil bo'lishi (v. brachiocephalica dextra et sinistra), v. azygos va v. hemiazygos.
2. **Pastki kovak vena tizimi (*Vena cava inferior*):** Hosil bo'lishi (L4–L5 da vv. iliacae communes qo'shilishi), parietal va visseral irmoqlari.
3. **Darvoza venasi tizimi (*Vena portae hepatis*):** Hosil bo'lishi (3 ta asosiy ildizi), jigar ichidagi aylanma.
4. **Portokaval anastomozlar (4 ta asosiy zona):**
   * Qizilo'ngach pastki qismi (qizilo'ngach varikoz kengayishi).
   * To'g'ri ichak devori (gemorroy).
   * Kindik atrofi (Meduza boshi — *Caput medusae*).
   * Retperitoneal soha (Retzius venalari).
5. **Kavakaval anastomozlar:** Qorin old devori va orqa ko'krak devori orqali.

---

### 1. DARVOZA VENASI (*VENA PORTAE HEPATIS*)
Qorin bo'shlig'ining barcha toq a'zolaridan (oshqozon, ichaklar, taloq, oshqozon osti bezi, o't pufagi) keluvchi venoz qonni to'plab, filtratsiya va detoksikatsiya uchun jigarga olib boruvchi yirik vena.
* **3 ta asosiy ildizning qo'shilishidan hosil bo'ladi:**
  1. **Vena mesenterica superior** (yuqori tutqich venasi).
  2. **Vena mesenterica inferior** (pastki tutqich venasi).
  3. **Vena lienalis / splenica** (taloq venasi).

---

### 2. PORTOKAVAL ANASTOMOZLAR VA KLINIK MANZARASI
Jigar sirrozi yoki darvoza venasi trombozida qon bosimi oshib (**Portal gipertenziya**), qon aylanma anastomozlar orqali kovak venalarga qochadi:
1. **Qizilo'ngach anastomozi:**
   * *V. gastrica sinistra* (v. portae) <---> *Vv. oesophageales* (v. azygos -> v. cava superior).
   * Bosim oshganda qizilo'ngach venalari yorilib, xavfli massiv qon qusish yuzaga keladi.
2. **Kindik atrofi anastomozi:**
   * *Vv. paraumbilicales* (v. portae) <---> *V. epigastrica superior* (v. cava superior) va *V. epigastrica inferior* (v. cava inferior).
   * Kindik atrofida teri osti venalari ilon kabi bo'rtib chiqadi — **"Meduza boshi" (*Caput medusae*)**.
3. **Rektal (to'g'ri ichak) anastomoz:**
   * *V. rectalis superior* (v. portae) <---> *Vv. rectales media et inferior* (v. cava inferior).
   * To'g'ri ichak venalari kengayib, qon ketishi bilan kechuvchi tugunlar hosil bo'ladi.`,
      ru: `## Полые вены, воротная вена. Портокавальные и кава-кавальные анастомозы. Синдром портальной гипертензии.`,
      en: `## Caval veins, hepatic portal system, portocaval and cavocaval anastomoses.`
    },
    defaultModelId: "artery-vein-system",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 12).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 12)
  },

  // 13-mavzu
  {
    id: "sem_2_top_13",
    semester: 2,
    order: 13,
    title: {
      uz: "Pastki kovak vena. Venalar orasidagi anastomozlar . Homilada qon aylanishi. Limfa tizimi . Ko’krak limfa yo’li .O’ng limfa yo’li .Kalla sohasidagi limfa tomirlar va tugunlar",
      ru: "Тема 13: Лимфатическая система: лимфатические сосуды, узлы, протоки. Селезенка",
      en: "Topic 13: Lymphatic System: Lymphatic Vessels, Nodes, Ducts. Spleen"
    },
    theory: {
      uz: `## 🛡️ Limfa Tizimi va Immun A'zolari (*Systema lymphaticum*)

---

### 📌 MAVZU REJASI
1. **Limfa tizimi umumiy tuzilishi:** Kapillyarlar, tomirlar, limfa tugunlari (*nodi lymphatici*), poyalar va yo'llar.
2. **Ko'krak limfa yo'li (*Ductus thoracicus*):** Hosil bo'lishi (Chyli sisternasi — Pecquet sisternasi, Th12–L2), yo'nalishi, qayerga quyilishi (chap venoz burchak).
3. **O'ng limfa yo'li (*Ductus lymphaticus dexter*):** Qayerdan limfa to'playdi, o'ng venoz burchakka quyilishi.
4. **Limfa tugunlarining tuzilishi:** Kapsula, trabekulalar, kortikal va medullyar zonalar, immun filtratsiya.
5. **Taloq (*Lien / Splen*):** Anatomik joylashuvi, oq va qizil pulpa, qon deposi va immun nazorat.
6. **Klinik onkologiya:** Virxov metastazi (supraclavicular node — me'da raki metastazi), limfedema.

---

### 1. ASOSIY LIMFA YO'LLARI
Inson tanasidagi barcha limfa 2 ta yirik yo'l orqali venoz tizimga quyiladi:
* **Ductus thoracicus (Ko'krak limfa yo'li):**
  * Inson tanasining **3/4 qismidan** (ikkala oyoq, chanoq, qorin bo'shlig'i, chap ko'krak qafasi, chap qo'l, chap bo'yin va boshning chap yarmidan) limfa to'playdi!
  * Qorin bo'shlig'ida o'ng va chap bel poyalarining qo'shilishidan kengayma — **Cisterna chyli** shaklida boshlanadi.
  * Diafragmaning *hiatus aorticus* teshigidan ko'krak bo'shlig'iga o'tadi va bo'yinda **chap venoz burchakka (*Angulus venosus sinister / Pirogov burchagi*)** — chap ichki bo'yinuruq vena bilan o'mrov osti venasi tutashgan joyga quyiladi.
* **Ductus lymphaticus dexter (O'ng limfa yo'li):**
  * Tananing faqat **1/4 qismidan** (bosh va bo'yinning o'ng yarmi, o'ng qo'l, o'ng ko'krak qafasi a'zolaridan) limfa to'playdi.
  * **O'ng venoz burchakka (*Angulus venosus dexter*)** quyiladi.

---

### 2. VIRXOV METASTAZI (*VIRCHOW'S NODE*)
Chap o'mrov suyagi ustidagi limfa tugunining (*Nodus lymphaticus supraclavicularis sinister*) kattalashishi va qattiqlashishi.
* Ko'krak limfa yo'li orqali qorin bo'shlig'i a'zolaridan (ayniqsa **Oshqozon saratoni**dan) saraton hujayralarining retrograd oqim bilan metastaz berish belgisi hisoblanadi.`,
      ru: `## Лимфатическая система. Грудной проток, правый лимфатический проток, лимфоузлы и селезенка.`,
      en: `## Lymphatic system. Thoracic duct, right lymphatic duct, lymph nodes, and spleen.`
    },
    defaultModelId: "lymphatic-system-overview-umcg",
    latinTerms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 13).map(t => `${t.latin} (${t.uzbek})`),
    terms: SEMESTER_2_GLOSSARY_TERMS.filter(t => t.topicOrder === 13)
  }
]);
