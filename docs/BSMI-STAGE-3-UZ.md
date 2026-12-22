# 9–13-kun · Talaba kabineti va oraliq nazorat

## Foydalanish

1. Menyudan **Kabinet** havolasini oching. Bevosita manzil `/student`.
2. Semestrni tanlang yoki test nomini qidiring. Foiz barcha tanlangan urinishlardagi to‘g‘ri javoblar yig‘indisini jami savollarga bo‘lish orqali hisoblanadi. Grafik eng yangi yetti urinishni ko‘rsatadi. O‘rganilgan mavzular talabalar o‘zlari tugallangan deb belgilagan darslardir.
3. **Oraliq nazorat mashqi** havolasi `/midterm` sahifasini ochadi. Mehmon to‘rtta klinik savol bilan mashq qiladi. Faol semestr obunasi bo‘lsa, shu semestrdan 10, 30 yoki 50 savol tanlanadi.
4. Javobni tanlang. Oldingi savolga qaytib javobni o‘zgartirish mumkin. Yakunda ball, foiz, takrorlash kerak bo‘lgan mavzular va izohlar chiqadi. Natijalar rasmiy bahoga kirmaydi.
5. Mashq tugagach, **Tarixni ko‘rish** tugmasi orqali kabinetga qayting. Testni boshqatdan boshlash uchun uning tarixdagi nomini bosing. Alohida javoblar tahlilini natija sahifasidan chiqishdan oldin ko‘ring.

## Saqlash va cheklovlar

- Mavjud anatomy_quiz_history va anatomy_completed_topics yozuvlari o‘qiladi. Avvalgi 40 yozuv chegarasi olib tashlandi. Eski versiya allaqachon o‘chirgan tarix tiklanmaydi.
- Kirgan talabaning test natijalari va faol vaqti shu qurilmadagi brauzerda, UID bo‘yicha ajratib saqlanadi. Mehmon uchun sessionStorage ishlatiladi. Tarix yozish imkonsiz bo‘lsa, sahifada ogohlantirish chiqadi.
- Faol vaqt faqat o‘quv va mashq sahifalarida, oyna faol va ko‘rinib turganda yig‘iladi. Bir daqiqalik harakatsizlikdan keyin hisoblash to‘xtaydi. Statistikada bu raqam barcha semestrlar uchun umumiy. O‘tmishdagi vaqt taxmin qilinmaydi.
- Savollar mavjud dars bankidan olinadi. Savollar va variantlar tartibi aralashtiriladi. Har bir variantning javob kaliti saqlanadi. 50 savolli nazorat bir semestrning bir nechta mavzusini qamraydi. Har mavzuda 50 ta noyob savol borligi anglashilmaydi.
- Mustaqil ilmiy tekshiruv va o‘qituvchi tasdig‘i qolgan. Mashqlar o‘zbekcha. Yangi sahifalarning boshqa tillarga tarjimasi va qurilmalararo tarix sinxronlash hali yakunlanmagan. Bank mijoz dasturiga kiradi, shu sabab u nazorat qilinadigan rasmiy imtihon uchun mos emas.

## Kod va sinovlar

| Ish | Holat | Fayllar |
|---|---|---|
| Kabinet, menyu, profil va qidiruv | TESTING | src/App.tsx, src/pages/Student.tsx, src/components/Navbar.tsx, src/components/GlobalSearch.tsx |
| Faol vaqt va sahifa nomlari | TESTING | src/components/StudyClock.tsx, src/components/ActivityTracker.tsx |
| Tarix, ball va javob kalitlari | TESTING | src/lib/study.ts, src/pages/QuizPage.tsx |
| Oraliq nazorat | TESTING | src/pages/Midterm.tsx |
| Avtomatik tekshiruv | COMPLETED | tests/study.test.mjs, scripts/pilot-smoke.py |

`npm test` orqali 69 ta test ishlaydi. `npm run lint` va `npm run build` dan so‘ng `python scripts/pilot-smoke.py` lokal Chromium sinovini ishga tushiradi. Testlar tashqi xizmatlarga ulanmaydi.

## Sinovda topilgan muammolar

- 1440 px ekranda qo‘shimcha havola menyuni kengaytirib yubordi. Navbar va GlobalSearch joylashuvi moslashtirildi. Kichik ekranlarda kabinetga ochiladigan menyudan kiriladi.
- Suzuvchi taymer mobil statistikani to‘sdi. src/components/PomodoroTimer.tsx kabinet va mashq sahifalarida taymerni kontentdan keyin chiqaradi.
- Bir xil ball bilan tez takrorlangan urinishlar avval bitta deb olinardi. Test tugaganda alohida ID bilan yoziladi. Og‘zaki savollar foizga qo‘shilmaydi.
- Profil fon rejimida yangilanganda test qayta boshlanishi mumkin edi. Endi test mavzu, hisob yoki kirish huquqi o‘zgarganda qayta yuklanadi. Eskirgan so‘rov natijalari qo‘llanmaydi.

## Takroriy sinov protokoli

- 390, 768, 1440 px oynalarda klinik mashq, kabinet, 4 savolli namuna, javobni qayta tanlash, sahifani yangilab tarixni tekshirish, faol vaqt, semestr filtri, qidiruv, 404 va admin kirish ekranini tekshiring.
- 1440 px oynada vaqtinchalik admin sessiyasida 3-semestr uchun 50 savolni yakunlang. 50 ta izoh va kabinetdagi yangi yozuvni tekshiring. Testdan so‘ng sessiyadan chiqing.
- Keyingi sinov uchun maxsus talaba hisobida obuna, haqiqiy mavzu testi, yakunlangan darslar, boshqa qurilmada ko‘rinish va maxfiylikni tekshirish zarur.
