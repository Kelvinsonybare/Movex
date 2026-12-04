"""Movex functional starter. Python 3.11+. Local runner is not a production server."""
import os,json,sqlite3,secrets,hashlib,hmac,time,re,smtplib,ssl,mimetypes
from pathlib import Path
from http.cookies import SimpleCookie
from urllib.parse import parse_qs
from email.message import EmailMessage
from wsgiref.simple_server import make_server
from datetime import date
ROOT=Path(__file__).resolve().parent
DATA=Path(os.environ.get('MOVEX_DATA',str(ROOT/'instance')));DATA.mkdir(parents=True,exist_ok=True)
DB=DATA/'movex.sqlite3';PROD=os.environ.get('MOVEX_ENV')=='production'
BASE=os.environ.get('MOVEX_BASE_URL','http://localhost:8000').rstrip('/')
if PROD and (not BASE.startswith('https://') or not os.environ.get('SMTP_HOST')):raise RuntimeError('Production requires HTTPS MOVEX_BASE_URL and SMTP_HOST.')
def connect():
 db=sqlite3.connect(DB,timeout=20);db.row_factory=sqlite3.Row;db.execute('PRAGMA foreign_keys=ON');return db
def init_db():
 with connect() as db:db.executescript('''
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL,company TEXT DEFAULT '',phone TEXT DEFAULT '',verified INTEGER DEFAULT 0,created REAL NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id),csrf TEXT NOT NULL,created REAL NOT NULL,seen REAL NOT NULL,expires REAL NOT NULL);
 CREATE TABLE IF NOT EXISTS tokens(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),kind TEXT NOT NULL,expires REAL NOT NULL);
 CREATE TABLE IF NOT EXISTS shipments(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),tracking_key TEXT UNIQUE NOT NULL,recipient TEXT NOT NULL,phone TEXT NOT NULL,pickup TEXT NOT NULL,destination TEXT NOT NULL,package TEXT NOT NULL,weight REAL NOT NULL,date TEXT NOT NULL,notes TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'Pending',created REAL NOT NULL);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,shipment_id TEXT NOT NULL REFERENCES shipments(id),status TEXT NOT NULL,note TEXT NOT NULL,created REAL NOT NULL);
 CREATE TABLE IF NOT EXISTS addresses(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),label TEXT NOT NULL,name TEXT NOT NULL,phone TEXT NOT NULL,address TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id),name TEXT NOT NULL,email TEXT NOT NULL,subject TEXT NOT NULL,message TEXT NOT NULL,status TEXT DEFAULT 'Open',created REAL NOT NULL);
 CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),message TEXT NOT NULL,seen INTEGER DEFAULT 0,created REAL NOT NULL);
 CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires REAL NOT NULL);
 ''')
init_db()
def digest(v):return hashlib.sha256(v.encode()).hexdigest()
def password_hash(v):
 salt=secrets.token_hex(16);result=hashlib.pbkdf2_hmac('sha256',v.encode(),salt.encode(),600000).hex();return f'pbkdf2_sha256$600000${salt}${result}'
def password_ok(v,stored):
 try:
  _,rounds,salt,result=stored.split('$');return hmac.compare_digest(hashlib.pbkdf2_hmac('sha256',v.encode(),salt.encode(),int(rounds)).hex(),result)
 except (ValueError,TypeError):return False
DUMMY_HASH=password_hash(secrets.token_urlsafe(24))
class Problem(Exception):
 def __init__(self,message,status=400):self.message=message;self.status=status
def text(d,key,minimum=1,maximum=180):
 v=d.get(key,'')
 if not isinstance(v,str):raise Problem('Invalid '+key)
 v=v.strip()
 if not minimum<=len(v)<=maximum:raise Problem(f'{key.replace("_"," ").capitalize()} must be {minimum} to {maximum} characters.')
 return v
def email_value(d):
 v=text(d,'email',3,254).lower()
 if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',v):raise Problem('Enter a valid email address.')
 return v
def new_password(d):
 v=d.get('password','')
 if not isinstance(v,str) or not 15<=len(v)<=128:raise Problem('Use a password of 15 to 128 characters. Passphrases are welcome.')
 if v.lower() in ['passwordpassword','123456789012345','movexmovexmovex']:raise Problem('Choose a less predictable password.')
 return v
