"""Measure the same laboratory editor with a starter, extended and fully paved property."""

import argparse
import json
import os
import subprocess
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_alchemy import Journey, ROOT
from browser_joystick import enter_village, game_url

# Author the load fixtures through the production construction rules; each scenario
# is imported as an ordinary solo save. These are synthetic layouts, not playthroughs.
FIXTURES = r"""
import {initialAlchemy} from './shared/alchemy.js';
import {initialChapter} from './shared/chapter.js';
import {changeLabLayout,isValidLabLayout} from './shared/lab-layout.js';
const result = [];
for (const size of ['starter','extended','full']) {
  const alchemy=initialAlchemy(); let lab=alchemy.lab;
  const edit=action=>{const r=changeLabLayout(lab,action); if(r.ok) lab=r.layout};
  if(size!=='starter') {
    edit({op:'expand'});
    if(size==='full') {edit({op:'expand'});edit({op:'expand'});}
    for(let y=0;y<lab.height;y++) for(let x=0;x<lab.width;x++) edit({op:'place',kind:'foundation',x,y});
    for(let y=0;y<lab.height;y+=2) for(let x=0;x<lab.width;x+=2) edit({op:'place',kind:'cabinet',x,y});
  }
  if(!isValidLabLayout(lab)) throw Error('Invalid benchmark layout');
  alchemy.lab=lab;
  result.push({name:size,floors:lab.floors.length,fixtures:lab.objects.length,
    save:{version:2,chapter:initialChapter(),player:{x:-13,z:7.4,facing:0},alchemy}});
}
console.log(JSON.stringify(result));
"""

# The elapsed-time window avoids measuring just a set number of slow frames.
SAMPLE = """orbit => new Promise(resolve => { const deltas=[]; let last, start, turns=0;
  function next(t) {
    if(start===undefined)start=t; if(last!==undefined)deltas.push(t-last); last=t;
    if(orbit && t-start > turns*650) {document.querySelector('[data-lab-camera="rotate"]').click(); turns++;}
    if(t-start<4000) requestAnimationFrame(next);
    else {deltas.sort((a,b)=>a-b); resolve({frames:deltas.length,
      fps:+(deltas.length*1000/(t-start)).toFixed(2), p95FrameMs:+deltas[Math.floor(deltas.length*.95)].toFixed(2),
      heapMiB:+(performance.memory.usedJSHeapSize/1048576).toFixed(2)});}
  } requestAnimationFrame(next); })"""


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--dist',type=Path,default=ROOT/'dist')
    ap.add_argument('--url')
    ap.add_argument('--canvas',action='store_true')
    args=ap.parse_args()
    samples=[]
    specs=json.loads(subprocess.check_output(['node','--input-type=module','-e',FIXTURES],cwd=ROOT))
    flags=['--disable-webgl'] if args.canvas else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    with game_url(args.url,args.dist) as url,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-precise-memory-info',*flags])
        for spec in specs:
            with browser.new_context(viewport={'width':1152,'height':720}) as ctx:
                pg=ctx.new_page(); errors=[]
                pg.on('pageerror',lambda e:errors.append(str(e)))
                save=spec.pop('save')
                pg.add_init_script("localStorage.setItem('first-ferry:solo:v1'," + json.dumps(json.dumps(save)) + ');')
                pg.goto(url)
                enter_village(pg)
                journey=Journey(pg,False,None);journey.open();journey.tab('lab')
                plan=journey.desk.locator('[data-lab-mode="plan"]')
                expect(plan).to_be_visible(timeout=30_000);journey.press(plan)
                pg.wait_for_timeout(1800)
                samples.append({**spec,'settled':pg.evaluate(SAMPLE,False),'orbiting':pg.evaluate(SAMPLE,True),'exceptions':errors})
                assert not errors,errors
        browser.close()
    print(json.dumps({'browser':browser.version,'viewport':[1152,720],'webglDisabled':args.canvas,'editor':samples},indent=2))


if __name__=='__main__':
    main()
