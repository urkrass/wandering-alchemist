"""Exercise the built solo chapter through visible inputs and capture actual browser images.
Set CHROMIUM_PATH when the installed browser is outside Playwright's cache.
Pass --media to update representative WebP screenshots in docs/media.
"""
from contextlib import ExitStack
import argparse, json, os, time, threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

def play(media, source_file=None, canvas=False):
    folder=ROOT/'docs/media'
    def shot(page,name):
        if media:
            import io
            folder.mkdir(exist_ok=True)
            im=Image.open(io.BytesIO(page.screenshot(timeout=60000))).convert('RGB')
            im.save(folder/(name+'.webp'),quality=89,method=6)
    with ExitStack() as stack:
        if source_file:
            url=source_file.resolve().as_uri()
        else:
            http=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietFiles,directory=ROOT/'dist'))
            threading.Thread(target=http.serve_forever,daemon=True).start();stack.callback(http.server_close);stack.callback(http.shutdown)
            url='http://127.0.0.1:'+str(http.server_port)
        graphics=['--disable-webgl','--disable-gpu'] if canvas else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        pw=stack.enter_context(sync_playwright())
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage',*graphics])
        stack.callback(browser.close)
        pg=browser.new_page(offline=bool(source_file),viewport={'width':960,'height':635})
        pg.set_default_timeout(35000)
        errors=[];pg.on('pageerror',lambda error:errors.append(str(error)))
        pg.goto(url)
        pg.evaluate('document.fonts.ready')
        boot=time.perf_counter()
        def tap(label): pg.get_by_role('button',name=label,exact=True).click()
        def heading(name): pg.get_by_role('heading',name=name,exact=True).wait_for(timeout=120000)
        def go(id,name):
            if pg.locator('.wa-chapter').is_visible():pg.get_by_role('button',name='Close folio').click()
            pg.locator('#map-btn').click();pg.locator('.map-list [data-place="'+id+'"]').click();heading(name);print(id,flush=True)
        tap('Begin the chapter');pg.locator('#play:not([hidden]):not([aria-busy])').wait_for()
        start_seconds=time.perf_counter()-boot
        pg.wait_for_timeout(1300)
        fps=pg.evaluate("""()=>new Promise(resolve=>{let first=0,count=0,last=0,gaps=[];function step(t){if(!first)first=t;if(last)gaps.push(t-last);last=t;count++;if(t-first>=5000)resolve({fps:(count-1)*1000/(t-first),medianFrameMs:gaps.sort((a,b)=>a-b)[Math.floor(gaps.length/2)],sampleMs:t-first,heapMiB:performance.memory?.usedJSHeapSize/1048576,canvas:[village.width,village.height]});else requestAnimationFrame(step)}requestAnimationFrame(step)})""")
        print('Local software browser measurements',json.dumps({'clickToReadyS':start_seconds,**fps}),flush=True)
        pg.keyboard.down('ArrowUp');pg.wait_for_timeout(700);pg.keyboard.up('ArrowUp')
        shot(pg,'village')
        go('perfumer','The last perfumer');shot(pg,'mara');tap('Take Elise’s field folio')
        go('market','The orange barrow')
        fruit=pg.locator('.wa-cross-section>svg')
        bounds=fruit.bounding_box()
        def press_fruit(x,y):
            fruit.click(position={'x':x*bounds['width']/184,'y':y*bounds['height']/115})
        press_fruit(58,52)
        assert 'Juice wets the paper' in pg.locator('.wa-instruction').inner_text()
        press_fruit(55,21)
        assert 'white pith' in pg.locator('.wa-instruction').inner_text()
        press_fruit(55,14)
        tap('Press the wax seal')
        assert 'misses' in pg.locator('.wa-message').inner_text()
        tap('Turn the seal drum left');tap('Stamp the Limonene impression');tap('Fold the peel into the case')
        pg.reload(wait_until='commit',timeout=120000);tap('Continue the chapter');pg.wait_for_function("document.querySelector('#objective').textContent.includes('lavender')")
        go('garden','The lavender terrace');tap('Rub the illustrated lavender sprig');pg.locator('.wa-pressed-wrap').wait_for();tap('Turn the seal drum left');tap('Press the wax seal');tap('Wrap the flowering sprig')
        go('wheel','The sluice wheel');tap('Turn the illustrated wheel')
        go('sluice','The flood chest');tap('Lift the illustrated chest latch');pg.locator('.wa-seal[data-seal-state=matching]').wait_for();tap('Turn the seal drum right');tap('Press the wax seal');tap('Pack the sealed jar')
        go('cedar','The old ferry board')
        for mark in ('The rain','The paper','The spark'):tap('Rub the carving · '+mark)
        go('still','The blending bench');heading('Paper witnesses')
        for t in ('morning','noon','dusk'): tap('File the '+t+' witness')
        heading('Blend First Ferry');shot(pg,'workshop')
        pg.locator('[draggable][data-value="vanilla"]').drag_to(pg.locator('.wa-receiver'))
        for material in ('Lavender','Lavender','Orange peel','Orange peel','Orange peel'):tap('Add one measure of '+material)
        go('bellows','The air treadle');tap('Work the illustrated treadle');go('still','The blending bench');heading('Fit the glass stopper');tap('Stopper the illustrated flacon')
        go('fountain','At the fountain');tap('Unstopper First Ferry');heading('The first ferry');shot(pg,'first-ferry')
        assert not errors,errors
        pg.get_by_role('button',name='Close folio').click();pg.locator('#settings-btn').click();tap('Restart chapter');tap('Restart chapter')
        pg.get_by_text('Find Mara at the perfumery, west of the square.').wait_for()
        print('Solo complete, reload and restart passed.',flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--media',action='store_true')
    ap.add_argument('--file',type=Path,help='Open a single-file build from disk with networking disabled.')
    ap.add_argument('--canvas',action='store_true',help='Disable WebGL to exercise the Canvas 2D renderer.')
    args=ap.parse_args()
    play(args.media,args.file,args.canvas)