def rate(db,key,maximum=10,window=900):
 now=time.time();db.execute('DELETE FROM limits WHERE expires<?',(now,));row=db.execute('SELECT * FROM limits WHERE key=?',(key,)).fetchone()
 if row and row['count']>=maximum:raise Problem('Too many attempts. Please try again later.',429)
 db.execute('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1',(key,now+window));db.commit()
def notify(db,uid,message):db.execute('INSERT INTO notifications VALUES(?,?,?,0,?)',(secrets.token_hex(12),uid,message,time.time()))
def send_token(db,user,kind):
 raw=secrets.token_urlsafe(32);db.execute('DELETE FROM tokens WHERE user_id=? AND kind=?',(user['id'],kind));db.execute('INSERT INTO tokens VALUES(?,?,?,?)',(digest(raw),user['id'],kind,time.time()+(1800 if kind=='reset' else 86400)))
 path='/reset-password' if kind=='reset' else '/verify-email';msg=EmailMessage();msg['Subject']='Reset your Movex password' if kind=='reset' else 'Verify your Movex email';msg['From']=os.environ.get('SMTP_FROM','Movex <no-reply@example.invalid>');msg['To']=user['email']
 msg.set_content(f'Open this one-use link:\n\n{BASE}{path}?token={raw}\n\nIf you did not request this, ignore this message.\n')
 if os.environ.get('SMTP_HOST'):
  try:
   with smtplib.SMTP(os.environ['SMTP_HOST'],int(os.environ.get('SMTP_PORT','587')),timeout=15) as server:
    server.starttls(context=ssl.create_default_context())
    if os.environ.get('SMTP_USER'):server.login(os.environ['SMTP_USER'],os.environ['SMTP_PASSWORD'])
    server.send_message(msg)
  except (OSError,smtplib.SMTPException):raise Problem('Email delivery is unavailable. Please try again or contact the site operator.',503)
 elif not PROD:
  out=DATA/'dev-outbox';out.mkdir(exist_ok=True);target=out/(str(time.time_ns())+'-'+kind+'.eml');target.write_bytes(msg.as_bytes());target.chmod(0o600)
 else:raise Problem('Email is not configured.',503)
class Request:
 def __init__(self,env,db):
  self.env=env;self.db=db;self.path=env.get('PATH_INFO','/');self.method=env['REQUEST_METHOD'];self.cookies=[];self.query=parse_qs(env.get('QUERY_STRING',''));self.user=None;self.sid=None;self.csrf=None
  cookie=SimpleCookie()
  try:cookie.load(env.get('HTTP_COOKIE',''))
  except Exception:pass
  raw=cookie['movex_session'].value if 'movex_session' in cookie else '';now=time.time();row=db.execute('SELECT * FROM sessions WHERE id=?',(digest(raw),)).fetchone() if raw else None
  if row and row['expires']>now and row['seen']>now-1800:
   self.sid=row['id'];self.csrf=row['csrf'];db.execute('UPDATE sessions SET seen=? WHERE id=?',(now,self.sid))
   if row['user_id']:self.user=db.execute('SELECT * FROM users WHERE id=?',(row['user_id'],)).fetchone()
  if not self.sid:self.rotate(None)
 def rotate(self,uid):
  if self.sid:self.db.execute('DELETE FROM sessions WHERE id=?',(self.sid,))
  raw=secrets.token_urlsafe(32);self.sid=digest(raw);self.csrf=secrets.token_urlsafe(32);now=time.time();self.db.execute('INSERT INTO sessions VALUES(?,?,?,?,?,?)',(self.sid,uid,self.csrf,now,now,now+28800))
  self.cookies=[('Set-Cookie',f'movex_session={raw}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800'+('; Secure' if PROD else ''))]
 def data(self):
  try:
   size=int(self.env.get('CONTENT_LENGTH') or 0)
   if size>20000 or size<0:raise Problem('Request too large.',413)
   if self.env.get('CONTENT_TYPE','').split(';')[0]!='application/json':raise Problem('JSON content required.',415)
   result=json.loads(self.env['wsgi.input'].read(size))
   if not isinstance(result,dict):raise ValueError()
   return result
  except (ValueError,UnicodeDecodeError):raise Problem('Invalid JSON request.')
 def require(self):
  if not self.user:raise Problem('Please sign in to continue.',401)
  return self.user['id']
 def check_csrf(self):
  if not hmac.compare_digest(self.env.get('HTTP_X_CSRF_TOKEN',''),self.csrf):raise Problem('Session check failed. Refresh the page and try again.',403)
  origin=self.env.get('HTTP_ORIGIN')
  if origin and origin!=BASE:raise Problem('Request origin is not allowed.',403)
 def limited(self,scope,maximum=10):rate(self.db,scope+':'+self.env.get('REMOTE_ADDR','local'),maximum)
