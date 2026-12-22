"""Local synthetic student -> teacher -> admin acceptance test."""
import atexit, json, os, subprocess, uuid
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

command = ['node','--import','tsx','pilot/server.ts']
if os.environ.get('BSMI_TEST_PORTABLE')=='1':
    command=['node','build/portable/bsmi-pilot.cjs']
server = subprocess.Popen([*command,'--qa'],
                          stdout=subprocess.PIPE, text=True)
atexit.register(server.terminate)
config = json.loads(server.stdout.readline())
url = config['url']
credentials = {u['uid']:u['password'] for u in config['accounts']}
capture = os.getenv('BSMI_CAPTURE_DIR')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    api = pw.request.new_context(base_url=url)
    assert api.get('/results').status == 401
    assert api.post('/login',data={'uid':'admin','password':'invalid'}).status == 401
    def access(name):
        key=api.post('/login',data={'uid':name,'password':credentials[name]}).json()['key']
        return {'Authorization':'Bearer '+key}
    teacher=access('ustoz')
    student=access('talaba1')
    assert api.post('/results',headers=teacher,data={}).status==403
    row={'id':str(uuid.uuid4()),'index':0,'answers':[1,0],'mode':'choice'}
    for change in [{'teacherId':'admin'},{'answers':[9,1]},{'index':77}]:
        assert api.post('/results',headers=student,data={**row,**change}).status==400
    assert api.post('/logout',headers=student,data={}).ok
    assert api.get('/results',headers=student).status==401
    errors=[]
    def login(name,width):
        page=browser.new_page(viewport={'width':width,'height':920}, service_workers='block')
        page.set_default_timeout(8000)
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).netloc==urlsplit(url).netloc else r.abort())
        page.goto(url)
        page.get_by_label('Login').fill(name)
        page.get_by_label('Parol').fill(credentials[name])
        click(page,'Kirish')
        page.get_by_text('Chiqish',exact=True).wait_for()
        return page
    def click(page,label):
        page.get_by_role('button',name=label,exact=True).click()
    def check(page,name):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if capture:
            page.screenshot(path=os.path.join(capture,name+'.png'),full_page=True)
    tutor=login('ustoz',768)
    tutor.get_by_text('Hozircha natija yo‘q.').wait_for()
    for user,shared in [('talaba1',True),('talaba2',False)]:
        page=login(user,390)
        click(page,'Nervus radialis' if shared else 'Nervus medianus')
        click(page,'Davom etish')
        click(page,'Arteria profunda brachii')
        click(page,'Natijani ko‘rish')
        page.get_by_text('Natija · '+('100%' if shared else '50%'),exact=True).wait_for()
        if shared:
            page.get_by_label('O‘qituvchi kodi').fill('ustoz')
            click(page,'Admin va o‘qituvchi bilan ulashish')
        else:
            click(page,'Natijani admin bilan ulashish')
        page.get_by_text('Natija ulashildi.').wait_for()
        check(page,user)
        page.get_by_text('Ulashilgan natijalar',exact=True).click()
        page.get_by_text('1 talaba · 1 urinish').wait_for()
        assert [r['uid'] for r in api.get('/results',headers=access(user)).json()]==[user]
        click(page,'Chiqish')
        page.get_by_label('Parol').wait_for()
        page.close()
    click(tutor,'Yangilash')
    tutor.get_by_text('1 talaba · 1 urinish').wait_for()
    assert 'talaba2' not in tutor.locator('body').inner_text()
    check(tutor,'ustoz')
    admin=login('admin',1440)
    admin.get_by_text('2 talaba · 2 urinish').wait_for()
    admin.get_by_text('o‘rtacha 75%',exact=False).wait_for()
    check(admin,'admin')
    with admin.expect_download() as dl:
        admin.get_by_text('JSON saqlash').click()
    with open(dl.value.path()) as f:
        assert sorted(r['score'] for r in json.load(f))==[50,100]
    # A student-supplied UID or score must never override session identity or the answer key.
    second=access('talaba2')
    forged={**row,'uid':'admin','score':0}
    assert api.post('/results',headers=second,data=forged).json()=={'score':100}
    assert api.post('/results',headers=second,data=forged).status==409
    assert api.get('/results',headers=second).json()[0]['uid']=='talaba2'
    assert len(api.get('/results',headers=teacher).json())==1
    assert not errors,errors
    browser.close()
    print('PASS · 4 accounts · private/shared results · role isolation · export · logout')
