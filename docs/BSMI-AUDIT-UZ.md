# BSMI Anatomy · 1-bosqich texnik hisoboti

**Qaror — ommaviy ishga tushirish BLOCKED.** Lokal kod auditi va dastlabki tuzatishlar bajarildi. Ishlab turgan loyiha sozlamalari, foydalanuvchi ma’lumotlari va tashqi xizmatlarga o‘zgartirish kiritilmadi. Quyidagi topilmalar repozitoriyga tegishli. Faol bulut qoidalari farq qilishi mumkin.

## Ustuvorlik va holat

P0 xatolarni haqiqiy hisoblar ishlatilishidan oldin, P1 xatolarni pilotdan oldin hal qilish kerak. P2 ishlari kengaytirish va optimallashtirishga tegishli.

| Yo‘nalish | Holat | Dalil va keyingi ish |
|---|---|---|
| P0 · Admin va Firebase | TESTING | Firestore’dagi barcha kirganlarni admin deb tan oladigan shart, email bo‘lagiga va foydalanuvchi profiliga ishonish olib tashlandi. Yozish uchun tasdiqlangan asosiy hisob yoki server bergan admin claim kerak. O‘qituvchi uchun cheklangan rol va emulator sinovi qolgan. Eski admins hujjatlari avtomatik ruxsat bermaydi. |
| P0 · Backend va API | TESTING | Express sessiya, logout, yuklash, statistika va test generatsiyasi yo‘llari kuchaytirildi. Vercel adapterida umumiy CORS va ichki xato tafsilotlari olib tashlandi. Server kodi va source map ommaviy dist tashqarisiga ko‘chdi. Google orqali kirish Express cookie bermaydi. Ikki autentifikatsiya tizimini bog‘lash, umumiy rate limit, serverda sessiyani bekor qilish va AI xarajat kvotalari ochiq. Logout cookie’ni o‘chiradi, nusxalangan token 8 soatgacha amal qilishi mumkin. |
| P0 · SQL va fayllar | TESTING | Supabase sxemasi admin huquqini app_metadata.role orqali tekshiradi. Profilning himoyalangan maydonlari uchun trigger, yopiq payments ombori va admin yozish qoidalari qo‘shildi. Jadval so‘rovlari SDK orqali bajariladi. SQL injection bo‘yicha to‘liq kafolat yo‘q. Mavjud sxema bilan diff, staging migratsiyasi va RLS tekshiruvi zarur. Appwrite ACL alohida tekshiriladi. |
| P0 · Premium va to‘lov | IN PROGRESS | Mehmon uchun soxta approved to‘lov, umumiy hisob, barcha semestrlarga imtiyoz va lokal tasdiq olib tashlandi. To‘lov arizasi pending bilan boshlanadi. AI sahifasida muddati o‘tgan obuna qayta ochilmaydi. Materiallarning bir qismi ochiq yoki to‘plam ichida. Pulli kontentni backendda himoyalash, barcha sahifalarda muddat tekshiruvi, haqiqiy tranzaksiyalar jurnali va narxni serverda tekshirish qolgan. Hozir ariza UID va semestr bo‘yicha bitta hujjatga yoziladi. Payme yoki Click orqali pul qabul qilish tasdiqlanmadi. |
| P0 · Ma’lumot saqlanishi | IN PROGRESS | Nazariya muharririni ochganda avtomatik yozish va dublikat o‘chirish to‘xtatildi. Testlarni 30 taga qisqartirish va tekshirmasdan ommaviy joylash olib tashlandi. Tasdiq bilan qo‘lda birlashtirish saqlangan. Boshqa boshqaruv amallarini stagingda tekshirish kerak. |
| P0 · Backup va maxfiylik | BLOCKED | Amaldagi backup, loglarni saqlash davri va tiklash dalili yo‘q. Biometrik ma’lumotlarga rozilik, muddat va kirish jurnali ko‘rib chiqilishi zarur. Kamera siyosati va Face ID oqimi haqiqiy qurilmada tekshirilmagan. |
| P1 · Login va profil | TESTING | Navbar Google popup va redirect ishlatadi. App ilk autentifikatsiyada profil yaratadi. Mehmon shaxsiy hisobdan chiqadi. Haqiqiy Google, Face ID va bloklangan akkaunt sinovlari qolgan. |
| P1 · Talaba kabineti | IN PROGRESS | UserProgressSection, ActivityTracker, profil va test tarixi mavjud. QuizPage oxirgi 40 natijani brauzerda saqlaydi. Bir nechta qurilmada tarix, bilim darajasi va o‘qish vaqtini moslashtirish tekshirilmagan. |
| P1 · Testlar | TESTING | Uchta asosiy bankda 39 × 30 savol. 3-semestr 10-mavzu uchun alohida 21 savolli PDF banki qo‘llanadi. 60 elementli texnik sinov o‘tdi. 50 ta noyob tasdiqlangan savol har mavzuda mavjud emas. Noma’lum mavzuga boshqa dars testi berilmaydi. Oraliq nazorat, tarjimalar va ilmiy ekspertiza qolgan. |
| P1 · Anatomiya | IN PROGRESS | Semestrlar, nazariya, terminlar, lug‘at va model xaritasi mavjud. Har bir anatomik fakt, rasm huquqi, qidiruv va ruscha tushuntirishlarni o‘qituvchi bilan tekshirish zarur. |
| P1 · Klinik mashqlar | TESTING | /cases sahifasida radial va median nervlarga oid ikki ssenariy, har birida ikki savol, foiz, izoh va lotincha nom mavjud. 3-semestr 6-mavzu B va D bo‘limlari ishlatildi. Tashqi manba so‘rovi HTTP 403 qaytardi. Mustaqil ilmiy tasdiq olinmadi. Hisobli talaba uchun 20 natija shu brauzerda saqlanadi. |
| P1 · AI Case Simulator | IN PROGRESS | Mashq ketma-ketligi va deterministik baholash ishlaydi. Erkin javobni AI orqali tahlil qilish, tekshirilgan bibliografiya va o‘qituvchiga markaziy natija uzatish NOT STARTED. Hozirgi AI yordamchi alohida modul. Pullik chaqiruv bajarilmadi. |
| P1 · Admin panel | TESTING | Login sahifasi va API sessiyasi lokal sinaldi. Savolni bankdan tahrirlash uchun olish mumkin. Firebase, Supabase va Express huquqlari alohida. Talabalar, natijalar, to‘lov hamda fayllar bilan to‘liq CRUD sinovi qolgan. |
| P1 · Mobil va navigatsiya | TESTING | React Router, lazy import, Suspense va ErrorBoundary saqlandi. Noma’lum sahifada qaytish havolasi bor. Uch kenglikda mashqlar, 404 va admin login tekshirildi. Qolgan sahifalarning barcha tugmalari, klaviatura va sensorli boshqaruv tekshirilmagan. |
| P2 · 3D | IN PROGRESS | /atlas yo‘li /models ga yo‘naltiradi. model-viewer, kamera boshqaruvi va GLB belgilash kodi mavjud. public ichida GLB/GLTF soni 0. Masofaviy obyektlar, lotincha yorliqlar, aylantirish, zoom va past quvvatli qurilma sinovi qolgan. |
| P2 · Tillar | IN PROGRESS | useLanguage tizimida uz, ru, en mavjud. Barcha tarjimalar to‘liqligi tekshirilmagan. Hindi, arabcha va RTL NOT STARTED. Mashqlar o‘zbekcha deb belgilangan. |
| P2 · Tezlik | IN PROGRESS | Asosiy JS taxminan 1 034 kB, 3D to‘plami 1 077 kB siqilmagan. Vite Firebase importlari va pdfjs-dist eval haqida ogohlantiradi. PDF kutubxonasi, bo‘lib yuklash va mobil tezlik o‘lchovi qolgan. |

