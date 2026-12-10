"""Play Neri's sealed-consignment commission from an opened cargo route in the village."""
import argparse
import json
import os
import subprocess
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_alchemy import Journey, ROOT
from browser_joystick import enter_village, game_url


def returning_traveller():
    script = """
    import {initialChapter,applyChapterAction,sites} from './shared/chapter.js';
    import {ALCHEMY_SITES,MANUSCRIPTS,applyAlchemyAction,initialAlchemy} from './shared/alchemy.js';
    let chapter=initialChapter(),alchemy=initialAlchemy();
    for(const [type,target,now] of [['accept','perfumer',10],['engage','wheel',20],['unlatch','sluice',30]]){
      const {x,z}=sites.find(s=>s.id===target);
      const r=applyChapterAction(chapter,{type,target},{id:'solo',hostId:'solo',x,z,now,players:[]});
      if(!r.ok)throw Error(r.reason);chapter=r.chapter;
    }
    const {x,z}=ALCHEMY_SITES.garden,ctx={id:'solo',hostId:'solo',x,z,chapter,now:100};
    for(const act of [{type:'discover',source:'garden'},...MANUSCRIPTS.fragrance.nodes.map(node=>({type:'study',node}))]){
      const r=applyAlchemyAction(alchemy,act,ctx);if(!r.ok)throw Error(r.reason);alchemy=r.state;
    }
    const ferry=ALCHEMY_SITES.ferry;
    console.log(JSON.stringify({version:2,chapter,alchemy,player:{x:ferry.x,z:ferry.z,facing:0}}));
    """
    return subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=ROOT, text=True).strip()


def play(page, url, output, touch):
    save=returning_traveller()
    page.add_init_script('if(!localStorage.getItem("first-ferry:solo:v1")) localStorage.setItem("first-ferry:solo:v1",'+json.dumps(save)+');')
    page.goto(url,wait_until='domcontentloaded')
    enter_village(page,via_touch=touch)
    trip=Journey(page,touch,output)
    trip.open()
    trip.tab('analysis')
    trip.action('assay',op='receive')
    trip.travel('lab')
    trip.tab('lab')
    trip.place('interior','cabinet','4,1')
    trip.place('interior','balance','4,2')
    trip.tab('analysis')
    trip.action('assay',op='quarantine')
    trip.action('assay',op='tare')
    trip.capture('01-ferry-tare')
    trip.action('assay',op='weigh')
    trip.desk.locator('[data-assay=mass]').fill('88.1')
    trip.desk.locator('[data-assay=feature]').select_option('acid-envelope-absent')
    trip.desk.locator('[name=assay-identity][value=butanoic-acid]').check()
    trip.action('assay',op='assign')
    expect(trip.desk.locator('.al-feedback')).to_contain_text('Compare the formula mass')
    trip.desk.locator('[name=assay-identity][value=ethyl-acetate]').check()
    if output:expect(trip.desk.locator('.al-feedback')).to_be_hidden(timeout=9000)
    trip.capture('02-unknown-ir')
    trip.action('assay',op='assign')
    trip.action('assay',op='release')
    trip.travel('market')
    trip.action('assay',op='deliver')
    expect(trip.desk.locator('.al-assay')).to_contain_text('Report filed')
    trip.capture('03-signed-assay')
    trip.check_frame()
    lab=page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).alchemy")
    assert lab['assay']['stage']=='delivered' and lab['assay']['analyst']=='solo',lab['assay']
    assert lab['coins']==118,lab['coins']


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--url')
    cli.add_argument('--dist',default=ROOT/'dist')
    cli.add_argument('--output',type=Path)
    cli.add_argument('--mobile',action='store_true')
    options=cli.parse_args()
    if options.output: options.output.mkdir(parents=True,exist_ok=True)
    with game_url(options.url,options.dist) as url,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-webgl'])
        context=browser.new_context(viewport={'width':390,'height':820} if options.mobile else {'width':1152,'height':720},has_touch=options.mobile,is_mobile=options.mobile)
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        try:
            play(page,url,options.output,options.mobile)
            assert not errors,errors
        finally:
            if options.output:page.screenshot(path=options.output/'last.png')
            browser.close()
    print('Sealed ferry assay delivered through the village, with no page errors.')


if __name__=='__main__':
    main()
