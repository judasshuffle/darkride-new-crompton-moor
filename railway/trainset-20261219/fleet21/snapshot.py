"""Loopback only. No command, world write, path or arbitrary entity lookup API."""
import gzip,json,os,time
from http.server import BaseHTTPRequestHandler,HTTPServer

PATH='/data/entities/models.json.gz'
ENGINES={'mallard':'{c8e07303-058e-4d89-84b9-6a887744bf70}','bttf':'{16658665-13e8-44e1-9c80-04720bc040c2}'}
cache={}
def snapshot():
    stamp=os.stat(PATH).st_mtime_ns
    if cache.get('stamp')==stamp:return cache
    with gzip.open(PATH) as f:
        entities=json.load(f)['Entities']
    if os.stat(PATH).st_mtime_ns!=stamp:raise ValueError('save changed')
    byid={e['id']:e for e in entities}
    result={'stamp':stamp}
    for name,engine in ENGINES.items():
        track=byid.get(byid.get(engine,{}).get('trackID'),{})
        if not track.get('name','').startswith(name+'-headless-') or track.get('trackSpeed')!=0:continue
        rows=[]
        for e in entities:
            if e.get('trackID')!=track['id']:continue
            row={k:e[k] for k in ('id','name','trackID','position','rotation','velocity') if k in e}
            row['trackOffset']=e.get('trackOffset',0)
            rows.append(row)
        result[name]=dict(saved=stamp//1000000,track=track['id'],name=track['name'],speed=track.get('trainSpeed',0),
                          reversed=track.get('trainReversed',False),rows=rows)
    cache.clear()
    cache.update(result)
    return cache

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        name=self.path.split('?')[0].lstrip('/')
        if name not in ENGINES:return self.send_error(404)
        try:
            data=snapshot().get(name)
            if not data or not 0<=time.time()*1000-data['saved']<90000:return self.send_error(503)
            body=json.dumps(data,allow_nan=False).encode()
        except Exception:return self.send_error(503)
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

if __name__=='__main__':HTTPServer(('127.0.0.1',18721),Handler).serve_forever()