## O‘zgargan fayllar

- Yig‘ish va tiplar — package.json, package-lock.json, vite.config.ts, .env.example, src/assets.d.ts, src/global.d.ts.
- Backend va qoidalar — api/index.ts, server.ts, firestore.rules, storage.rules, supabase-schema.sql.
- Autentifikatsiya va kontent — src/App.tsx, src/lib/{adminSession,dbService,firebase,presentationStorage}.ts, src/components/{BiometricFaceGate,DiagnosticsPanel,Navbar,PaymentModal}.tsx.
- Sahifalar — src/pages/{AdminDashboard,AdminLogin,AiAssistant,AnatomyModels,Atlas,Home,QuizPage,Semester,TopicDetail,ClinicalCases}.tsx.
- Savollar va mashqlar — src/data/{clinicalCases,topicQuizzesData}.ts.
- Tekshiruv — scripts/audit-quizzes.mjs, scripts/pilot-smoke.py, tests/{adminSession,clinicalCases,quizBank}.test.mjs va ushbu hujjat.

## Mahalliy ishga tushirish va dalillar

Node 24 bilan loyiha katalogida ishlang. Yangi nusxada npm ci ishlating. Bu ish muhitida mavjud paketlar yangilandi. Toza o‘rnatish alohida tekshirilmagan. .env.example namunasi asosida lokal .env yarating. ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SESSION_SECRET va ADMIN_SECRET_CODE uchun mustaqil tasodifiy qiymatlarni serverda tuting. VITE_ maydoniga maxfiy qiymat kiritmang. Firebase konfiguratsiyasi repozitoriyda bor. Real yozuvlar uchun ishlatmang. Pilotga ajratilgan servislar ulanmaguncha tashqi tarmoqni yopib sinang.

