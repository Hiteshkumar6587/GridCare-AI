"""GridCare demo: standard-library HTTP server and SQLite."""
import json, sqlite3, os, re
from io import BytesIO
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from contextlib import closing
from threading import Lock
ROOT=Path(__file__).parent
DB=os.getenv('GRIDCARE_DB',str(ROOT/'gridcare.db'))
LOCK=Lock()
TEAMS=[('North electrical','North','electrical'),('South electrical','South','electrical'),('Meter service','All','meter'),('Customer desk','All','billing')]
RULES=[('Hazard', ['live wire','fallen wire','sparking','fire','shock','તાર તૂટી','તાર પડ','આગ','કરંટ','तार गिर','करंट','आग','चिंगारी'], 60,'electrical'),('Transformer',['transformer','ટ્રાન્સફોર્મર','ट्रांसफार्मर'],120,'electrical'),('Voltage',['voltage','વોલ્ટેજ','वोल्टेज'],45,'electrical'),('Meter',['meter','મીટર','मीटर'],60,'meter'),('Billing',['bill','બિલ','बिल'],30,'billing'),('Outage',['outage','no power','no electricity','light','power cut','લાઈટ','લાઇટ','વીજળી','પાવર નથી','પાવર બંધ','પાવર કટ','પાવર નથી આવતો','बिजली','लाइट','light nahi'],45,'electrical')]
def connect():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; return c
def init():
    with closing(connect()) as c, c:
        c.executescript('CREATE TABLE IF NOT EXISTS teams(id INTEGER PRIMARY KEY,name TEXT,area TEXT,skill TEXT,available INTEGER); CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY,description TEXT,area TEXT,category TEXT,priority TEXT,duration INTEGER,skill TEXT,team INTEGER,status TEXT,eta INTEGER);')
        c.executemany('INSERT OR IGNORE INTO teams VALUES(?,?,?,?,1)',[(i+1,*t) for i,t in enumerate(TEAMS)])
def classify(s):
    s=s.lower()
    for category,words,duration,skill in RULES:
        if any(w in s for w in words): return category,duration,skill
    return 'Review',30,'billing'
def recalc(c):
    teams=[dict(r) for r in c.execute('SELECT * FROM teams WHERE available=1')]
    loads={t['id']:0 for t in teams}
    rows=c.execute("SELECT * FROM tickets WHERE status != 'Resolved' ORDER BY CASE priority WHEN 'Critical' THEN 0 ELSE 1 END, CASE status WHEN 'In Progress' THEN 0 ELSE 1 END,id").fetchall()
    for r in rows:
        eligible=[t for t in teams if t['skill']==r['skill'] and t['area'] in (r['area'],'All')]
        if r['status']=='In Progress': eligible=[t for t in eligible if t['id']==r['team']]
        if not eligible:
            c.execute('UPDATE tickets SET eta=NULL,team=CASE WHEN status=\'In Progress\' THEN team ELSE NULL END WHERE id=?',(r['id'],)); continue
        t=min(eligible,key=lambda t:loads[t['id']]); k=t['id']; loads[k]+=r['duration']+15
        c.execute('UPDATE tickets SET team=?,eta=? WHERE id=?',(k,loads[k],r['id']))
def state(c):
    return {'tickets':[dict(r) for r in c.execute('SELECT * FROM tickets ORDER BY id DESC')], 'teams':[dict(r) for r in c.execute('SELECT * FROM teams')]}
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT/'public'),**kw)
    def reply(self,data,status=200):
        b=json.dumps(data,ensure_ascii=False).encode(); self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if self.path=='/api/state':
            with closing(connect()) as c: self.reply(state(c))
        else: super().do_GET()
    def gu_audio(self,d):
        text=d.get('text')
        if not isinstance(text,str) or not text.strip() or len(text)>2000:
            self.reply({'error':'Invalid speech text'},400); return
        try:
            from gtts import gTTS
            audio=BytesIO()
            gTTS(text=text,lang='gu',timeout=(5,10)).write_to_fp(audio)
            b=audio.getvalue()
        except Exception:
            self.reply({'error':'Gujarati voice service unavailable'},503); return
        self.send_response(200); self.send_header('Content-Type','audio/mpeg'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        try:
            n=int(self.headers.get('Content-Length',0))
            if n>20000: raise ValueError('Request too large')
            d=json.loads(self.rfile.read(n));
            if self.path=='/api/tts':
                if not isinstance(d,dict): raise ValueError('Invalid request')
                self.gu_audio(d); return
            with LOCK, closing(connect()) as c, c:
                if self.path=='/api/ticket':
                    s=str(d['description']).strip(); area=d['area']
                    if not s or len(s)>1000 or area not in ('North','South'): raise ValueError('Invalid details')
                    cat,dur,skill=classify(s)
                    cur=c.execute('INSERT INTO tickets(description,area,category,priority,duration,skill,status) VALUES(?,?,?,?,?,?,?)',(s,area,cat,'Critical' if cat=='Hazard' else 'Normal',dur,skill,'Assigned'))
                    recalc(c); result=dict(c.execute('SELECT * FROM tickets WHERE id=?',(cur.lastrowid,)).fetchone())
                elif self.path=='/api/status':
                    status=d['status']; ident=int(d['id'])
                    if status not in ('In Progress','Resolved'): raise ValueError('Invalid status')
                    row=c.execute('SELECT * FROM tickets WHERE id=?',(ident,)).fetchone()
                    if not row or row['status']=='Resolved' or row['team'] is None: raise ValueError('Ticket not actionable')
                    c.execute('UPDATE tickets SET status=?,eta=NULL WHERE id=?',(status,ident)); recalc(c); result=state(c)
                elif self.path=='/api/team':
                    c.execute('UPDATE teams SET available=? WHERE id=?',(int(bool(d['available'])),int(d['id']))); recalc(c); result=state(c)
                else: self.reply({'error':'Unknown route'},404); return
            self.reply(result)
        except (ValueError,KeyError,TypeError) as e: self.reply({'error':str(e)},400)
if __name__=='__main__':
    init(); ThreadingHTTPServer(('0.0.0.0',5000),Handler).serve_forever()
