"""Time the built game in a fresh browser profile. Prints aggregate figures only."""
import argparse, json, os, threading, time
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_solo import QuietFiles

ROOT=Path(__file__).resolve().parents[1]
def profile(only_canvas=False):
    host=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietFiles,directory=ROOT/'dist'))
    threading.Thread(target=host.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            flags=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']
            if only_canvas:flags.append('--disable-webgl')
            b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=flags)
            try:
                page=b.new_page(viewport={'width':1280,'height':720},device_scale_factor=1)
                errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                begin=time.perf_counter();page.goto('http://127.0.0.1:'+str(host.server_port),wait_until='networkidle')
                ready=time.perf_counter()
                page.get_by_role('button',name='Begin the chapter').click()
                page.get_by_role('button',name='Skip opening').click()
                page.locator('#play:not([hidden]):not([aria-busy])').wait_for(timeout=90000)
                entered=time.perf_counter();page.wait_for_timeout(4500)
                sample="""()=>new Promise(resolve=>{let first=null,frames=0;function tick(t){
                  if(first===null)first=t;frames++;
                  if(t-first>=6000)resolve({seconds:(t-first)/1000,frames,fps:(frames-1)*1000/(t-first)});
                  else requestAnimationFrame(tick);
                }requestAnimationFrame(tick)})"""
                idle=page.evaluate(sample);page.keyboard.down('KeyW')
                walking=page.evaluate(sample);page.keyboard.up('KeyW')
                stats=page.evaluate("""()=>({viewport:[innerWidth,innerHeight],drawingBuffer:[village.width,village.height],jsHeapMiB:performance.memory?.usedJSHeapSize/1048576,receivedBytes:performance.getEntriesByType('resource').reduce((n,p)=>n+p.encodedBodySize,0)})""")
                print(json.dumps({'software':True,'webglDisabled':only_canvas,'browser':b.version,'titleNetworkIdleS':round(ready-begin,2),'clickToChapterS':round(entered-ready,2),'idle':idle,'walking':walking,**stats,'exceptions':errors},indent=2),flush=True)
            finally:b.close()
    finally:host.shutdown();host.server_close()
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--without-webgl',action='store_true');profile(ap.parse_args().without_webgl)
