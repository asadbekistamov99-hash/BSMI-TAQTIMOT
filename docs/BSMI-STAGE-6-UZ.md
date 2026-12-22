# 24–26-kunlar · O‘qituvchi kabineti va admin huquqlari

**TESTING** — haqiqiy talabalar ma’lumotlari ishlatilmadi. Firebase bilan jonli sinov alohida tekshiriladi.

## Foydalanish tartibi

1. O‘qituvchi Google orqali saytga bir marta kiradi. Ariza yuborishi shart emas.
2. Firebase admin hisobini ulagan administrator «O‘qituvchilar» bo‘limida profilning to‘liq emaili yoki UID orqali qidiradi. Email profil maydoni bo‘lgani sababli UID ni ishonchli ro‘yxat bilan solishtiring. «O‘qituvchi qilib belgilash» tugmasini bosib tasdiqlang. Shu bo‘limda ruxsatni bekor qilish ham mumkin. Bu amal admin vakolatlari yoki obunani o‘zgartirmaydi.
3. Talaba klinik mashqni yakunlagach, ixtiyoriy ravishda o‘qituvchi kodini kiritadi va ulashishni tasdiqlaydi. Bo‘sh kod bilan natija faqat adminga yuboriladi. Erkin javob matni yuborilmaydi.
4. O‘qituvchi o‘ziga ulashilgan so‘nggi 100 ta yozuv doirasida talaba UIDsi, mashq, vaqt, rejim va qayta hisoblangan ballni ko‘radi. Mavzu o‘rtachasi barcha urinishlardan hisoblanadi. Bu rasmiy baholash uchun mo‘ljallanmagan.

## O‘zgarishlar

| Holat | Fayllar | Ish |
|---|---|---|
| TESTING | src/App.tsx, src/pages/Student.tsx, src/pages/Teacher.tsx, src/components/PomodoroTimer.tsx | Kabinet, navigatsiya va kirish holatlari |
| TESTING | src/pages/AdminDashboard.tsx, src/components/TeacherAccess.tsx | Admin tomonidan faol ruxsatni boshqarish |
| TESTING | src/pages/ClinicalCases.tsx, src/components/CaseResults.tsx | Ixtiyoriy ulashish va alohida natijalar. Server tasdiqlamagan kesh yozuvlari ekranga chiqarilmaydi |
| COMPLETED | src/lib/teacher.ts, tests/teacher.test.mjs | Kod formati, o‘ziga yuborishni cheklash va mavzular statistikasi |
| TESTING | firestore.rules, firestore.indexes.json | O‘qituvchi faqat o‘ziga ulashilgan natijalarni o‘qishi uchun qoida va indeks. Avvalgi admin yozuvlariga teacherId qo‘shilmaydi |
| BLOCKED | scripts/teacher-emulator.mjs | Google emulyator fayli uchun HTTP 403. Skript sintaksisi tekshirildi. Rollar bo‘yicha haqiqiy Firestore tekshiruvi qolgan |
| NOT STARTED | Kengaytirilgan o‘qituvchi imkoniyatlari | Oddiy testlar va o‘qish vaqtini guruhlar bo‘yicha ulashish. Mavzu, savol va to‘lovlarni tahrirlash admin vakolatida qoladi |

## Tekshiruv va ishga tushirish

Node 24 bilan npm run lint, npm run build, npm test (81/81) va git diff --check o‘tdi. Firestore parseri sintaksisni tekshirdi. scripts/pilot-smoke.py ichida klinik mashq sahifasida atlas qidiruvi takrorlangan edi. Dublikat olib tashlandi, atlas tekshiruvi o‘z sahifasida qoldi.

Mahalliy yig‘ishdan so‘ng python scripts/pilot-smoke.py buyrug‘i Chromium orqali tashqi so‘rovlarsiz ishlaydi.

P1 — alohida Firestore emulyatorini demo-bsmi loyihasi, 127.0.0.1:8088 va firestore.rules bilan ishga tushirib, node scripts/teacher-emulator.mjs orqali tekshirish zarur. Sinov administrator, talaba va ikki o‘qituvchini ajratadi. Ruxsatsiz yozish, boshqa o‘qituvchi yozuvini olish, barcha natijalarni o‘qish va ruxsat bekor qilinganidan so‘ng kirish rad etilishi kerak.

P1 — sinov loyihasidagi mavjud indekslarni saqlagan holda case_results uchun teacherId ASC va createdAt DESC indeksini qo‘shish, ruxsatni haqiqiy Firebase sinov akkauntlari bilan tekshirish kerak. Bloklangan yoki isBlocked maydoni yo‘q profilga natijalar ochilmaydi. Ishlab turgan loyihaga qoidalar va indekslar qo‘llanmagan.

**COMPLETED** — Chromium sinovlari 390, 768 va 1440 pikselda o‘tdi. Mehmon o‘qituvchi natijalarini ko‘rmadi. 1440 pikselda mahalliy admin sessiyasi ham tekshirildi.
