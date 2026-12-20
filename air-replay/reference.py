"""Local, read-only public reference feeds. No persisted events or credentials."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from datetime import datetime,timedelta,timezone
import urllib.request, json, re, threading,time,sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo
HOST='127.0.0.1'
PORT=18749
BASE=Path(__file__).resolve().parent
def get(url):
 req=urllib.request.Request(url,headers={'User-Agent':'AetherionLabs/1.0 (atrn@atrn.ai)'})
 with urllib.request.urlopen(req,timeout=10) as r:
  if not r.url.startswith('https://'):raise ValueError()
  return r.read(3000000).decode('utf-8')
def indoor():
 from statistics import median
 prefix='https://map-data.airgradient.com/map/api/v1/indoor/'
 def query(path):
  req=urllib.request.Request(prefix+path,headers={'User-Agent':'AetherionLabs/1.0 (atrn@atrn.ai)'})
  with urllib.request.urlopen(req,timeout=10) as response:
   data=json.loads(response.read(3000000))
   return data['data']
 with ThreadPoolExecutor(2) as pool:
  sites,measures=pool.map(query,['locations','measurements/current'])
 ids={r['locationId'] for r in sites if r.get('provider')=='AirGradient' and r.get('licenses')==['CC BY-SA 4.0'] and r.get('dataSource')=='AirGradient'}
 pairs=[]
 now=time.time()
 for r in measures:
  if r.get('locationId') not in ids or r.get('dataSource')!='AirGradient':continue
  c,p=r.get('rco2'),r.get('pm25')
  if not isinstance(p,(int,float)) or not isinstance(c,(int,float)) or not(0<=p<5000 and 200<=c<30000):continue
  stamp=datetime.fromisoformat(r['measuredAt'].replace('Z','+00:00')).timestamp()
  if -60<=now-stamp<=900:pairs.append((stamp,c,p))
 if len(pairs)<5:raise ValueError()
 return dict(stamp=max(v[0] for v in pairs),first=min(v[0] for v in pairs),count=len(pairs),co2=round(median(v[1] for v in pairs),1),pm=round(median(v[2] for v in pairs),1))

sources={'reference':(indoor,300)}
last={};locks={k:threading.Lock() for k in sources}
def load(k):
 with locks[k]:
  fn,ttl=sources[k]
  item=last.get(k,{})
  if time.time()<item.get('retry',0):return item
  try:
   item={**fn(),'received':time.time(),'ok':True}
  except Exception as exc:
   print(k,type(exc).__name__,flush=True)
   item={**item,'ok':False}
  item['retry']=time.time()+(ttl if item['ok'] else 120)
  last[k]=item
  return item
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.headers.get('Host')!=HOST+':'+str(PORT) or self.headers.get('Sec-Fetch-Site','none') not in ('none','same-origin'):return self.send_error(403)
  import mimetypes
  name=self.path.split('?')[0][1:] or 'index.html'
  if name in ['air.js', 'index.html', 'window-ui.js', 'story.js', 'stories.css']:
   data=(BASE/name).read_bytes();mime=mimetypes.guess_type(name)[0]
  elif self.path=='/reference':
   data=json.dumps(load('reference'),allow_nan=False).encode();mime='application/json'
  else:return self.send_error(404)
  self.send_response(200);self.send_header('Content-Type',mime+'; charset=utf-8')
  self.send_header('Cache-Control','no-store');self.send_header('X-Frame-Options','SAMEORIGIN');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
if __name__=='__main__':
 server=ThreadingHTTPServer((HOST,PORT),Handler)
 print('http://'+HOST+':'+str(PORT)+'/')
 server.serve_forever()
