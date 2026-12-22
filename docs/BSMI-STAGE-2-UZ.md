# BSMI Anatomy · 4–8-kun ishlari

**Umumiy holat — TESTING. Ommaviy ishga tushirish — BLOCKED.** Natijalar lokal muhitga tegishli. Ishlab turgan bazaga ulanilmadi. 1-bosqich hisobotidagi sessiya, to‘lov va test natijalari bo‘yicha ushbu hujjat yangiroq.

| Ish | Holat | Natija |
|---|---|---|
| Express admin sessiyasi | COMPLETED | Parol bilan kirish, cookie, so‘rovlar cheklovi, chiqish, shu jarayonda eski cookie’ni rad etish HTTP va brauzerda sinaldi. |
| Firebase va Express | TESTING | Google kirishidan keyin server Firebase ID tokeni imzosi, loyiha, muddat, oxirgi kirish va admin vakolatini tekshiradi. Lokal imzolangan sinov tokenlari ishlatildi. Haqiqiy Google OAuth sinovi qolgan. |
| Firebase qoidalari | BLOCKED | Rasmiy parser ikkala faylni o‘qidi. Google emulatorini yuklash HTTP 403 qaytardi. Firestore va Storage huquqlarining amaliy matritsasi tekshirilmagan. |
| Supabase SQL | TESTING | PGlite PostgreSQL dvigatelida sxema, profil triggeri, RLS, begona yozuv, admin va anonim rollar tekshirildi. Supabase auth va storage obyektlari lokal taqlid qilindi. Hosted API va fayl xizmatlari tekshirilmagan. |
| Premium | TESTING | Muddati tugagan, bloklangan, mehmon, bekor qilingan va boshqa shaxsga tegishli xaridlar uchun tekshiruvlar qo‘shildi. Ochiq statik materiallar va barcha API uchun yagona server nazorati hali yo‘q. |
| To‘lov qarori | TESTING | Admin to‘lov panelida tasdiqlash, rad etish va qayta qulflash Firestore tranzaksiyasiga o‘tkazildi. Holat almashishi payment_events ga yoziladi. Hisobning olti oylik umumiy muddati saqlandi. Qaror funksiyasi sinaldi. Tranzaksiya emulator sinovidan o‘tishi kerak. |
| AI chat | TESTING | Server Firebase orqali profilni tekshiradi. Bepul hisobga kuniga besh so‘rov. Shaxsiy kalit va faol obuna ajratiladi. Tashqi model chaqirilmagan. |
| Lokal tiklash | COMPLETED | 22 fayl yangi katalogga tiklandi va asl fayllarga solishtirildi. O‘zgargan fayl rad etildi. Sun’iy PostgreSQL bazasi boshqa klasterda tiklandi. To‘rtta jadval va RLS qayta tekshirildi. |
| Ishlab turgan bazaning zaxirasi | BLOCKED | Bulut nusxasi, real fayllar, tiklash vaqti va ruxsatlar alohida muhitda tekshirilishi kerak. |

## Qayta tekshirish

Node 24 ishlatildi. three va model-viewer versiyalari orasida peer dependency nomuvofiqligi bor. npm ci --legacy-peer-deps --dry-run muvaffaqiyatli o‘tdi. Yangi ish katalogida quyidagilarni bajaring.

```bash
npm ci --legacy-peer-deps
npm run lint
npm test
npm run build
python scripts/pilot-smoke.py
```

64 ta avtomatik test o‘tdi. TypeScript va build muvaffaqiyatli. Vite katta JS fayllari, Firebase importlari va PDF kutubxonasi bo‘yicha ogohlantiradi. Playwright va /usr/bin/chromium kerak. Skript vaqtinchalik lokal server va bir martalik admin parolini yaratadi. Tashqi brauzer so‘rovlari yopiladi. 390, 768 va 1440 px kengliklarda mashqlar, 404 va admin kirish sahifasi sinaldi. 1440 px da parol orqali kirish, dashboard, sessiya va chiqish tekshirildi.

## Zaxira va tiklash

```bash
python scripts/content-backup.py lessons.zip
python scripts/content-backup.py lessons.zip --restore-to restored-lessons
```

Arxiv 19 ta src/data/*.ts fayli, ikki Firebase qoidasi va SQL sxemasini qamraydi. Mavjud arxiv yoki tiklash papkasi ustiga yozmaydi. SHA-256 ro‘yxati arxiv ichida saqlanadi. Arxiv shifrlanmagan. Tashqi fayl ombori, foydalanuvchilar, maxfiy kalitlar va jonli baza unga kirmaydi. Ishonchli nusxani alohida saqlang.

## Chiqarishdan oldin

1. Sinov loyihasida ADMIN_SESSION_SECRET uchun kamida 32 tasodifiy bayt ishlating. Serverda openssl rand -hex 32 orqali yaratish mumkin. Parol usuli uchun ADMIN_USERNAME va ADMIN_PASSWORD ham kerak. Sessiya formati o‘zgargani uchun yangilanishdan keyin qayta kiriladi. Google kirish sessiyasi ko‘pi bilan bir soat, parol sessiyasi sakkiz soat.
2. Firebase admin claim yoki tasdiqlangan asosiy hisobni tekshiring. Parol orqali Express sessiyasi Firebase yoki Supabase huquqlarini avtomatik bermaydi. Supabase uchun server boshqaradigan app_metadata.role kerak. Admin va talaba huquqlarini ajratilgan muhitda solishtiring. Mavjud bazaga supabase-schema.sql ni to‘liq qo‘llamang.
3. Firestore’dagi eski payment hujjatlarining userId va semesterId qiymatlarini, shuningdek tasdiqlangan to‘lovlar bilan purchasedSemesters mosligini tekshiring. Bo‘sh ro‘yxat huquq bekor qilingan deb olinadi. Muddati belgilanmagan eski xaridlar saqlanadi. Eski hujjatlar ko‘chirilmadi. Admin narx va tushumni tasdiqlashdan oldin alohida solishtirishi kerak.
4. Chiqilgan sessiyalar, admin urinishlari va AI hisoblagichlari bitta server xotirasida. Serverless yoki bir nechta instansiya uchun umumiy saqlash talab etiladi. Qolgan generatsiya API larini ham xarajat bo‘yicha alohida cheklash kerak. Sessiya va profil ma’lumotlarini qayta tekshiradigan real qurilma sinovlarini bajaring.
5. Haqiqiy pilot hisoblar yaratilmagan. O‘qituvchi vakolatlari, jonli backend testlari va ilmiy tasdiq qolgan. Pullik xizmat yoqilmadi.

## Asosiy fayllar

- server.ts, server/adminAuth.ts, server/chatAccess.ts, .env.example, package.json va package-lock.json
- src/App.tsx, src/lib/dbService.ts, src/lib/entitlements.ts, src/lib/paymentDecision.ts
- src/pages ichida AdminLogin, AdminDashboard, AnatomyModels, Semester, Presentation va TopicDetail
- firestore.rules, supabase-schema.sql
- tests/access.test.mjs, tests/adminSession.test.mjs, tests/permissions.test.mjs
- scripts/pilot-smoke.py, scripts/content-backup.py, README.md
