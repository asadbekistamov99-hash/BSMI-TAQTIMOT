# BSMI Anatomy · 20–23-kunlar

**TESTING** — mahalliy atlas va o‘quv materiallari. Ishlab turgan server, to‘lov xizmatlari va haqiqiy talabalar bazasiga o‘zgartirish kiritilmadi.

| Holat | Ish va fayllar | Natija |
|---|---|---|
| COMPLETED | src/pages/EyeAtlas.tsx, src/App.tsx | /models/eye sahifasida Three.js orqali yaratilgan ko‘z kesimi. 8 lotincha nom, o‘zbek, rus va ingliz izohlari, aylantirish, masshtab va tiklash. WebGL 2 yo‘qolsa SVG rejimi ishlaydi. |
| COMPLETED | src/pages/AnatomyModels.tsx, src/pages/TopicDetail.tsx | Atlasdan va 3-semestr 8-mavzudan kirish. Qidiruvda tutuq belgilari, uch tildagi tavsiflar, mavjud pin nomlari va mavzu xaritasi hisobga olinadi. URL ikki marta dekodlanishi tuzatildi. Inglizcha nomni lotincha deb berish olib tashlandi. |
| COMPLETED | src/components/ActivityTracker.tsx, PomodoroTimer.tsx, DailyRevisionReminder.tsx | Sahifa nomi va mobil ekranda taymer hamda eslatmalarning joylashuvi moslandi. |
| TESTING | src/pages/AnatomyModels.tsx | P1 — pending ariza yuborilishi bilan vaqtincha huquq berish olib tashlandi. Eski to‘lovni tekshirish dbService ichida avvaldan mavjud. Jonli to‘lov bajarilmadi. Sinov muhitida pending, tasdiqlash va bekor qilishni birgalikda tekshirish qolgan. |
| TESTING | scripts/pilot-smoke.py | Chromium dasturiy WebGL bilan 390, 768, 1440 pikselda sinovdan o‘tdi. Haqiqiy telefon va planshetlarda unumdorlik tekshiruvi qolgan. |
| IN PROGRESS | Anatomik materiallar | P1 — kesim shartli, miqyos va ko‘ruv nervi chiqish nuqtasi soddalashtirilgan. OpenStax A&P 2e §14.1 qo‘shimcha o‘qish uchun berilgan. Kafedra o‘qituvchisi geometriya va tarjimalarni tekshirishi kerak. |
| NOT STARTED | Tashqi resurslarni jonli tekshirish | 65 ta Sketchfab havolasi va bitta tashqi GLB namunasining ishlashi hamda litsenziyalarini tekshirish qolgan. Mahalliy GLB fayllari topilmadi. |

## Tekshiruv

Node 24 muhitida npm run lint, npm test (78/78), npm run build va git diff --check muvaffaqiyatli. TypeScript birinchi tekshiruvda material turi massiv ham bo‘lishi mumkinligini ko‘rsatdi. Geometriya uchun ishlatilgan yagona material turi aniqlashtirildi.

Yig‘ilgandan so‘ng python scripts/pilot-smoke.py buyrug‘i lokal serverdan foydalanadi. Tashqi so‘rovlar bloklanadi. 3D tasvirning o‘zgarishi, sozlamalarni tiklash, tanlangan tuzilma izohi, WebGL konteksti yo‘qolishi va 2D rejimi uch o‘lchamda tekshirildi. Shu uch o‘lchamda mavzu filtri va uch tildagi qidiruv alohida ham tekshirildi. Sinovda haqiqiy foydalanuvchi qatnashmadi.
