"""Play the whole chapter in two independent Chromium profiles through the visible UI.

Install the root/server npm dependencies, run npm run build, and install Playwright
with 'python -m pip install playwright' and 'python -m playwright install chromium'.
Run 'python tests/browser_coop.py'. CHROMIUM_PATH can select an installed browser.
The test hosts the built frontend and a private, ephemeral school server on loopback.
"""
import contextlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import socket
import subprocess
import tempfile
import threading
import time
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def admin(backend, secret, path='', data=None):
    req = Request(
        backend + '/api/teacher' + path,
        data=json.dumps(data).encode() if data is not None else None,
        headers={'Authorization': 'Bearer ' + secret, 'Content-Type': 'application/json'},
    )
    with urlopen(req, timeout=5) as response:
        return json.load(response)


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextlib.contextmanager
def classroom():
    dist = ROOT / 'dist'
    if not (dist / 'index.html').is_file():
        raise RuntimeError('Build the frontend with npm run build first.')
    front_port, back_port = port(), port()
    while back_port == front_port:
        back_port = port()
    base = f'http://127.0.0.1:{front_port}'
    backend = f'http://127.0.0.1:{back_port}'
    secret = secrets.token_urlsafe(48)
    with tempfile.TemporaryDirectory() as temp, contextlib.ExitStack() as stack:
        web = Path(temp) / 'www'
        shutil.copytree(dist, web)
        (web / 'runtime-config.js').write_text(
            'window.ALCHEMIST_CONFIG = ' + json.dumps({'endpoint': backend}) + ';\n',
            encoding='utf-8'
        )
        httpd = ThreadingHTTPServer(
            ('127.0.0.1', front_port), partial(QuietFiles, directory=str(web))
        )
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        stack.callback(httpd.server_close)
        stack.callback(httpd.shutdown)
        with subprocess.Popen(
            ['node','--input-type=module','-e',
             "import {startService} from './index.js'; await startService({host:'127.0.0.1'});"],
            cwd=ROOT / 'server',
            env={**os.environ, 'PORT': str(back_port), 'TEACHER_SECRET': secret,
                 'ALLOWED_ORIGINS': base}, stdout=subprocess.DEVNULL,
        ) as process:
            try:
                deadline = time.monotonic() + 12
                while True:
                    try:
                        admin(backend, secret)
                        break
                    except OSError:
                        if process.poll() is not None or time.monotonic() >= deadline:
                            raise RuntimeError('The private test server did not start.')
                        time.sleep(.1)
                code = admin(backend, secret, '/access', {'open': True})['gate']['accessCode']
                yield base, code
            finally:
                process.terminate()


def tap(page, label):
    # Enter uses the same visible control as a pointer, without depending on the
    # headless GPU's frame cadence for Playwright's pointer-stability checks.
    page.get_by_role('button', name=label, exact=True).press('Enter')


def go(page, site, heading):
    print('Visiting', site, flush=True)
    page.bring_to_front()
    if page.locator('.wa-chapter').is_visible():
        tap(page,'Close folio')
    page.locator('#map-btn').click()
    page.locator(f'.map-list [data-place="{site}"]').click()
    try:
        page.get_by_role('heading', name=heading, exact=True).wait_for(timeout=100_000)
    except Exception as exc:
        status = page.locator('#party,#objective,#toasts,#interact,.wa-leaf h2').all_text_contents()
        raise RuntimeError(f'Could not reach {site}: {status}') from exc


