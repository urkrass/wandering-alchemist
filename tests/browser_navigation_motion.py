"""Measure rendered quest-pointer movement through two corners and a destination change.

Build the game first. Use CHROMIUM_PATH for a local Chromium installation.
"""
import argparse
import json
import math
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def measure(frames, reduced=False):
    angles, steps, rates = [], [], []
    for (t, x, y, heading, px, py), (tt, xx, yy, new_heading, qx, qy) in zip(frames, frames[1:]):
        if tt - t > 100:
            continue
        delta = abs(math.remainder(new_heading-heading, math.tau))
        angles.append(delta)
        rates.append(delta / max(.001, (tt-t)/1000))
        if not reduced or delta < .001:
            steps.append(math.hypot((xx-qx)-(x-px), (yy-qy)-(y-py)))
    return dict(frames=len(frames), movingFrames=sum(a>.001 for a in angles),
                maxDegrees=round(math.degrees(max(angles)), 2),
                maxTurnRadPerSec=round(max(rates), 2), maxStepPx=round(max(steps, default=0), 2))


def run(browser, url, reduced, compare):
    context = browser.new_context(viewport={'width':1000, 'height':680},
                                  reduced_motion='reduce' if reduced else 'no-preference')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error:errors.append(str(error)))
    # The saved gathering stage exposes all three legitimate tracking choices.
    page.add_init_script("""(() => localStorage.setItem('first-ferry:solo:v1', JSON.stringify({
      chapter:{version:1,started:true,tide:'closed',items:[],seals:[],inscriptions:[],cedar:false,
               observed:[],blend:[],bottled:false,complete:false,wheel:null,air:null},
      player:{x:0,z:9,facing:Math.PI}
    })))()""")
    def open_scene():
        page.goto(url)
        page.locator('#solo').click()
        expect(page.locator('#play:not([hidden]):not([aria-busy])')).to_be_visible()
        if not compare:
            expect(page.locator('.quest-compass')).to_be_hidden()
        sample_frames()

    def sample_frames():
        page.evaluate("""() => {
      window.pointerFrames=[];
      const arrow=document.querySelector('.quest-compass');
      function sample(t){
        if (!arrow.hidden && getComputedStyle(arrow).visibility==='visible'){
          const style=getComputedStyle(arrow);
          const matrix=new DOMMatrixReadOnly(style.transform);
          const x=matrix.e+arrow.clientWidth/2,y=matrix.f+arrow.clientHeight/2;
          const px=parseFloat(style.getPropertyValue('--pivot-x'))||innerWidth/2;
          const py=parseFloat(style.getPropertyValue('--pivot-y'))||innerHeight/2;
          pointerFrames.push([t,x,y,Math.atan2(matrix.b,matrix.a),px,py]);
        }
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }""")
    open_scene()
    arrow = page.locator('.quest-compass')
    if not compare:
        page.locator('.pocket-next').click()
        expect(arrow).to_be_hidden()
        page.keyboard.down('ArrowUp')
    try:
        expect(arrow).to_be_visible()
        page.wait_for_timeout(240)
        page.locator('.pocket-next').click()
        page.wait_for_timeout(700)
        page.locator('.pocket-next').click()
        page.wait_for_timeout(700)
        frames = page.evaluate('pointerFrames.splice(0)')
        if not compare:
            for _, x, y, heading, px, py in frames:
                dx, dy = x-px, y-py
                radius = math.hypot(dx, dy)
                assert radius > 27, 'chevron overlaps the traveller'
                assert (dx*math.cos(heading)+dy*math.sin(heading))/radius > .997, (x, y, heading, px, py)
                if reduced:
                    assert abs(math.remainder(heading, math.pi/4)) < .001, 'reduced motion interpolated the bearing'
        reselection = measure(frames, reduced)
    finally:
        if not compare:
            page.keyboard.up('ArrowUp')
    if not compare:
        expect(arrow).to_be_hidden()
    open_scene()
    page.locator('#map-btn').click()
    page.locator('.map-list button[data-place=wheel]').focus()
    if not compare:
        assert page.locator('.atlas-route-summary').text_content().startswith('Sluice wheel')
        assert page.locator('.atlas-map .route-overlay').get_attribute('d').count('L') >= 3
    page.evaluate("pointerFrames.length=0")
    page.keyboard.press('Enter')
    expect(arrow).to_be_visible()
    page.get_by_role('heading', name='The sluice wheel', exact=True).wait_for(timeout=45000)
    expect(arrow).to_be_hidden()
    walking = measure(page.evaluate('pointerFrames.splice(0)'), reduced)
    assert not errors, errors
    print(json.dumps({'reducedMotion':reduced,'reselection':reselection,'walking':walking}),flush=True)
    if not compare:
        for result in (reselection,walking):
            assert result['frames'] > 15, result
            if reduced:
                assert result['maxStepPx'] < 4, result
            else:
                assert result['maxTurnRadPerSec'] <= 6.4, result
                assert result['maxStepPx'] < 16, result
                assert result['movingFrames'] >= 7, result
        if reduced:
            assert reselection['movingFrames'] >= 1
    context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--dist',default=Path(__file__).resolve().parents[1]/'dist')
    parser.add_argument('--compare-only',action='store_true',help='Measure a historic build without applying the new bounds')
    args=parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(QuietFiles,directory=args.dist)) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-webgl','--no-sandbox'])
        for reduced in (False,True):
            run(browser,'http://127.0.0.1:'+str(server.server_port),reduced,args.compare_only)
        browser.close()
