"""Isolated WSGI integration tests; uses a temporary database and synthetic records."""
import os,tempfile,unittest,json,io,re,time
from pathlib import Path
from urllib.parse import urlsplit
from email import policy
from email.parser import BytesParser
TEMP=tempfile.TemporaryDirectory();os.environ['MOVEX_DATA']=TEMP.name
os.environ.pop('MOVEX_ENV',None);os.environ.pop('SMTP_HOST',None)
import app
class Client:
 def __init__(self):self.cookie='';self.csrf='';self.ip='127.0.0.1'
 def request(self,path,method='GET',data=None,csrf=True,origin=None):
  u=urlsplit(path);raw=json.dumps(data or {}).encode();env={'REQUEST_METHOD':method,'PATH_INFO':u.path,'QUERY_STRING':u.query,'wsgi.input':io.BytesIO(raw),'CONTENT_LENGTH':str(len(raw)),'CONTENT_TYPE':'application/json','HTTP_COOKIE':self.cookie,'REMOTE_ADDR':self.ip}
  if csrf:env['HTTP_X_CSRF_TOKEN']=self.csrf
  if origin:env['HTTP_ORIGIN']=origin
  result={}
  def start(status,headers):result.update(status=int(status.split()[0]),headers=dict(headers))
  body=b''.join(app.application(env,start));result['body']=body
  if 'Set-Cookie' in result['headers']:self.cookie=result['headers']['Set-Cookie'].split(';')[0]
  try:
   result['json']=json.loads(body)
   if 'csrf' in result['json']:self.csrf=result['json']['csrf']
  except ValueError:pass
  return result
 def bootstrap(self):return self.request('/api/session')
 def register(self,email):
  self.bootstrap();return self.request('/api/register','POST',{'name':'Test Account','email':email,'password':'A long test passphrase 42'})
 def token(self,kind):
  files=sorted((Path(TEMP.name)/'dev-outbox').glob('*-'+kind+'.eml'));msg=BytesParser(policy=policy.default).parsebytes(files[-1].read_bytes());return re.search(r'token=([A-Za-z0-9_-]+)',msg.get_content()).group(1)