| Tekshiruv | Natija |
|---|---|
| npm run lint | COMPLETED · tsc --noEmit xatosiz |
| npm test | COMPLETED · 56/56, dastlab 48/49 |
| node --import tsx scripts/audit-quizzes.mjs | COMPLETED · 1 170 savol, 0 yaroqsiz indeks, 0 yetishmagan izoh, mavzu ichida 0 bir xil matn |
| npm run build | COMPLETED · dist va build/server.cjs |
| npm start | COMPLETED · lokal HTTP 3000, ishlab chiqish uchun npm run dev |
| python scripts/pilot-smoke.py | COMPLETED · Python Playwright va /usr/bin/chromium, server ishga tushgan bo‘lishi kerak. 390, 768, 1440 px. Tashqi so‘rovlar bloklangan. |
| git diff --check | COMPLETED · bo‘sh joy xatosi yo‘q |

## Pilot protokoli

**Haqiqiy demo akkauntlar — NOT STARTED.** Quyidagilar sinov identifikatorlari. Ular login sifatida yaratilmagan. Admin API testi lokal jarayon uchun tasodifiy parol yaratib, tugaganda serverni yopadi. Shaxsiy ma’lumot yoki haqiqiy bemor tasviridan foydalanmang.

| Ishtirokchi | Mashq | Kutiladigan natija |
|---|---|---|
| T01 | Panjani yozish, Nervus radialis, Arteria profunda brachii | 100%, tarixga bitta yozuv |
| T02 | Tungi uvishish, Nervus ulnaris, Canalis carpi | Birinchi javob xato, izoh, 50% |
| T03 | Mehmon va hisobli talaba, noma’lum mavzu | Premium berilmaydi, boshqa mavzu testi chiqmaydi |
| O01 | B va D bo‘limlari, javob kaliti, lotincha nomlar va manbalar | O‘qituvchi har savolga manba, nashr, sahifa va qarorini yozadi. Admin huquqi berilmaydi. |

Har sinovda sana, versiya, taxallus, qurilma, yo‘l, qadamlar, kutilgan va amaldagi natija, ustuvorlik, mas’ul va qayta sinov holatini yozing. To‘lov, shaxsiy ma’lumot yoki noto‘g‘ri ilmiy xulosa muammosi chiqsa, pilotni to‘xtating.

## Tiklash va chiqarish

1. Staging uchun alohida loyiha ajrating. Amaldagi qoidalar, indekslar, SQL sxemasi, obyektlar ro‘yxati va konfiguratsiya versiyasini qayd qiling. SQL fayli yangi loyiha uchun namuna. Uni mavjud bazada to‘liq ishga tushirmang.
2. Ruxsatdan so‘ng provayder eksporti, PostgreSQL snapshot va Storage nusxalarini shifrlangan, kirishi cheklangan joyga oling. Haqiqiy ma’lumotni pilotga ko‘chirmang.
3. Izolyatsiyalangan tiklash muhitida obyektlar soni, fayl yaxlitligi, foydalanuvchi va to‘lov bog‘lanishlari hamda rollarni tekshiring. Tiklash vaqtini va yo‘qotilishi mumkin bo‘lgan yozuvlar oralig‘ini qayd eting.
4. Administratorning Firebase claim, Supabase app_metadata va Express cookie huquqlarini alohida sinang. Yangi ombor nomi presentations. Avvalgi taqdimotlar obyektlarini ko‘chirmang yoki o‘chirmang. Kerak bo‘lsa avval nusxa olib URL mosligini tekshiring.
5. P0 bandlar yopilib, tiklash mashqi va o‘qituvchi tasdig‘i olingach, chiqarish uchun alohida ruxsat so‘rang. Muammo chiqsa yozuvlarni to‘xtatib, oldingi artefakt va qoidalarni qaytaring. Yangi yozuvlar solishtirilmaguncha bazani ustidan tiklamang.

## 30 kunlik ish jadvali

| Kun | Ish | Holat |
|---|---|---|
| 1–3 | Lokal kod auditi, dastlabki test va kamchiliklar ro‘yxati | COMPLETED |
| 4–8 | Backend, rollar, autentifikatsiya, staging va backup | IN PROGRESS |
| 9–13 | Talaba kabineti, tarix, 50 savol sig‘imi, oraliq nazorat | IN PROGRESS |
| 14–19 | Klinik mashqlar, manba ekspertizasi va AI baholash | IN PROGRESS |
| 20–23 | 3D resurslar, materiallar va mobil sinov | IN PROGRESS |
| 24–26 | Admin, o‘qituvchi, to‘lov va ruxsatlar matritsasi | IN PROGRESS |
| 27–28 | Haqiqiy ishtirokchilar bilan pilot | BLOCKED |
| 29–30 | Qayta sinov va yakuniy demo | NOT STARTED |