def user_json(u):return {k:u[k] for k in ['id','name','email','company','phone','verified']}
def shipment_json(db,row):
 d=dict(row);d.pop('user_id',None);d['events']=[dict(e) for e in db.execute('SELECT status,note,created FROM events WHERE shipment_id=? ORDER BY created',(row['id'],))];return d
def api(r):
 db=r.db;p=r.path;m=r.method
 if m not in ['GET','POST','DELETE']:raise Problem('Method not allowed.',405)
 if m!='GET':r.check_csrf()
 if p=='/api/session' and m=='GET':return {'user':user_json(r.user) if r.user else None,'csrf':r.csrf,'development':not PROD}
 if p=='/api/register' and m=='POST':
  r.limited('register',5);d=r.data();name=text(d,'name',2,80);email=email_value(d);pw=new_password(d)
  if db.execute('SELECT 1 FROM users WHERE email=?',(email,)).fetchone():raise Problem('Unable to create this account. Try signing in or resetting your password.')
  uid=secrets.token_hex(16);db.execute('INSERT INTO users(id,name,email,password,created) VALUES(?,?,?,?,?)',(uid,name,email,password_hash(pw),time.time()));u=db.execute('SELECT * FROM users WHERE id=?',(uid,)).fetchone();send_token(db,u,'verify');notify(db,uid,'Welcome to Movex. Verify your email to book your first delivery.');r.rotate(uid);return {'ok':True,'csrf':r.csrf}
 if p=='/api/login' and m=='POST':
  r.limited('login',20);d=r.data();email=email_value(d);pw=d.get('password','')
  if not isinstance(pw,str) or len(pw)>128:raise Problem('Email or password is incorrect.',401)
  rate(db,'account:'+digest(email),10);u=db.execute('SELECT * FROM users WHERE email=?',(email,)).fetchone();valid=password_ok(pw,u['password'] if u else DUMMY_HASH)
  if not u or not valid:raise Problem('Email or password is incorrect.',401)
  db.execute('DELETE FROM limits WHERE key=?',('account:'+digest(email),));r.rotate(u['id']);return {'ok':True,'csrf':r.csrf}
 if p=='/api/logout' and m=='POST':r.rotate(None);return {'ok':True,'csrf':r.csrf}
 if p=='/api/forgot' and m=='POST':
  r.limited('forgot',5);email=email_value(r.data());u=db.execute('SELECT * FROM users WHERE email=?',(email,)).fetchone()
  if u:send_token(db,u,'reset')
  return {'message':'If an account exists, a reset link has been sent. Check your inbox.'}
 if p=='/api/reset' and m=='POST':
  r.limited('reset',10);d=r.data();pw=new_password(d);token=text(d,'token',20,200);row=db.execute("SELECT * FROM tokens WHERE id=? AND kind='reset' AND expires>?",(digest(token),time.time())).fetchone()
  if not row:raise Problem('This link is invalid or expired. Request a new password reset.')
  db.execute('UPDATE users SET password=? WHERE id=?',(password_hash(pw),row['user_id']));db.execute('DELETE FROM tokens WHERE user_id=?',(row['user_id'],));db.execute('DELETE FROM sessions WHERE user_id=?',(row['user_id'],));r.rotate(None);return {'message':'Password updated. Please sign in with your new password.','csrf':r.csrf}
 if p=='/api/verify' and m=='POST':
  r.limited('verify',15);token=text(r.data(),'token',20,200);row=db.execute("SELECT * FROM tokens WHERE id=? AND kind='verify' AND expires>?",(digest(token),time.time())).fetchone()
  if not row:raise Problem('Verification link is invalid or expired.')
  db.execute('UPDATE users SET verified=1 WHERE id=?',(row['user_id'],));db.execute('DELETE FROM tokens WHERE id=?',(row['id'],));return {'message':'Your email is verified. You can now book deliveries.'}
 if p=='/api/resend' and m=='POST':
  r.require();r.limited('resend',3)
  if not r.user['verified']:send_token(db,r.user,'verify')
  return {'message':'Check your inbox for the verification link.'}
 if p=='/api/track' and m=='GET':
  r.limited('track',30);key=r.query.get('key',[''])[0];row=db.execute('SELECT * FROM shipments WHERE tracking_key=?',(key,)).fetchone()
  if not row:raise Problem('No matching delivery. Use the complete tracking code.',404)
  return {'id':row['id'],'status':row['status'],'events':[dict(e) for e in db.execute('SELECT status,note,created FROM events WHERE shipment_id=? ORDER BY created',(row['id'],))]}
 if p=='/api/contact' and m=='POST':
  r.limited('contact',5);d=r.data();tid='T-'+secrets.token_hex(5).upper();db.execute('INSERT INTO tickets(id,user_id,name,email,subject,message,created) VALUES(?,?,?,?,?,?,?)',(tid,r.user['id'] if r.user else None,text(d,'name',2,80),email_value(d),text(d,'subject',3,120),text(d,'message',10,3000),time.time()));return {'message':f'Your enquiry has been saved. Reference: {tid}. Operator follow-up is not automated.'}
 uid=r.require()
 if p=='/api/profile' and m=='POST':
  d=r.data();db.execute('UPDATE users SET name=?,company=?,phone=? WHERE id=?',(text(d,'name',2,80),text(d,'company',0,100),text(d,'phone',0,30),uid));return {'ok':True}
 if p=='/api/password' and m=='POST':
  r.limited('password',8);d=r.data();old=d.get('current_password','');pw=new_password(d)
  if not isinstance(old,str) or not 1<=len(old)<=128:raise Problem('Enter your current password.')
  if not password_ok(old,r.user['password']):raise Problem('Current password is incorrect.')
  db.execute('UPDATE users SET password=? WHERE id=?',(password_hash(pw),uid));db.execute('DELETE FROM sessions WHERE user_id=?',(uid,));db.execute('DELETE FROM tokens WHERE user_id=?',(uid,));r.rotate(uid);notify(db,uid,'Your password was changed and other sessions were signed out.');return {'ok':True,'csrf':r.csrf}
 if p=='/api/sessions' and m=='GET':return {'sessions':[{'current':x['id']==r.sid,'created':x['created'],'seen':x['seen']} for x in db.execute('SELECT * FROM sessions WHERE user_id=? AND expires>? AND seen>?',(uid,time.time(),time.time()-1800))]}
 if p=='/api/revoke-sessions' and m=='POST':db.execute('DELETE FROM sessions WHERE user_id=? AND id!=?',(uid,r.sid));return {'message':'Other sessions have been signed out.'}
 if p=='/api/shipments' and m=='GET':return {'shipments':[shipment_json(db,o) for o in db.execute('SELECT * FROM shipments WHERE user_id=? ORDER BY created DESC',(uid,))]}
 if p=='/api/shipments' and m=='POST':
  if not r.user['verified']:raise Problem('Verify your email before creating a delivery.',403)
  r.limited('book',30);d=r.data();recipient=text(d,'recipient',2,80);phone=text(d,'phone',5,30);pickup=text(d,'pickup',8,250);dest=text(d,'destination',8,250);package=text(d,'package',1,40);notes=text(d,'notes',0,1000)
  if package not in ['Documents','Small parcel','Medium parcel','Large parcel']:raise Problem('Choose a valid package type.')
  try:
   weight=float(d.get('weight',0));preferred=date.fromisoformat(d.get('date',''))
   if not 0<weight<=1000 or preferred<date.today():raise ValueError()
  except (ValueError,TypeError):raise Problem('Enter a valid pickup date and weight between 0 and 1,000 kg.')
  sid='MX-'+secrets.token_hex(5).upper();key=secrets.token_urlsafe(24);now=time.time();db.execute('INSERT INTO shipments VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',(sid,uid,key,recipient,phone,pickup,dest,package,weight,preferred.isoformat(),notes,'Pending',now));db.execute('INSERT INTO events(shipment_id,status,note,created) VALUES(?,?,?,?)',(sid,'Pending','Booking request saved. Awaiting operator acceptance; no courier dispatched.',now));notify(db,uid,f'{sid}: your booking request was saved.');return {'shipment':shipment_json(db,db.execute('SELECT * FROM shipments WHERE id=?',(sid,)).fetchone())}
 if re.fullmatch(r'/api/shipments/[A-Z0-9-]+/cancel',p) and m=='POST':
  sid=p.split('/')[3];row=db.execute('SELECT * FROM shipments WHERE id=? AND user_id=?',(sid,uid)).fetchone()
  if not row:raise Problem('Delivery not found.',404)
  if row['status']!='Pending':raise Problem('Only pending requests can be cancelled.')
  db.execute("UPDATE shipments SET status='Cancelled' WHERE id=?",(sid,));db.execute('INSERT INTO events(shipment_id,status,note,created) VALUES(?,?,?,?)',(sid,'Cancelled','Cancelled by the account owner.',time.time()));notify(db,uid,f'{sid} was cancelled.');return {'ok':True}
 if p=='/api/addresses' and m=='GET':return {'addresses':[dict(a) for a in db.execute('SELECT id,label,name,phone,address FROM addresses WHERE user_id=? ORDER BY label',(uid,))]}
 if p=='/api/addresses' and m=='POST':
  d=r.data();db.execute('INSERT INTO addresses VALUES(?,?,?,?,?,?)',(secrets.token_hex(12),uid,text(d,'label',2,60),text(d,'name',2,80),text(d,'phone',5,30),text(d,'address',8,250)));return {'ok':True}
 if re.fullmatch(r'/api/addresses/[a-f0-9]+',p) and m=='DELETE':db.execute('DELETE FROM addresses WHERE id=? AND user_id=?',(p.split('/')[-1],uid));return {'ok':True}
 if p=='/api/tickets' and m=='GET':return {'tickets':[dict(t) for t in db.execute('SELECT id,subject,message,status,created FROM tickets WHERE user_id=? ORDER BY created DESC',(uid,))]}
 if p=='/api/notifications' and m=='GET':return {'notifications':[dict(n) for n in db.execute('SELECT id,message,seen,created FROM notifications WHERE user_id=? ORDER BY created DESC LIMIT 100',(uid,))]}
 if p=='/api/notifications/read' and m=='POST':db.execute('UPDATE notifications SET seen=1 WHERE user_id=?',(uid,));return {'ok':True}
 raise Problem('Endpoint not found.',404)