class MovexTests(unittest.TestCase):
 def setUp(self):
  with app.connect() as db:
   for t in ['events','shipments','addresses','tickets','notifications','tokens','sessions','users','limits']:db.execute('DELETE FROM '+t)
  self.a=Client()
 def verified(self,email='one@example.test'):
  self.assertEqual(self.a.register(email)['status'],200);token=self.a.token('verify');self.assertEqual(self.a.request('/api/verify','POST',{'token':token})['status'],200)
 def booking(self):return self.a.request('/api/shipments','POST',{'recipient':'Synthetic Recipient','phone':'00000000000','pickup':'Sample pickup address','destination':'Sample destination address','package':'Small parcel','weight':1.5,'date':app.date.today().isoformat(),'notes':'Synthetic test only'})
 def test_public_pages_and_assets(self):
  for path in app.PUBLIC+['/static/app.js','/static/styles.css','/static/home.html','/static/movex-logo.svg','/static/movex-logo.pdf']:self.assertEqual(self.a.request(path)['status'],200,path)
 def test_dashboard_protected(self):
  self.assertEqual(self.a.request('/dashboard')['status'],302);self.assertEqual(self.a.request('/api/shipments')['status'],401)
 def test_csrf_and_origin(self):
  self.a.bootstrap();self.assertEqual(self.a.request('/api/register','POST',{},csrf=False)['status'],403);self.assertEqual(self.a.request('/api/register','POST',{},origin='https://attacker.invalid')['status'],403)
 def test_registration_and_hashing(self):
  self.assertEqual(self.a.register('one@example.test')['status'],200)
  with app.connect() as db:
   row=db.execute('SELECT * FROM users').fetchone();self.assertNotEqual(row['password'],'A long test passphrase 42');self.assertTrue(app.password_ok('A long test passphrase 42',row['password']))
  self.assertEqual(self.a.request('/api/session')['json']['user']['email'],'one@example.test')
 def test_verification_single_use(self):
  self.a.register('one@example.test');self.assertEqual(self.booking()['status'],403);token=self.a.token('verify');self.assertEqual(self.a.request('/api/verify','POST',{'token':token})['status'],200);self.assertEqual(self.a.request('/api/verify','POST',{'token':token})['status'],400)
 def test_booking_tracking_and_cancel(self):
  self.verified();r=self.booking();self.assertEqual(r['status'],200,r);o=r['json']['shipment'];self.assertEqual(o['status'],'Pending');public=Client().request('/api/track?key='+o['tracking_key']);self.assertEqual(public['status'],200);self.assertNotIn('recipient',public['json']);self.assertNotIn('destination',public['json']);self.assertEqual(self.a.request('/api/shipments/'+o['id']+'/cancel','POST',{})['status'],200);self.assertEqual(self.a.request('/api/shipments/'+o['id']+'/cancel','POST',{})['status'],400)
 def test_account_isolation(self):
  self.verified();o=self.booking()['json']['shipment'];b=Client();self.assertEqual(b.register('two@example.test')['status'],200);self.assertEqual(b.request('/api/shipments')['json']['shipments'],[]);self.assertEqual(b.request('/api/shipments/'+o['id']+'/cancel','POST',{})['status'],404)
 def test_login_logout_and_rotation(self):
  self.verified();old=self.a.cookie;self.a.request('/api/logout','POST',{});self.assertNotEqual(old,self.a.cookie);self.assertEqual(self.a.request('/api/shipments')['status'],401);self.assertEqual(self.a.request('/api/login','POST',{'email':'one@example.test','password':'wrong'})['status'],401);self.assertEqual(self.a.request('/api/login','POST',{'email':'one@example.test','password':'A long test passphrase 42'})['status'],200)
 def test_reset_single_use_revokes_sessions(self):
  self.verified();old=self.a.cookie;b=Client();b.bootstrap();b.request('/api/forgot','POST',{'email':'one@example.test'});token=b.token('reset');self.assertEqual(b.request('/api/reset','POST',{'token':token,'password':'A different long passphrase 99'})['status'],200);self.assertEqual(self.a.request('/api/shipments')['status'],401);self.assertEqual(b.request('/api/reset','POST',{'token':token,'password':'Another different password 44'})['status'],400)
 def test_expired_reset(self):
  self.verified();self.a.request('/api/forgot','POST',{'email':'one@example.test'});token=self.a.token('reset')
  with app.connect() as db:db.execute("UPDATE tokens SET expires=0 WHERE kind='reset'")
  self.assertEqual(self.a.request('/api/reset','POST',{'token':token,'password':'Another long passphrase 99'})['status'],400)
 def test_change_password(self):
  self.verified();r=self.a.request('/api/password','POST',{'current_password':'A long test passphrase 42','password':'A changed long passphrase 88'});self.assertEqual(r['status'],200);self.assertEqual(self.a.request('/api/session')['json']['user']['email'],'one@example.test')
 def test_address_profile_support_notifications(self):
  self.verified();self.assertEqual(self.a.request('/api/addresses','POST',{'label':'Office','name':'Test Contact','phone':'000000000','address':'Sample office address'})['status'],200);a=self.a.request('/api/addresses')['json']['addresses'][0];self.assertEqual(self.a.request('/api/addresses/'+a['id'],'DELETE',{})['status'],200);self.assertEqual(self.a.request('/api/profile','POST',{'name':'Updated Account','company':'Sample Co','phone':''})['status'],200);self.assertEqual(self.a.request('/api/contact','POST',{'name':'Test Account','email':'one@example.test','subject':'A test enquiry','message':'This is a synthetic support request.'})['status'],200);self.assertEqual(len(self.a.request('/api/tickets')['json']['tickets']),1);self.assertEqual(self.a.request('/api/notifications/read','POST',{})['status'],200)
 def test_operator_status_workflow(self):
  import subprocess,sys
  self.verified();o=self.booking()['json']['shipment']
  for status in ['Accepted','Picked up','In transit','Delivered']:
   result=subprocess.run([sys.executable,str(app.ROOT/'manage.py'),'status',o['id'],status,'--note','Synthetic operator event.'],capture_output=True,text=True)
   self.assertEqual(result.returncode,0,result.stderr)
  result=self.a.request('/api/track?key='+o['tracking_key'])['json'];self.assertEqual(result['status'],'Delivered');self.assertEqual(len(result['events']),5)
  self.assertEqual(self.a.request('/api/shipments/'+o['id']+'/cancel','POST',{})['status'],400)
 def test_rate_limit(self):
  self.a.bootstrap()
  for _ in range(5):self.assertEqual(self.a.request('/api/forgot','POST',{'email':'absent@example.test'})['status'],200)
  self.assertEqual(self.a.request('/api/forgot','POST',{'email':'absent@example.test'})['status'],429)
 def test_input_validation(self):
  self.a.bootstrap();self.assertEqual(self.a.request('/api/register','POST',{'name':'Test','email':'bad','password':'short'})['status'],400);self.assertEqual(self.a.request('/static/../app.py')['status'],404)
 def test_session_expiry(self):
  self.verified()
  with app.connect() as db:db.execute('UPDATE sessions SET seen=0')
  self.assertEqual(self.a.request('/api/shipments')['status'],401)
if __name__=='__main__':unittest.main(verbosity=2)
