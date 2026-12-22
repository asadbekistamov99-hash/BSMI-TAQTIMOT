"""Start a loopback server from npm run build. Block all external service traffic."""
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import os, secrets, subprocess, atexit

# Ephemeral credentials, no provider credentials and no production listener.
password = secrets.token_urlsafe(32)
server = subprocess.Popen(['node', '-e', """
require('./build/server.cjs').createServerApp().then(app=>{
  const listener=app.listen(0,'127.0.0.1',()=>console.log('PORT='+listener.address().port))
})
"""], stdout=subprocess.PIPE, text=True, env={
    'PATH':os.environ['PATH'], 'NODE_ENV':'production', 'VERCEL':'1',
    'ADMIN_USERNAME':'pilot', 'ADMIN_PASSWORD':password,
    'ADMIN_SESSION_SECRET':secrets.token_urlsafe(48), 'DOTENV_CONFIG_PATH':'/dev/null'
})
atexit.register(server.terminate)
port = next(line.strip()[5:] for line in server.stdout if line.startswith('PORT='))
host = '127.0.0.1:' + port
base = 'http://' + host

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--enable-unsafe-swiftshader'])
    for width in (390, 768, 1440):
        page = browser.new_page(viewport={'width':width, 'height':860}, service_workers='block')
        page.route('**/*', lambda r: r.continue_() if urlsplit(r.request.url).netloc == host else r.abort())
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)[:125]))
        page.set_default_timeout(12000)
        page.goto(base + '/models?model=%25&topic=sem_3_top_8',wait_until='domcontentloaded')
        def click(label):
            page.get_by_role('button', name=label,exact=True).click()
        try:
            search = page.get_by_placeholder("Model qidirish", exact=False)
            eye = page.locator("h3").filter(has_text="Ko'z anatomiyasi (ko'ruv nervi)")
            search.fill("zzzz-missing-model")
            eye.wait_for(state="hidden")
            for term in ("Ko‘z anatomiyasi", "строение глазного яблока", "cranial nerve II"):
                search.fill(term)
                eye.wait_for()
            page.locator('a[href="/models/eye"]').first.click()
            click('Cornea')
            page.get_by_text('Shox parda',exact=False).first.wait_for()
            view = page.locator('canvas[aria-label="Bulbus oculi 3D"]')
            view.wait_for()
            sliders = page.locator('main input[type=range]')
            before = view.screenshot()
            sliders.first.press('End')
            sliders.last.press('End')
            page.get_by_text('180%',exact=False).first.wait_for()
            assert before != view.screenshot()
            click('Tiklash')
            assert sliders.first.input_value() == '18' and sliders.last.input_value() == '100'
            click('Retina')
            page.evaluate('window.scrollTo(0,0)')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if os.environ.get('BSMI_CAPTURE_DIR'):
                page.screenshot(path=os.path.join(os.environ['BSMI_CAPTURE_DIR'], f'atlas-{width}.png'),animations='disabled')
            view.evaluate("el => el.dispatchEvent(new Event('webglcontextlost'))")
            page.locator('svg[aria-label="Bulbus oculi"]').wait_for()
            click('Lens')
            page.get_by_text('Ko‘z gavhari',exact=False).first.wait_for()
            print(width, 'atlas 3D and 2D passed')
            page.goto(base + '/cases',wait_until='domcontentloaded')
            click('Nervus radialis')
            click('Davom etish')
            click('Arteria profunda brachii')
            click('Natijani ko‘rish')
            page.get_by_text('Natija · 100%',exact=True).wait_for()
            click('Tunda barmoqlar uvishishi')
            click('Nervus ulnaris')
            page.get_by_text('Xato.',exact=False).first.wait_for()
            click('Davom etish')
            click('Canalis carpi')
            click('Natijani ko‘rish')
            page.get_by_text('Natija · 50%',exact=True).wait_for()
            assert page.evaluate('document.documentElement.scrollWidth') <= width
            click('Qayta ishlash')
            page.get_by_role('button', name='Nervus medianus',exact=True).wait_for()
            click('Kurak cheti bo‘rtib chiqadi')
            click('Erkin javob')
            field = page.get_by_label('Anatomik tuzilma nomini yozing')
            field.fill('N. radialis yoki N. axillaris')
            click('Tekshirish')
            page.get_by_text('Javob aniq emas.',exact=False).first.wait_for()
            field.fill('Nervus thoracicus longuss')
            page.get_by_placeholder('Vaziyatdagi ikkita belgini izohlang').fill('Qanotsimon kurak devorga tiralganda bilinadi')
            click('Tekshirish')
            click('Javobni tasdiqlash')
            assert page.get_by_text('Tilga olindi',exact=False).count()==2
            click('Davom etish')
            field.fill('oldingi tishsimon mushak')
            click('Tekshirish')
            click('Natijani ko‘rish')
            page.get_by_text('Natija · 100%',exact=True).wait_for()
            assert not page.get_by_text('Natijani admin bilan ulashish').count()
            assert 'longuss' not in page.evaluate('JSON.stringify(sessionStorage)')
            click('Yuqori labda sezgi pasayishi')
            click('Erkin javob')
            field.fill('V2')
            click('Tekshirish')
            click('Davom etish')
            field.fill('Yumaloq teshik')
            if os.environ.get('BSMI_CAPTURE_DIR'):
                page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
                page.screenshot(path=os.path.join(os.environ['BSMI_CAPTURE_DIR'], f'cases-{width}.png'),full_page=True,animations='disabled')
            click('Tekshirish')
            click('Natijani ko‘rish')
            page.get_by_text('Natija · 100%',exact=True).wait_for()
            assert page.evaluate('document.documentElement.scrollWidth') <= width
            if width < 1280:
                click('Menyuni ochish')
            page.locator('a[href="/student"]:visible').first.click()
            page.get_by_text('Klinik mashq · Yuqori labda sezgi pasayishi',exact=True).wait_for()
            click('Ro‘yxatdan o‘tish')
            page.locator('input[name=email]').fill('study@example.invalid')
            page.locator('input[name=password]').fill('test-only-A')
            page.locator('input[name=repeat]').fill('test-only-B')
            click('Hisob yaratish')
            page.get_by_text('Parollar mos kelmadi.',exact=True).wait_for()
            click('Parolni tiklash')
            page.get_by_role('button',name='Havola olish').wait_for()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.get_by_role('link',name='Oraliq nazorat mashqi').click()
            click('Mashqni boshlash')
            assert page.get_by_role('button', name='Keyingi', exact=True).is_disabled()
            for i in range(4):
                page.locator('section button[aria-pressed]').first.click()
                if i == 1:
                    click('Oldingi')
                    assert page.locator('section button[aria-pressed=true]').count()==1
                    click('Keyingi')
                click('Keyingi' if i<3 else 'Yakunlash')
            page.get_by_role('link',name='Tarixni ko‘rish').click()
            page.get_by_text('Klinik mashq · Namuna',exact=True).wait_for()
            page.reload()
            page.get_by_text('Klinik mashq · Namuna',exact=True).wait_for()
            assert page.evaluate('document.documentElement.scrollWidth') <= width
            assert page.evaluate("Number(sessionStorage.getItem('bsmi_study_ms_guest'))") > 0
            if os.environ.get('BSMI_CAPTURE_DIR'):
                page.screenshot(path=os.path.join(os.environ['BSMI_CAPTURE_DIR'], f'kabinet-{width}.png'),animations='disabled')
            click('1-semestr')
            page.get_by_text('Bu tanlov bo‘yicha natija yo‘q.',exact=True).wait_for()
            click('Barchasi')
            page.get_by_role('searchbox',name='Test nomi').fill('Unknown')
            page.get_by_text('Bu tanlov bo‘yicha natija yo‘q.',exact=True).wait_for()
            page.locator('a[href="/teacher"]').first.click()
            page.get_by_text('O‘qituvchi hisobi bilan tizimga kiring.',exact=True).wait_for()
            assert not page.get_by_text('Klinik mashqlar natijalari',exact=True).count()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            print(width, 'teacher guest isolation passed')
            page.goto(base + '/unlisted-pilot-page')
            page.get_by_text('Sahifa topilmadi', exact=True).wait_for()
            page.goto(base + '/admin')
            page.wait_for_url('**/admin/login')
            page.locator('input[type=password]').first.wait_for()
            if width == 1440:
                page.locator('input[type=text]').first.fill('pilot')
                page.locator('input[type=password]').first.fill(password)
                page.locator('button[type=submit]').first.click()
                page.wait_for_url('**/admin')
                page.get_by_text("Google bilan bog'lash",exact=True).first.wait_for()
                assert page.evaluate("async () => (await fetch('/api/admin/session')).status") == 200
                click('Klinik natijalar')
                page.get_by_text('Natijalar uchun Firebase admin hisobi bilan kiring.',exact=True).wait_for()
                page.goto(base + '/midterm')
                page.locator('select option[value="3"]').first.wait_for(state='attached')
                page.get_by_role('combobox',name='Mashq turi').select_option('3')
                click('50')
                click('Mashqni boshlash')
                page.get_by_text('1 / 50', exact=True).wait_for()
                for index in range(50):
                    page.locator('section button[aria-pressed]').first.click()
                    click('Keyingi' if index < 49 else 'Yakunlash')
                assert page.locator('section details').count() == 50
                page.get_by_role('link',name='Tarixni ko‘rish').click()
                click('3-semestr')
                page.get_by_text('3-semestr · Oraliq nazorat mashqi',exact=True).wait_for()
                assert page.evaluate("async () => (await fetch('/api/admin/logout',{method:'POST'})).status") == 204
                assert page.evaluate("async () => (await fetch('/api/admin/session')).status") == 401
            assert not errors, errors
            print(width,'PASS')
        except Exception:
            print(page.locator('body').inner_text()[:490])
            raise
        finally:
            page.close()
    browser.close()
