# 14–19-kun · AI Case Simulator

**Umumiy holat — TESTING.** Pilot sahifa `/cases`. O‘quvchi «Variantlar» yoki «Erkin javob» tugmasini bosadi. Birinchi savolda yozma javob bilan birga qaroriga asos bo‘lgan ikkita klinik belgini ixtiyoriy yozishi mumkin. Ikkinchi savol nervning topografiyasi yoki funksional anatomiyasini tekshiradi. Natija sahifasida tanlovlar, kalit, izohlar va yakuniy foiz beriladi.

## Imkoniyatlar

| Ish | Holat | Tekshirish usuli |
|---|---|---|
| Oltita vaziyat va 12 bosqich | TESTING | Har bir kalit va chalg‘ituvchi variant uchun avtomatik test. O‘qituvchi tasdig‘i kerak. |
| Atamalarni mahalliy tanish | COMPLETED | Lotincha nom, qisqartma, o‘zbekcha muqobil, imlo xatosi, bir nechta javob va noma’lum ibora sinovlari. |
| Klinik belgilarni izohda topish | TESTING | Har vaziyatga ikki belgi. Belgining tilga olinishi uning mantiqan to‘g‘ri izohlanganini kafolatlamaydi. |
| Natija va kabinet | TESTING | Har savol 50 ball. Tahlil joriy sahifada, foiz va urinish tarixi brauzerda. Mehmon tarixi varaq yopilguncha saqlanadi. |
| Admin bilan ixtiyoriy ulashish | BLOCKED | Interfeys va Firestore qoidalari yozildi. Ruxsatli Firebase loyihasida yozish va o‘qish tekshirilmagan. |
| Mustaqil ilmiy ekspertiza | BLOCKED | Klinik o‘qituvchi kalit, termin, izoh va manbalarni nashr bilan solishtirishi kerak. |

## Baholash chegarasi

Nomlar kichik harfga o‘tkaziladi, apostrof va qisqartmalar birxillashtiriladi. Mahalliy klassifikator har bir variantga tegishli misollarni uch belgili bo‘laklarga ajratadi va eng yaqin namunani Dice o‘xshashligi bilan tanlaydi. Aniq atama javob sifatida qabul qilinadi. Taxminiy moslikda talaba talqinni tasdiqlaydi. Yetarli moslik bo‘lmasa yoki bir necha atama topilsa, qayta yozish so‘raladi. Tanib olish moduli kalitni olmaydi. Foizni alohida funksiya hisoblaydi.

Izohlar uchun kalit iboralar qidiriladi. Uzun klinik dalillarning to‘liq semantik bahosi va generativ tibbiy maslahat berilmaydi. Yangi xizmat yoki yuklanadigan model kerak emas. Mashqlar haqiqiy bemor ma’lumotlari uchun mo‘ljallanmagan.

## Mashq va manba xaritasi

| Vaziyat | Anatomik bog‘lanish | Loyihadagi material |
|---|---|---|
| Panja yozilishi | N. radialis va a. profunda brachii | 3-semestr, 6-mavzu, 3.D |
| Tungi uvishish | N. medianus va canalis carpi | 6-mavzu, 3.B |
| Qog‘oz ushlash | N. ulnaris va m. adductor pollicis | 6-mavzu, 3.C |
| Kurakning bo‘rtishi | N. thoracicus longus va m. serratus anterior | 6-mavzu, 2-bo‘lim |
| Yelka abduksiyasi | N. axillaris va m. deltoideus | 6-mavzu, 2-bo‘lim |
| Yuqori lab sezgisi | N. maxillaris va foramen rotundum | 10-mavzu, V2 |

6-mavzu uchun src/data/semester3TopicsData.ts, 10-mavzu uchun src/data/trigeminalNervePdfContent.ts ishlatildi. 10-mavzu bibliografiyasidagi Bahodirov va Netter havolalari darsdan olingan. Birlamchi nashrlar bevosita tekshirilmagan. Bo‘limlar bo‘yicha berilgan havolalar mavjud obuna huquqlariga amal qiladi.

## Maxfiylik va pilot

Erkin matn va izoh xotiradagi vaqtinchalik forma holatida turadi. Ular admin natijasi yoki brauzer tarixiga yozilmaydi. Hisobli talaba alohida ulashish tugmasini bosganda case_results hujjatiga UID, bank versiyasi, mashq raqami, ikkita variant indeksi, rejim va server vaqti yuboriladi. Admin panelida oxirgi 100 hujjat ichidan mos versiyadagi natijalar ko‘rsatiladi. Foiz qayta hisoblanadi. Bu o‘z-o‘zini tekshirish mashqi. Mijozdagi kalitlar rasmiy imtihon xavfsizligini ta’minlamaydi.

Stagingda talaba o‘z nomidan yarata olishi, boshqa talaba natijasini o‘qiy olmasligi, mehmon yozolmasligi va faqat Firebase admin o‘qishi tekshirilsin. Saqlash muddati hamda rozilik tartibi tasdiqlanmaguncha real ma’lumotdan foydalanmang.

## O‘zgargan fayllar

- src/data/clinicalCases.ts, src/lib/caseTutor.ts, src/lib/caseResults.ts va src/lib/study.ts
- src/pages/ClinicalCases.tsx, Student.tsx, Midterm.tsx, AdminDashboard.tsx va src/App.tsx
- src/components/CaseAnswer.tsx, CaseResults.tsx, DailyRevisionReminder.tsx va PomodoroTimer.tsx
- firestore.rules, tests/clinicalCases.test.mjs va scripts/pilot-smoke.py

## Sinovni takrorlash

```bash
npm test
npm run lint
npm run build
python scripts/pilot-smoke.py
```

Brauzer sinovi tashqi so‘rovlarni bloklaydi. Tarmoqsiz mahalliy baholash, noaniq javob, tasdiq, xatoni tushuntirish, matnni saqlamaslik, kabinet va parol bilan kirgan admin uchun Firebase cheklovi tekshiriladi. Zaxira arxividagi 22 fayl yangi katalogga tiklanib, darslar va Firestore qoidalari asl nusxa bilan solishtirildi.

**Yakuniy lokal natija** — 78/78 test, TypeScript va production build muvaffaqiyatli. Chromium sinovlari 390, 768 va 1440 px kengliklarda o‘tdi. Mobil ekranda javob maydonini yopishi mumkin bo‘lgan eslatma mashq davomida yashirildi, taymer kontent ostiga ko‘chirildi.
