"""Verify the village-to-instrument transition and an authoritative physical pour.
The browser starts from a saved chapter immediately after filing the three witnesses.
"""
import json,os,threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_solo import QuietFiles
root=Path(__file__).resolve().parents[1]
snapshot={'chapter':{'version':1,'started':True,'tide':'open','items':['orange','lavender','vanilla'],'seals':['orange','lavender','vanilla'],'inscriptions':['rain','paper','spark'],'cedar':True,'observed':['fresh','noon','dusk'],'blend':[],'bottled':False,'complete':False,'wheel':None,'air':None},'player':{'x':-8,'z':2,'facing':2.4}}
http=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietFiles,directory=root/'dist'))
threading.Thread(target=http.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  try:
   pg=b.new_page(viewport={'width':960,'height':635});errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.add_init_script('localStorage.setItem("first-ferry:solo:v1",'+json.dumps(json.dumps(snapshot))+');')
   pg.goto('http://127.0.0.1:'+str(http.server_port))
   def tap(n):pg.get_by_role('button',name=n,exact=True).click()
   tap('Continue the chapter');pg.locator('#interact').wait_for();pg.keyboard.press('KeyE');tap('Handle the glassware')
   tap('Select Vanilla pod');tap('Pour into flacon')
   pg.wait_for_function("""JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter.blend.join(',')==='vanilla'""",polling=120,timeout=15000)
   tap('Return to the village');pg.keyboard.press('KeyE');pg.get_by_text('1 of 6 measures').wait_for()
   assert not errors,errors
   print('3D bench reached through E and the folio. Vanilla poured, saved and reflected in the village journal.')
  finally:b.close()
finally:http.shutdown();http.server_close()
