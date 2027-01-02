# Pullik kontent himoyasi

Dars matni, nazorat savollari javobi, testlar va video havolalar `server/content/` papkasida. Brauzerga faqat mavzu sarlavhalari (`src/data/topicOutlines.ts`) chiqadi. Server har bir so‘rovda Google tokenini va `users/{uid}` dagi obunani tekshiradi (`server/contentAccess.ts`).

`src/` ichidan `server/content/` ni import qilmang: fayl ochiq JavaScript’ga tushadi. Buni `tests/paidContent.test.mjs` tekshiradi. Sarlavha o‘zgarsa: `npx tsx scripts/build-outlines.mjs`.

## Ishga tushirish tartibi

Tartib muhim: qoidalar eski saytda e’lon qilinsa, qidiruv va taqdimotlar ishlamay qoladi.

1. Yangi sayt versiyasi jonli bo‘lsin.
2. Firebase Console → Firestore → `ai-studio-05537508-…` bazasi (`(default)` emas) → Rules: `firestore.rules` ni joylab, Publish.
3. Firebase Console → Storage → Rules: `storage.rules` ni joylab, Publish.
4. Supabase → SQL Editor:

```sql
drop policy if exists "Barcha mavzularni ko'ra oladi" on public.topics;
drop policy if exists "Barcha testlarni ko'ra oladi" on public.quizzes;
drop policy if exists "Storage: Public Read Access" on storage.objects;
create policy "Storage: Public Read Access" on storage.objects for select
  using (bucket_id = 'atlas_models' or (bucket_id in ('videos', 'presentations', 'lectures', 'payments')
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));
```

5. GitHub → Settings → Danger Zone → Change visibility → Private. Ochiq repozitoriyda savollar va javoblar tarixi bilan ko‘rinadi.

## Nima himoyalanmaydi

- Fayl havolasini olgan odam uni boshqaga yuborsa, fayl ochiladi (Firebase havolasi o‘z tokeniga ega, Supabase bucketlari ochiq).
- Obunachi o‘zi ko‘rgan matnni nusxalashi mumkin.
- Repozitoriy ochiq turgan davrda olingan nusxalar qaytarib olinmaydi.
- 3D modellar va lug‘at ochiq qoldirilgan.

Qoidalarni tekshirish: Firestore emulyatori 127.0.0.1:8088 da ishlayotganda `node scripts/content-emulator.mjs`.
