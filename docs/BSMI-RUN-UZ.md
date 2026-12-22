# BSMI Anatomy · Mahalliy ishga tushirish

[Yangilangan yo‘riqnoma](BSMI-APP-UZ.md). Alohida demo buyrug‘i olib tashlandi.

## Asosiy dastur

Asosiy ilova Firebase xizmatlariga murojaat qilishi mumkin. Sinov uchun alohida loyiha nusxasi, unga mos firebase-applet-config.json va faqat sinov uchun yaratilgan hisoblarni ishlating. Faol bazaga sinov yozuvlarini kiritmang.

1. .env.example dagi kerakli sozlamalarni alohida mahalliy .env fayliga kiriting. ADMIN_SESSION_SECRET uchun kamida 32 belgili tasodifiy qiymat ishlating. Parol bilan kirish uchun ADMIN_USERNAME va ADMIN_PASSWORD ham kerak. Maxfiy qiymatlarni VITE_ nomlari bilan bermang va repozitoriyga qo‘shmang.
2. Ishlab chiqish uchun npm run dev ishlating. Yig‘ilgan versiya uchun npm run build va npm start ishlating. Server 3000-portda barcha interfeyslarni tinglaydi. Sinovni ajratilgan tarmoqda bajaring. Ishlab chiqarish rejimida Secure cookie uchun HTTPS kerak.
3. Asosiy sahifalar /student, /midterm, /cases, /models, /models/eye, /teacher va /admin/login. Server administratori va Firebase ma’lumotlar bazasi administratori alohida tekshiriladi.
4. O‘qituvchi huquqlari uchun [6-bosqich yo‘riqnomasi](BSMI-STAGE-6-UZ.md) bo‘yicha sinov bazasidagi qoidalar va indekslarni tekshiring. Jonli bazaga avtomatik ko‘chirish yo‘q.

## Tekshiruv va ma’lumotlarni tiklash

Python 3.12, Python Playwright va /usr/bin/chromium o‘rnatilgan Linux muhitida quyidagi buyruq mahalliy tekshiruvlarni ketma-ket bajaradi.

```sh
python scripts/verify-local.py
```

Dars manbalari va sxema fayllari uchun yangi fayl nomi va mavjud bo‘lmagan tiklash papkasini tanlang.

```sh
python scripts/content-backup.py lessons-check.zip
python scripts/content-backup.py lessons-check.zip --restore-to lessons-check-restored
```

Arxivga foydalanuvchilar, to‘lovlar, yuklangan fayllar, server kalitlari va bulutdagi baza kirmaydi. Haqiqiy xizmatni tiklash uchun provayder nusxalari alohida tekshirilishi kerak.

## Vercel orqali admin kirishi

Vercel funksiyasi kamida 32 belgili `ADMIN_SESSION_SECRET` sozlangan bo‘lsa, shu qiymatni ishlatadi. Aks holda har bir build uchun alohida 32 bayt tasodifiy kalit yaratiladi. U faqat yopiq server funksiyasida saqlanadi. `build/vercel.cjs` faylini tarqatmang. Bunday rejimda yangi versiyaga o‘tilganda qayta kirish kerak.

Parol rejimi uchun Vercel Production muhitida `ADMIN_USERNAME` va `ADMIN_PASSWORD` zarur. Google rejimi bu ikki sozlamaga bog‘liq emas. Firebase tasdiqlagan admin hisobini tanlang. Brauzer sayt cookie fayllarini saqlashi kerak.

Yopiq funksiyani lokal tekshirish uchun `node scripts/build-vercel.mjs`, so‘ng `node scripts/check-vercel-admin.mjs` ishlating. Tekshiruv vaqtinchalik hisob va imzolangan sinov tokenlaridan foydalanadi.