PUBLIC=['/','/services','/how-it-works','/business','/about','/contact','/faq','/track','/login','/register','/forgot-password','/reset-password','/verify-email']
DASH=['/dashboard','/dashboard/shipments','/dashboard/new','/dashboard/addresses','/dashboard/support','/dashboard/settings','/dashboard/security','/dashboard/notifications']
STATUS={200:'OK',302:'Found',400:'Bad Request',401:'Unauthorized',403:'Forbidden',404:'Not Found',405:'Method Not Allowed',413:'Payload Too Large',415:'Unsupported Media Type',429:'Too Many Requests',500:'Internal Server Error',503:'Service Unavailable'}
def application(env,start_response):
 headers=[('X-Content-Type-Options','nosniff'),('X-Frame-Options','DENY'),('Referrer-Policy','no-referrer'),('Cache-Control','no-store'),('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")]
 if PROD:headers.append(('Strict-Transport-Security','max-age=31536000'))
 code=200;ctype='application/json; charset=utf-8';body=b''
 with connect() as db:
  r=Request(env,db)
  try:
   if r.path.startswith('/api/'):body=json.dumps(api(r)).encode()
   elif r.method!='GET':raise Problem('Method not allowed.',405)
   elif r.path.startswith('/static/'):
    target=(ROOT/r.path.lstrip('/')).resolve()
    if not target.is_relative_to((ROOT/'static').resolve()) or not target.is_file():raise Problem('Not found.',404)
    body=target.read_bytes();ctype=mimetypes.guess_type(target.name)[0] or 'application/octet-stream'
   elif r.path in PUBLIC+DASH:
    if r.path in DASH and not r.user:code=302;headers.append(('Location','/login'));body=b'';ctype='text/html; charset=utf-8'
    else:body=(ROOT/'static'/'index.html').read_bytes();ctype='text/html; charset=utf-8'
   else:raise Problem('Page not found.',404)
   db.commit()
  except Problem as exc:
   db.rollback();code=exc.status;body=json.dumps({'error':exc.message}).encode()
   if r.cookies:r.sid=None;r.rotate(None);db.commit()
  except Exception:
   db.rollback();code=500;body=b'{"error":"Something went wrong. Please try again or contact support."}'
   import traceback;traceback.print_exc()
  headers+=r.cookies
 headers+=[('Content-Type',ctype),('Content-Length',str(len(body)))];start_response(f'{code} {STATUS[code]}',headers);return [body]
if __name__=='__main__':
 print('Movex local server: '+BASE)
 if not PROD:print('Development emails: instance/dev-outbox. No real email without SMTP.')
 with make_server('127.0.0.1',int(os.environ.get('PORT','8000')),application) as server:server.serve_forever()
