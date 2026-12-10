"""Smoke-test the public RPG with a teacher-provided temporary class key.

Pass the path to a private class-key file as the only argument. Both browsers
leave via the game UI. The report omits the invitation and the class key.
"""
from datetime import datetime, timezone
import contextlib
import json
import os
from pathlib import Path
import re
import sys
import time
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright
from browser_coop import go, tap

BASE='https://urkrass.github.io/wandering-alchemist/'
BACK='https://wandering-alchemist-classroom-33wa.onrender.com'
ROOT=Path(__file__).resolve().parents[1]


def run(key_path):
    results={'checkedAt':datetime.now(timezone.utc).isoformat(), 'frontend':BASE, 'backend':BACK}
    errors=[]
    with sync_playwright() as pw,contextlib.ExitStack() as stack:
        opts={'args':['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle',
                      '--use-angle=swiftshader','--enable-unsafe-swiftshader',
                      '--disable-background-timer-throttling','--disable-renderer-backgrounding',
                      '--disable-backgrounding-occluded-windows']}
        if os.getenv('CHROMIUM_PATH'):
            opts['executable_path']=os.environ['CHROMIUM_PATH']
        if os.getenv('HTTPS_PROXY'):
            opts['proxy']={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'}
        sockets=[]
        def begin():
            browser=pw.chromium.launch(**opts)
            stack.callback(browser.close)
            ctx=browser.new_context(viewport={'width':650,'height':470},device_scale_factor=.65,
                                    ignore_https_errors=bool(os.getenv('HTTPS_PROXY')))
            # Three.js offers a read-only inspector event for scenes. Keep the
            # observed actor roots so the guest's actual rendered movement can
            # be checked independently of packets arriving on the socket.
            ctx.add_init_script("""window.__THREE_DEVTOOLS__=new EventTarget();window.qaScenes=[];
            window.__THREE_DEVTOOLS__.addEventListener('observe',e=>{
              if(e.detail?.isScene)window.qaScenes.push(e.detail);
            });""")
            page=ctx.new_page()
            page.set_default_timeout(60_000)
            page.on('websocket',lambda sock:sockets.append((urlparse(sock.url).scheme,urlparse(sock.url).hostname)))
            page.on('pageerror',lambda e:errors.append(str(e)))
            response=page.goto(BASE,wait_until='domcontentloaded',timeout=90_000)
            assert response.status==200
            page.wait_for_function("window.ALCHEMIST_CONFIG?.endpoint",polling=150,timeout=30_000)
            assert page.evaluate('window.ALCHEMIST_CONFIG.endpoint')==BACK
            tap(page,'Play with friends')
            print('Published room controls opened.',flush=True)
            return page
        def party(p,count):
            p.wait_for_function('(s)=>document.querySelector("#party").textContent.includes(s)',
                                arg=str(count)+'/4',polling=100,timeout=100_000)

        host=begin()
        host.get_by_role('tab',name='Create a room').click()
        host.locator('#code').fill(key_path.read_text().strip())
        tap(host,'Create a private village')
        party(host,1)
        print('Public host loaded the village and obtained a private room.',flush=True)
        invite=re.search(r'Room ([A-Z0-9]{6})',host.locator('#party').text_content()).group(1)
        # Closing a live room through these callbacks still works on a failed
        # assertion; explicitly leave in the normal success path as well.
        def leave(page):
            if page.is_closed() or not page.locator('#settings-btn').is_visible():return
            page.locator('#settings-btn').press('Enter')
            tap(page,'Return to title')
            page.locator('#title-screen').wait_for(state='visible')
        stack.callback(leave,host)
        guest=begin()
        guest.locator('#code').fill(invite)
        tap(guest,'Join the village')
        stack.callback(leave,guest)
        party(guest,2);party(host,2)
        print('Host and guest report a two-player session.',flush=True)
        scene_check="""()=>{const roots=window.qaScenes.flatMap(scene=>scene.children).filter(o=>
          o.isGroup&&o.visible&&o.getObjectByName('Rogue_Cape')
          &&Math.abs(o.position.x)<.7&&o.position.z>8.2&&o.position.z<9.8);
          if(roots.length!==2)return false;window.qaTravellers=roots;return true;}"""
        guest.wait_for_function(scene_check,polling=150,timeout=60_000)
        print('Both hosted clients are in the room and show both travellers.',flush=True)
        go(host,'perfumer','The last perfumer')
        tap(host,'Take Elise’s field folio')
        guest.wait_for_function("document.querySelector('#objective').textContent.includes('Gather')",polling=150)
        guest.wait_for_function("qaTravellers.some(o=>o.visible&&o.position.x< -4&&o.position.z<7)",polling=150)
        pos=guest.evaluate("qaTravellers.map(o=>({x:+o.position.x.toFixed(2),z:+o.position.z.toFixed(2)}))")
        results['guestSceneTravellerPositionsMetres']=pos
        results['maraHandoffShared']=True
        go(guest,'market','The orange barrow')
        tap(guest,'Flex the coloured rind');tap(guest,'Turn the seal drum left')
        tap(guest,'Press the wax seal');tap(guest,'Fold the peel into the case')
        guest.get_by_text('Orange peel is in the shared case.',exact=True).wait_for()
        host.wait_for_function("""()=>{const t=document.querySelector('#objective').textContent;
            return t.includes('lavender in the garden')&&!t.includes('orange peel');}""",polling=150)
        results['orangeShared']=True
        expected=('wss',urlparse(BACK).hostname)
        assert sockets.count(expected)>=2
        results['secureGameConnections']=sockets.count(expected)
        assert not errors,errors
        results['uncaughtPageErrors']=len(errors)
        leave(guest);party(host,1);leave(host)
        time.sleep(1)
        # A retired code is no longer joinable.
        status=host.evaluate("""async ({url,code})=>(await fetch(url+'/api/join',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({game:'wandering-alchemist',code})})).status""",{'url':BACK,'code':invite})
        assert status==404, f'Closed invitation lookup returned HTTP {status}'
        results['closedInvitationHttpStatus']=status
    dest=ROOT/'docs'/'hosted-rpg-smoke.json'
    dest.write_text(json.dumps(results,indent=2)+'\n')
    print('Public RPG room creation, join, rendered movement, shared fieldwork and room retirement passed.',flush=True)


if __name__=='__main__':
    run(Path(sys.argv[1]))
