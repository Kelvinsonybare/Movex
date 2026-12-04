"""Optional browser smoke test. Requires Playwright and an installed Chromium browser."""
import os,sys,tempfile,subprocess,time,re,json,urllib.request
from pathlib import Path
from email import policy
from email.parser import BytesParser
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as data:
 env=dict(os.environ,MOVEX_DATA=data,MOVEX_BASE_URL='http://localhost:8000');env.pop('MOVEX_ENV',None);env.pop('SMTP_HOST',None)
 server=subprocess.Popen([sys.executable,str(ROOT/'app.py')],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 try:
  for _ in range(50):
   try:urllib.request.urlopen('http://localhost:8000/api/session');break
   except Exception:time.sleep(.1)
  with sync_playwright() as p:
   executable=os.environ.get('CHROMIUM_EXECUTABLE')
   browser=p.chromium.launch(headless=True,**({'executable_path':executable} if executable else {}),args=['--no-sandbox'])
   page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   base='http://localhost:8000'
   for route in ['/','/services','/how-it-works','/business','/about','/contact','/faq','/track','/login','/register','/forgot-password','/reset-password','/verify-email']:
    page.goto(base+route);page.wait_for_selector('#main');assert page.locator('h1').count()==1,route
   page.goto(base+'/register');page.get_by_label('Full name',exact=True).fill('Synthetic Browser Account');page.get_by_label('Email address',exact=True).fill('browser@example.test');page.locator('[name=password]').fill('A browser test passphrase 42');page.locator('[name=confirm_password]').fill('A browser test passphrase 42');page.get_by_role('button',name='Create account').click();page.wait_for_url('**/dashboard');page.wait_for_selector('#order-rows',state='attached')
   mail=sorted((Path(data)/'dev-outbox').glob('*-verify.eml'))[-1];msg=BytesParser(policy=policy.default).parsebytes(mail.read_bytes());token=re.search(r'token=([A-Za-z0-9_-]+)',msg.get_content()).group(1)
   page.goto(base+'/verify-email?token='+token);page.get_by_role('button',name='Verify my email').click();page.wait_for_function("() => document.querySelector('.form-message').textContent.includes('verified')")
   page.goto(base+'/dashboard/new');page.wait_for_selector('#booking-form');page.locator('[name=pickup]').fill('Sample pickup street address');page.locator('[name=recipient]').fill('Synthetic Recipient');page.locator('[name=phone]').fill('0000000000');page.locator('[name=destination]').fill('Sample destination street address');page.get_by_role('button',name='Review delivery request').click();page.get_by_role('button',name='Confirm & save request').click();page.wait_for_url('**/dashboard/shipments?created=*');page.wait_for_selector('dialog[open]');page.get_by_role('button',name='Close',exact=True).click()
   # Confirm every dashboard route loads, and every generated internal link has a server route.
   dashboard=['/dashboard','/dashboard/shipments','/dashboard/new','/dashboard/addresses','/dashboard/notifications','/dashboard/support','/dashboard/settings','/dashboard/security']
   links=set()
   for width in [1440,390]:
    page.set_viewport_size({'width':width,'height':1000})
    for route in ['/','/services','/login','/register']+dashboard:
     page.goto(base+route);page.wait_for_selector('#main');page.wait_for_timeout(150)
     assert page.evaluate('() => document.documentElement.scrollWidth <= window.innerWidth'),f'Overflow: {route} at {width}'
     links.update(page.locator('a[href^="/"]').evaluate_all('(els)=>els.map(e=>e.getAttribute("href"))'))
   for link in links:
    response=page.request.get(base+link);assert response.status==200,(link,response.status)
   # Save inspection screenshots in a temporary folder, not as user deliverables.
   screenshots=Path(os.environ.get('MOVEX_SCREENSHOTS',str(ROOT/'_screenshots')));screenshots.mkdir(exist_ok=True)
   page.set_viewport_size({'width':1440,'height':1000})
   for route,name in [('/','home'),('/login','login'),('/dashboard','dashboard')]:
    page.goto(base+route);page.wait_for_selector('#main');page.wait_for_timeout(200);page.screenshot(path=str(screenshots/(name+'.png')),full_page=True)
   page.set_viewport_size({'width':390,'height':844});page.goto(base+'/dashboard');page.wait_for_selector('#order-rows',state='attached');page.screenshot(path=str(screenshots/'mobile-dashboard.png'),full_page=True)
   assert not errors,errors
   print('PASS: registration, verification, booking review/save, 13 public routes, 8 dashboard routes, desktop/mobile overflow checks, '+str(len(links))+' internal links, no JavaScript page errors.')
   browser.close()
 finally:server.terminate();server.wait(timeout=5)
