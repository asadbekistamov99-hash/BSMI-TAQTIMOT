# BSMI Anatomy SEO / GEO audit

Audit date: 2026-11-29

## Scope

Checked the Vite + React SPA architecture, React Router routes, existing `SEO` usage, `index.html`, Vercel rewrites, public assets, and the Express production fallback. No production deployment, database write, secret, verification token, or analytics identifier was created.

## Initial verified findings

### High

- `index.html` had only a generic title and no fallback description, robots directive, or canonical URL. Search crawlers that do not execute the full SPA could therefore receive weak metadata.
- There was no repository-owned `robots.txt`, `sitemap.xml`, or AI-readable public content guide.
- The existing JSON-LD emitted `EducationalOrganization` for every route, including quizzes, topic pages, and the homepage. That was semantically inaccurate and could create misleading entity data.

### Medium

- Runtime route metadata was present on most public pages through `src/components/SEO.tsx`, but it did not provide a consistent Organization/WebSite/WebPage graph.
- The app uses client-side routing and lazy-loaded pages. This is a crawlability limitation for bots that do not fully execute JavaScript; a full SSR migration would be a separate architectural project and was not introduced in this audit.
- Locale selection is client-side rather than URL-based. True per-language canonical URLs and hreflang alternates cannot be truthfully emitted until localized URL routes exist.

### Not confirmed

- No Lighthouse run was available in the current execution environment, so no Core Web Vitals or numeric SEO score is claimed.
- No Google Search Console, Bing Webmaster Tools, Analytics, or crawler access report was available, so indexing, bot access, ranking, and AI visibility were not assumed.
- No broken-link crawl or external competitor crawl was claimed.

## Implemented changes

- Improved `src/components/SEO.tsx`:
  - stable BSMI Anatomy title and description defaults;
  - canonical URL fallback to `https://bsmianatomy.uz`;
  - consistent robots directives;
  - Open Graph and Twitter metadata including image dimensions and alternate locales;
  - truthful `Organization`, `WebSite`, and `WebPage`/`Article` JSON-LD graph;
  - `lang="uz"` on the document metadata layer.
- Improved `index.html` fallback metadata:
  - `lang="uz"`;
  - descriptive title, description, robots and canonical tags.
- Added `public/robots.txt`:
  - allows public content;
  - disallows `/admin`, `/api/` and `/uploads/`;
  - references the sitemap.
- Added `public/sitemap.xml` for verified public route families only. Authenticated, admin, quiz-instance and dynamic topic URLs were not fabricated.
- Added `public/llms.txt` as an informational public content map. It is not treated as an indexing or AI recommendation guarantee.

## Validation

- `npm run build`: passed.
- `node --test tests/*.test.mjs`: passed, 49 tests, 0 failures.
- `npm run lint`: failed on existing repository-wide JSX type errors (`JSX.IntrinsicElements` missing across many existing `.tsx` files). This is not reported as fixed because it requires a separate TypeScript/React type configuration investigation.

## Files changed

- `src/components/SEO.tsx`
- `index.html`
- `public/robots.txt`
- `public/sitemap.xml`
- `public/llms.txt`
- `SEO_REPORT.md`

## Remaining work / manual actions

1. Deploy the commit and verify these live URLs return the intended files:
   - `https://bsmianatomy.uz/robots.txt`
   - `https://bsmianatomy.uz/sitemap.xml`
   - `https://bsmianatomy.uz/llms.txt`
