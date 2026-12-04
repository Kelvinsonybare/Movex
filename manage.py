"""Local operator CLI. Access is controlled by server OS permissions, not customer login."""
import argparse,time,json
import app
parser=argparse.ArgumentParser(description='Movex local operator tools. Run only on the trusted server.')
sub=parser.add_subparsers(dest='command',required=True)
sub.add_parser('shipments');sub.add_parser('tickets')
s=sub.add_parser('status');s.add_argument('reference');s.add_argument('status',choices=['Accepted','Picked up','In transit','Delivered','Cancelled']);s.add_argument('--note',required=True)
t=sub.add_parser('resolve-ticket');t.add_argument('reference')
a=parser.parse_args()
with app.connect() as db:
 if a.command=='shipments':
  for row in db.execute('SELECT id,recipient,status,date FROM shipments ORDER BY created DESC'):print(json.dumps(dict(row)))
 elif a.command=='tickets':
  for row in db.execute('SELECT id,email,subject,message,status FROM tickets ORDER BY created DESC'):print(json.dumps(dict(row)))
 elif a.command=='resolve-ticket':
  row=db.execute('SELECT * FROM tickets WHERE id=?',(a.reference,)).fetchone()
  if not row:raise SystemExit('Ticket not found.')
  db.execute("UPDATE tickets SET status='Resolved' WHERE id=?",(a.reference,))
  if row['user_id']:app.notify(db,row['user_id'],f'{a.reference}: your support request was marked resolved by the operator.')
  print('Ticket marked resolved. No email was sent.')
 elif a.command=='status':
  row=db.execute('SELECT * FROM shipments WHERE id=?',(a.reference,)).fetchone()
  if not row:raise SystemExit('Shipment not found.')
  allowed={'Pending':['Accepted','Cancelled'],'Accepted':['Picked up','Cancelled'],'Picked up':['In transit'],'In transit':['Delivered'],'Delivered':[],'Cancelled':[]}
  if a.status not in allowed.get(row['status'],[]):raise SystemExit('Invalid transition from '+row['status'])
  if not 3<=len(a.note.strip())<=500:raise SystemExit('Use a note between 3 and 500 characters. Notes are public in tracking; do not include personal details.')
  db.execute('UPDATE shipments SET status=? WHERE id=?',(a.status,a.reference));db.execute('INSERT INTO events(shipment_id,status,note,created) VALUES(?,?,?,?)',(a.reference,a.status,a.note.strip(),time.time()));app.notify(db,row['user_id'],f'{a.reference}: status updated to {a.status}.');print('Status recorded. No courier integration or automatic dispatch was triggered.')
