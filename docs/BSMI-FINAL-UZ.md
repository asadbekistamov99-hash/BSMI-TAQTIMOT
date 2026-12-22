# BSMI Anatomy · 29–30-kunlar yakuniy texnik hisobot

**Mahalliy klinik demo — COMPLETED. Platforma — TESTING. Ommaviy ishga tushirish — BLOCKED.**

Ishlar mavjud React, TypeScript, Vite va Express kodida bajarildi. 30 kunlik reja bosqichlarga ajratildi. Haqiqiy vaqt bo‘yicha 30 kunlik foydalanuvchi sinovi o‘tkazilmadi. Ishlab turgan server, real bazalar va to‘lov xizmatlari o‘zgartirilmadi.

## Modullar va qabul mezonlari

| Yo‘nalish | Holat | Dalil va ochiq masala |
|---|---|---|
| [Boshlang‘ich audit](BSMI-AUDIT-UZ.md) | COMPLETED | Kod, huquqlar, ma’lumotlar va foydalanuvchi yo‘llari bo‘yicha P0–P2 ro‘yxati. Jonli tizim alohida tekshiruv talab qiladi. |
| [Backend, login va admin](BSMI-STAGE-2-UZ.md) | TESTING | Mahalliy HTTP sessiya, chiqish va himoyalangan so‘rovlar sinaldi. Google OAuth va haqiqiy provayderlar sinovi qolgan. |
| Premium va to‘lov | TESTING | Muddat, bekor qilish va qayta tasdiqlash testlari o‘tdi. Atlas huquqi faol profilga bog‘landi. Eski to‘lov yozuvi bor, ammo profilida xarid huquqi yo‘q hisoblarni chiqarishdan oldin solishtirish zarur. Payme yoki Click tranzaksiyasi bajarilmadi. |
| [Talaba va testlar](BSMI-STAGE-3-UZ.md) | TESTING | Tarix, vaqt, statistika, oraliq nazorat va 60 savolli test ro‘yxati sinaldi. Tarixning bir qismi brauzerga bog‘langan. |
| Anatomik materiallar | IN PROGRESS | 39 mavzu. Standart bankda 1170 savol. Darslar bo‘yicha tanlashda 38 × 30 va bitta 21 savolli PDF banki, jami 1161. Tuzilma bo‘yicha xato, yetishmagan izoh yoki mavzu ichida takroriy savol matni topilmadi. Ilmiy tekshiruv alohida talab etiladi. |
| [AI Case Simulator](BSMI-STAGE-4-UZ.md) | TESTING | 6 holat, 12 qadam. Mahalliy termin tanish va kalit bilan baholash. Erkin klinik mulohazani to‘liq baholash va ilmiy ekspertiza qolgan. |
| [Atlas va mobil interfeys](BSMI-STAGE-5-UZ.md) | TESTING | Soddalashtirilgan ko‘z kesimi va 2D rejim ishladi. 66 ta tashqi havola, litsenziya va haqiqiy qurilmalar tekshiruvi qolgan. |
| [O‘qituvchi va kontent nazorati](BSMI-STAGE-6-UZ.md) | TESTING | Rozilik asosidagi klinik ulashish lokal pilotda ishladi. Mavzu va test tahriri admin vakolatida. |
| Tillar | IN PROGRESS | O‘zbek, rus va ingliz qamrovi bir xil emas. Hind va arab tillarini to‘liq tekshirish va tarjima qilish qolgan. |
| [Demo](BSMI-STAGE-7-UZ.md) | COMPLETED | 4 sintetik hisob, 100% va 50%, o‘rtacha 75%. O‘qituvchi faqat unga berilgan natijani ko‘rdi. |
| O‘qituvchi va talabalar bilan sinov | NOT STARTED | [Sinov jurnali](BSMI-PILOT-LOG.csv) tayyor. Rozilik va real ishtirokchilar kerak. |

## Yakuniy o‘zgarishlar

- src/App.tsx eski hisobdan kech kelgan natijalarni e’tiborsiz qoldiradi. Profil yaratish tranzaksiyasi avvaldan mavjud hujjatni almashtirmaydi. Bu o‘zgarishning haqiqiy Firebase bilan parallel kirish sinovi qolgan.
- src/pages/AnatomyModels.tsx kirishni joriy profil orqali hisoblaydi. Ochiq sahifada muddat tugashi qayta tekshiriladi. Kechikkan to‘lov so‘rovi faqat kutilayotgan ariza belgisiga ta’sir qiladi.
- scripts/audit-quizzes.mjs standart bank va darslarga ajratilgan savollarni alohida sanaydi. scripts/content-backup.py indeksni ham saqlaydi. Eski arxiv tiklandi. Yangi arxivdagi 23 fayl asl nusxaga baytma-bayt mos keldi.
- pilot/assets.ts, pilot/server.ts, scripts/package-pilot.mjs va scripts/pilot-accounts.py mustaqil paketni yig‘ish va tekshirish uchun yangilandi. ZIP alohida papkada ochildi, Node.js orqali ishga tushdi va uchta asosiy resursni qaytardi. Paketni qayta yig‘ish uchun npm run build so‘ng node --import tsx scripts/package-pilot.mjs ishlatiladi. Natija build/portable ichida.
- README.md, [ishga tushirish yo‘riqnomasi](BSMI-RUN-UZ.md) va scripts/verify-local.py mahalliy tekshiruv tartibini jamlaydi.

## Sinov dalillari

npm run lint, npm run build va git diff --check o‘tdi. npm test 81/81. Asosiy ilova Chromium orqali 390, 768 va 1440 pikselda sinaldi. Pilot va mustaqil paketda kirish, rollar, ulashish, noto‘g‘ri qiymatlar, takroriy yozuv, JSON va chiqish sinaldi. Yig‘ishdagi pdfjs-dist eval, Firebase importlari va katta paketlar haqidagi ogohlantirishlarni keyingi optimallashtirishda ko‘rib chiqish kerak.

## Ommaviy ishga tushirishdan oldin

1. **P0 · BLOCKED** — Firestore emulyatori yuklanishida HTTP 403 kuzatilgan. Parser tekshiruvi o‘tgan. Ajratilgan loyihada Firestore va Storage ruxsatlari, indekslar, hisob almashinuvi, bloklash va qaytarib olingan huquqlar sinovi kerak.
2. **P0 · BLOCKED** — jonli bazaning zaxirasi, alohida muhitga tiklash, biometrik ma’lumotlar roziligi va saqlash muddati tasdiqlanmagan. Mahalliy arxiv darslar va sxemalarni qamraydi.
3. **P1 · TESTING** — klinik kontentni kafedra ekspertiga tekshirtirish, haqiqiy qurilmalar va ishtirokchilar bilan pilot o‘tkazish, natijalarni qayd etish zarur. Shundan keyin chiqarish qarori qayta ko‘riladi.