def work(base, code, browsers):
    errors = []
    def new_player(browser):
        context = browser.new_context(viewport={'width':650,'height':470},device_scale_factor=.65)
        p = context.new_page()
        p.set_default_timeout(60_000)
        p.on('pageerror', lambda err: errors.append(str(err)))
        p.goto(base)
        p.locator('#title-screen:not([inert])').wait_for()
        tap(p, 'Play with friends')
        return context, p

    ca, a = new_player(browsers[0])
    a.get_by_role('tab',name='Create a room').click()
    a.locator('#code').fill(code)
    tap(a, 'Create a private village')
    tap(a, 'Skip opening')
    def wait_room(page, wanted):
        try:
            page.wait_for_function(
                "(text)=>document.querySelector('#party').textContent.includes(text)",
                arg=wanted,polling=100,timeout=90_000)
        except Exception as error:
            detail=' '.join(page.locator(i).text_content() for i in ['#boot-status','#party'])
            notice=page.locator('#room-state')
            if notice.count():detail+=' '+notice.text_content()
            raise RuntimeError('The browser did not enter the room. '+detail+' '+str(errors)) from error
    wait_room(a,'/4')
    invite = re.search(r'Room ([A-Z0-9]{6})', a.locator('#party').inner_text()).group(1)
    cb, b = new_player(browsers[1])
    b.locator('#code').fill(invite)
    tap(b, 'Join the village')
    tap(b, 'Skip opening')
    for p in (a,b):
        wait_room(p,'2/4')
    print('Two independent browser profiles joined one private room.',flush=True)

    go(a,'perfumer','The last perfumer')
    tap(a,'Take Elise’s field folio')
    try:
        b.wait_for_function("document.querySelector('#objective').textContent.includes('Gather')",polling=100,timeout=35_000)
    except Exception as error:
        for name, page in [('host',a),('guest',b)]:
            print(name,page.locator('#objective,#party,#toasts,.wa-message,.wa-leaf h2').all_text_contents(),flush=True)
        raise RuntimeError('The host could not hand over the shared folio. '+str(errors)) from error
    go(b,'market','The orange barrow')
    tap(b,'Flex the coloured rind')
    tap(b,'Turn the seal drum left')
    tap(b,'Press the wax seal')
    tap(b,'Fold the peel into the case')
    b.get_by_text('Orange peel is in the shared case.',exact=True).wait_for()
    go(b,'garden','The lavender terrace')
    tap(b,'Rub the marked flower head')
    tap(b,'Turn the seal drum left')
    tap(b,'Press the wax seal')
    tap(b,'Wrap the flowering sprig')
    b.get_by_text('Lavender is in the shared case.',exact=True).wait_for()
    go(a,'wheel','The sluice wheel')
    go(b,'sluice','The flood chest')
    tap(a,'Wind the wheel')
    a.get_by_text('Hold your place while your companion acts.').wait_for()
    tap(b,'Lift the chest latch')
    b.locator('.wa-seal[data-seal-state=matching]').wait_for()
    tap(b,'Turn the seal drum right')
    tap(b,'Press the wax seal')
    tap(b,'Pack the sealed jar')
    b.get_by_text('Vanilla pod is in the shared case.',exact=True).wait_for()
    go(b,'cedar','The old ferry board')
    for mark in ('The rain','The paper','The spark'):
        tap(b,'Rub the carving · '+mark)
    b.get_by_role('button',name='Keep the rubbing').wait_for()
    go(a,'bellows','The air treadle')
    go(b,'still','The blending bench')
    b.get_by_role('heading',name='Paper witnesses',level=3).wait_for()
    for period in ('morning','noon','dusk'):
        tap(b,'File the '+period+' witness')
    b.get_by_role('heading',name='Blend First Ferry').wait_for()
    b.locator('[draggable][data-value="vanilla"]').drag_to(b.locator('.wa-receiver'))
    for n, material in enumerate(('Lavender','Lavender','Orange peel','Orange peel','Orange peel'),start=1):
        b.get_by_text(str(n)+' of 6 measures').wait_for()
        tap(b,'Add one measure of '+material)
    b.get_by_role('heading',name='Fit the glass stopper').wait_for()
    tap(a,'Press the treadle')
    a.get_by_text('Hold your place while your companion acts.').wait_for()
    tap(b,'Fit the stopper')
    b.get_by_role('heading',name='First Ferry is ready',level=3,exact=True).wait_for()
    go(b,'fountain','At the fountain')
    tap(b,'Unstopper First Ferry')
    expect(a.locator('#toasts')).to_have_text('First Ferry has crossed the water.')
    expect(a.get_by_role('heading',name='The air treadle',level=2,exact=True)).to_be_visible()
    expect(b.get_by_role('heading',name='The first ferry',level=3,exact=True)).to_be_visible()
    for p in (a,b):
        expect(p.locator('#objective')).to_have_text('First Ferry has crossed the water.')
    a.get_by_role('button',name='Close folio',exact=True).click()
    b.reload(wait_until='domcontentloaded',timeout=90_000)
    b.locator('#title-screen:not([inert])').wait_for()
    tap(b,'Play with friends')
    tap(b,'Rejoin previous session')
    wait_room(b,'2/4')
    b.get_by_text('First Ferry has crossed the water.',exact=True).wait_for()
    a.locator('#settings-btn').click()
    tap(a,'Restart chapter')
    tap(a,'Restart chapter')
    for p in (a,b):
        p.get_by_text('Find Mara at the perfumery, west of the square.',exact=True).wait_for()
    assert not errors, errors
    print('Guest seat resumed after a reload. Host restart reset both journals.',flush=True)
    print('Both players reached the same ending after sharing the field case, opening the flood chest and stoppering First Ferry.',flush=True)
    cb.close()
    ca.close()


if __name__=='__main__':
    with classroom() as (base, code), sync_playwright() as playwright:
        executable = os.getenv('CHROMIUM_PATH')
        launch = lambda: playwright.chromium.launch(
            executable_path=executable,
            args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle',
                  '--use-angle=swiftshader','--enable-unsafe-swiftshader',
                  '--disable-background-timer-throttling','--disable-renderer-backgrounding',
                  '--disable-backgrounding-occluded-windows'],
        )
        with contextlib.ExitStack() as resources:
            browsers=[]
            for _ in range(2):
                browser=launch()
                resources.callback(browser.close)
                browsers.append(browser)
            work(base,code,browsers)
