# 27–28-kunlar · BSMI Anatomy pilot sinovi

**TESTING** — bu mahalliy klinik mashq sinovi. Hisoblar sun’iy. Haqiqiy ishtirokchilar bilan sinov hali o‘tkazilmadi.

## Ishga tushirish

Node.js 24 ishlatiladi. Yangi nusxada npm ci bilan paketlarni o‘rnating. Loyiha ildizida quyidagilarni bajaring.

```sh
npm run build
npm run pilot
```

Terminalda 127.0.0.1 manzili va to‘rtta hisob uchun yangi parollar chiqadi. Shu kompyuterda manzilni alohida brauzer oynalarida oching. Bir soatdan so‘ng sessiya tugaydi. Sahifa yangilanganda qayta kirish kerak. Serverni Ctrl+C bilan to‘xtatishdan avval hisobotni JSON formatida saqlang. Server xotirasidagi yozuvlar va parollar qayta ishga tushganda saqlanmaydi. Talabaning so‘nggi 20 urinish tarixi shu brauzerning mahalliy xotirasida qolishi mumkin. Sinov uchun alohida brauzer profilidan foydalaning. Ism, telefon, bemor ma’lumotlari yoki haqiqiy parollarni kiritmang.

## Sinov tartibi

| Hisob | Vazifa | Kutilgan natija |
|---|---|---|
| talaba1 | «Panjani yozish qiyinlashdi» mashqida Nervus radialis va Arteria profunda brachii ni tanlang. O‘qituvchi kodiga ustoz kiriting va ulashing. | 100% |
| talaba2 | Xuddi shu mashqda Nervus medianus va Arteria profunda brachii ni tanlang. Kodni bo‘sh qoldirib ulashing. | 50% |
| ustoz | «Yangilash» tugmasini bosing. | Faqat talaba1 ko‘rinadi. |
| admin | Hisobotni yangilang va JSON faylni saqlang. | 2 ta urinish, o‘rtacha 75%. |

Qo‘shimcha mashqlar uchun 3-semestrning 6 va 10-mavzularidan jami 6 vaziyat va 12 savol mavjud. 10-mavzuda «Yuqori labda sezgi pasayishi» mashqini ochib, erkin javob rejimida Nervus maxillaris va Foramen rotundum terminlarini sinang. O‘qituvchi har bir savol, izoh va dars manbasini tekshiradi. Klinik kontent hozircha ekspert tasdig‘ini kutmoqda.

[Ishtirokchilar sinov jurnali](BSMI-PILOT-LOG.csv) ichida faqat sinov kodidan foydalaning. Xatoni takrorlash qadamlari va kuzatilgan natijani yozing. Boshqa hisobning yopiq natijasi ko‘rinsa, sinovni to‘xtating va P1 bilan belgilang.

## Texnik hisobot

- **COMPLETED** — pilot/server.ts, pilot/client.tsx, package.json va README.md. Mahalliy server faqat 127.0.0.1 manzilida ishlaydi. Natijani server hisoblaydi. Talaba va o‘qituvchi ko‘radigan yozuvlar serverda ajratiladi.
- **COMPLETED** — src/components/CasePractice.tsx va CaseReport.tsx. Asosiy ilova va pilot bitta mashq hamda hisobot komponentidan foydalanadi. src/pages/ClinicalCases.tsx va src/components/CaseResults.tsx asosiy ilova uchun Firebase ulanishini saqlaydi.
- **COMPLETED** — scripts/pilot-accounts.py. Python Playwright va /usr/bin/chromium bilan python scripts/pilot-accounts.py buyrug‘i alohida serverda sinov o‘tkazadi. Xato parol, sessiyasiz kirish, noto‘g‘ri kod, ruxsatsiz yozish, hisobotni ajratish, fayl yuklash va chiqish tekshirildi.
- **BLOCKED** — Firestore emulyatori avvalgi bosqichda HTTP 403 qaytargan. Mahalliy sinov Firebase qoidalari va indekslarini tasdiqlamaydi.
- **NOT STARTED** — talabalar va o‘qituvchi ishtirokidagi amaliy sinov, ekspert xulosalari va haqiqiy telefonlarda tekshirish.

Pilotdagi admin faqat sinov hisobotini ko‘radi. Asosiy platforma boshqaruvi, to‘lovlar va haqiqiy hisoblar bu serverga ulanmagan.

## Yakuniy mahalliy tekshiruv

npm test 81/81, npm run lint, npm run build va git diff --check o‘tdi. python scripts/pilot-smoke.py asosiy platformani 390, 768 va 1440 pikselda tekshirdi. To‘rtta demo hisob sinovida server yuborilgan soxta ball va boshqa UIDni e’tiborsiz qoldirdi, takror yuborilgan urinishni rad etdi. Yig‘ishda pdfjs-dist kutubxonasidagi eval va Firebase modulini bo‘lib yuklash bo‘yicha ogohlantirishlar saqlanmoqda.