2. Add `https://bsmianatomy.uz/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
3. Add a real Search Console verification token and Bing verification token through environment/configuration only; no tokens were invented here.
4. Add a real GA4 Measurement ID through environment/configuration only if analytics consent and privacy requirements are satisfied.
5. Run Lighthouse and PageSpeed Insights against the deployed site. Record LCP, INP, CLS and SEO values before making performance claims.
6. Consider URL-based locale routes (`/uz/`, `/ru/`, `/en/`) before implementing hreflang. The current localStorage language switch does not establish separate crawlable translations.
7. Consider SSR/SSG or route prerendering if Search Console inspection shows that important topic content is not rendered for crawlers.

## 30 / 60 / 90 day plan

- 30 days: submit sitemap, inspect indexing, fix discovered 404/redirect/canonical issues, run Lighthouse on mobile and desktop, and verify public metadata with Rich Results and social preview tools.
- 60 days: publish or improve genuinely reviewed anatomy topic pages, add references and update dates, strengthen internal links between semesters, glossary, models, quizzes and presentations, and monitor Search Console queries.
- 90 days: evaluate locale URL architecture, add reviewed FAQ/Article/Course schema only where the visible content supports it, improve the largest performance bottlenecks from field data, and review AI/search citations without claiming guaranteed visibility.

## Safety and accuracy note

No fake reviews, ratings, authors, affiliations, verification tokens, analytics IDs, medical claims, or search rankings were added. The platform remains an educational study aid and should not be presented as a substitute for professional medical advice.
## Lighthouse/performance ishlari — 2026-12-01

Ushbu ishda Lighthouse ballari qayta o‘lchanmadi: muhitda `lighthouse` CLI mavjud emas, `npx` esa registry cache yo‘qligi sabab paketni yuklay olmadi. Shu sababli keyingi ballar o‘ylab topilmagan.

Amalga oshirilgan xavfsiz o‘zgarishlar:

- Vite source map va manual chunking: React core, Firebase, 3D viewer/Three.js, chart, markdown va icon paketlari alohida chunklarga ajratildi.
- Google Fonts importi CSS ichidagi render-blocking `@import`dan preconnect + non-blocking stylesheet yuklashga o‘tkazildi.
- Footer logotipi va related-model thumbnail uchun `width`, `height`, `decoding="async"` qo‘shildi.
- Express response headerlari qo‘shildi: CSP, COOP, HSTS (faqat HTTPS/production), `nosniff`, Referrer-Policy va Permissions-Policy.
- Vercel uchun xavfsizlik headerlari qo‘shildi. CSP production’da avval `Content-Security-Policy-Report-Only` sifatida kuzatiladi, chunki Firebase, Google API, tashqi model iframe’lari va media manbalari mavjud.

Tekshiruv:

- `npm run build`: muvaffaqiyatli.
- `node --test tests/*.test.mjs`: 49/49 muvaffaqiyatli.
- Lokal `GET /`: 200 va xavfsizlik headerlari mavjud.
- `npm run lint`: mavjud repository-wide JSX typing xatolari sabab muvaffaqiyatsiz; buildga ta’sir qilmaydi, lekin alohida TypeScript konfiguratsiya ishidir.

Cheklovlar:

- Real mobil/desktop Lighthouse natijasi uchun Chrome DevTools Lighthouse yoki CI’da `lighthouse` paketini ishga tushirish kerak.
- Firebase va 3D viewer boshlang‘ich shell orqali statik import qilinayotgani uchun ular hali ham yirik chunklar beradi; keyingi bosqichda Firebase’ni App shell’dan to‘liq dinamik ajratish kerak.
- Vercel’da CSP report-only loglari tekshirilgach, buzilmagan direktivalar bilan enforcing CSP’ga o‘tkazish kerak.

Qo‘shimcha Lighthouse ishlari:

- `bsmi.jpg` va beshta atlas backdrop WebP formatiga o‘tkazildi; 634 KB logo 87 KB, backdrop rasmlar esa 47–82 KB oralig‘iga tushdi.
- `llms.txt` markdown link formatiga keltirildi va ARD `/.well-known/ard.json` manifesti qo‘shildi.
- Kontrast muammolari uchun light-surface ranglari WCAG AA qiymatlariga yaqinlashtirildi; mobil menyu, logout va profil yopish tugmalariga aniq `aria-label` berildi.
- Home sahifasiga minimal layout rezervi berildi; bu dinamik ma’lumotlar kelganda footer sakrashini kamaytiradi.

Lokal production bundle auditida Lighthouse 13.6 natijasi muhit tarmog‘i cheklangan holatda mobile Performance 20, desktop Performance 57, Accessibility 96/95, Best Practices 96, LCP 15.3/3.4 s va CLS 0.53/0.43 bo‘ldi. Bu production domenining yakuniy natijasi emas: Firebase/Google tashqi so‘rovlari lokal muhitda tunnel xatolari bilan qaytdi va Lighthouse buni LCP/console hisobiga qo‘shdi. 100% deb e’lon qilishdan oldin deploy qilingan URL’da Chrome Lighthouse bilan qayta o‘lchash shart.
