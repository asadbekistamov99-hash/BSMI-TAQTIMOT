# Asosiy ilova · joriy tekshiruv

[O‘rnatish](BSMI-APP-UZ.md). Oldingi pilot alohida sinov sifatida arxivlangan. npm run pilot buyrug‘i olib tashlandi. Ishlab turgan server o‘zgartirilmadi.

| Holat | O‘zgarish va fayllar |
|---|---|
| COMPLETED | package.json, scripts/package-app.mjs, README.md, scripts/verify-local.py. Asosiy frontend va Express serveri Node.js 24 bilan alohida papkada ishga tushdi. ZIP serveriga sessiyasiz admin so‘rovi 401 qaytardi. Kabinet va klinik mashq ochildi. |
| TESTING | src/App.tsx, src/lib/firebase.ts, src/components/StudentLogin.tsx, Navbar.tsx, BiometricFaceGate.tsx, src/pages/Student.tsx va AiAssistant.tsx. Sun’iy profil yaratish olib tashlandi. Firebase email orqali ro‘yxatdan o‘tish, kirish va parol tiklash ulandi. Shakllar va parollar mos kelmasligi sinaldi. Google va email bilan haqiqiy kirish tasdiqlanmadi. |
| TESTING | src/lib/study.ts, attemptSync.ts, src/components/HistorySync.tsx va firestore.rules. Faqat shaxsiy urinish ballari, sana va mavzu metama’lumotlari sinxronlanadi. Yangi IDli eski lokal natijalar kabinet ochilganda birlashtiriladi. Faol vaqt mahalliy. |
| COMPLETED | src/lib/adminMetrics.ts, src/pages/AdminDashboard.tsx va server.ts. Sun’iy daromad, talabalar, reyting, so‘rovlar va kechikishlar olib tashlandi. UZS va boshqa valyutalar birga qo‘shilmaydi. AI xatosi muvaffaqiyatli javob sifatida qayd qilinmaydi. |
| TESTING | src/data/anatomyModels.ts, semester1TopicsData.ts, src/pages/Atlas.tsx, src/components/Anatomy3DSuite.tsx, server.ts. Eskirgan demo havolalari, avtomatik almashtirish va mosligi tekshirilmagan nuqtalar olib tashlandi. 65 tashqi modelning jonli mavjudligi tekshirilmadi. Fayl proksisi faqat ruxsat etilgan HTTPS manbalarga murojaat qiladi va avtomatik boshqa manzilga o‘tmaydi. |
| BLOCKED | Firestore emulyatori uchun HTTP 403. scripts/teacher-emulator.mjs ichida tarix va rollar tekshiruvlari bor. Qoida va indekslar jonli loyihaga joylanmadi. |
| NOT STARTED | Haqiqiy ishtirokchilar bilan sinov va tashqi tibbiy ekspertiza. |

npm test 88/88, TypeScript, build, git diff --check, 390/768/1440 pikselda scripts/pilot-smoke.py, ZIP yaxlitligi va 23 faylni tiklash sinovi o‘tdi. tests/adminMetrics.test.mjs, adminSession.test.mjs, attemptSync.test.mjs, modelCatalog.test.mjs tarkibida yangi tekshiruvlar bor. Darslardagi 1161 savolda format xatosi aniqlanmadi.

Ommaviy ishga tushirishdan oldin Firebase Auth, huquqlar, premium, AI xizmatlari, haqiqiy zaxiradan tiklash hamda o‘quv materiallarini tekshirish qolgan. Pullik xizmatlar yoqilmadi.
