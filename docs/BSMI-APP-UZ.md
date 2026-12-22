# BSMI Anatomy · Asosiy dastur

**TESTING** — ushbu paket asosiy React ilovasi va Express serverini o‘z ichiga oladi. Demo hisoblar va sun’iy statistika yo‘q. Internetdagi serverga nashr qilinmagan.

## ZIP fayldan ishga tushirish

1. Node.js 24 o‘rnatilgan kompyuterda arxivni bo‘sh papkaga oching.
2. Shu papkada terminaldan quyidagi buyruqni bajaring.

```sh
node server.cjs
```

3. Brauzerda http://localhost:3000 manzilini oching. Server faqat shu kompyuterda ishlaydi. To‘xtatish uchun Ctrl+C bosing.
4. /student sahifasida Google orqali yoki email bilan hisob oching. Bu asosiy ilova bo‘lgani uchun autentifikatsiya va ma’lumotlar Firebase loyihasiga bog‘lanadi. Sinov loyihasisiz real talaba ma’lumotlarini kiritmang.
5. /cases klinik mashqlar, /midterm oraliq nazorat, /models atlas, /models/eye ko‘z kesimi, /teacher o‘qituvchi kabineti, /admin/login boshqaruv paneli.

## Tashqi xizmatlar

- Firebase konfiguratsiyasi yig‘ish paytida frontendga kiritiladi. Boshqa loyiha uchun manba kodidagi firebase-applet-config.json faylini almashtirib qayta yig‘ish kerak. ZIP ichidagi JSON faylni tahrirlashning o‘zi yetmaydi.
- Firebase Authentication ichida Google, Email/Password va localhost domeni ruxsatini tekshirish kerak. Parolni tiklash orqali haqiqiy xat yuboriladi.
- Firestore uchun paketdagi firestore.rules va firestore.indexes.json, Storage uchun storage.rules avval ajratilgan loyihada tekshiriladi. Ularni avtomatik qo‘llash yo‘q. Yangi study_attempts qoidasi ishga tushmaguncha test natijalari brauzerda qoladi. Kabinetda qayta tekshirish mumkin. Saqlangan ballar o‘zlashtirish uchun, rasmiy imtihon natijasi sifatida tasdiqlanmagan.
- Server uchun maxfiy qiymatlar paketga kiritilmagan. Admin sessiyasi uchun .env faylida kamida 32 belgili tasodifiy ADMIN_SESSION_SECRET talab qilinadi. Parol bilan kirish uchun ADMIN_USERNAME va ADMIN_PASSWORD kerak. Firebase huquqlari alohida tekshiriladi. Ommaviy muhitda HTTPS ishlatiladi.
- AI chat tashqi provayder kalitiga bog‘liq. Pullik so‘rovlar faqat xarajatga ruxsat olingandan keyin yoqiladi. Klinik mashqlardagi mahalliy termin tanish va ball hisoblash uchun tashqi kalit kerak emas.
- Mahalliy uploads papkasidagi fayllar, bazalar va pullik obuna ma’lumotlari arxivda yo‘q. Ularni mavjud tizimdan o‘chirmang.

## Manbadan yig‘ish

Node.js 24 bilan npm ci, npm run build va npm start buyruqlarini bajaring. Manbadan npm start barcha interfeyslarda 3000-portni tinglaydi. Faqat mahalliy paket yaratish uchun yig‘ishdan keyin node scripts/package-app.mjs build/full-app buyrug‘ini bajaring. Chiqish papkasi yangi bo‘lishi kerak.

## Hali ochiq ishlar

Firebase Auth orqali haqiqiy hisob sinovi, Firestore va Storage ruxsatlari, jonli baza zaxirasi, to‘lov provayderi, tashqi modellar va tibbiy ekspertiza tasdiqlanmagan. Platformaning barcha funksiyalari ishga tushirilgan deb baholanmaydi.
