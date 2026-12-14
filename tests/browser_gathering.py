"""Run after npm run build. Test both input modes, the journal shortcut and reload."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from browser_joystick import game_url, activate, enter_village

ROOT = Path(__file__).resolve().parents[1]

def check(browser, url, touch):
    name, tool, keys, x, z = ('violet','snips','XC',21,22) if touch else ('iron','pick','NH',-21,-20.8)
    p = browser.new_page(viewport={'width':390,'height':844} if touch else {'width':1152,'height':720},
                         has_touch=touch)
    errors = []
    p.on('pageerror',lambda error: errors.append(str(error)))
    p.add_init_script("""if (!localStorage.getItem('first-ferry:solo:v1')) {
        const chapter={version:1,started:true,tide:'closed',items:[],seals:[],inscriptions:[],
                       cedar:false,observed:[],blend:[],bottled:false,complete:false,wheel:null,air:null};
        const player={x:%s,z:%s,facing:Math.PI};
        localStorage.setItem('first-ferry:solo:v1', JSON.stringify({chapter,player}));
    }""" % (x,z))
    def click(selector):
        activate(p.locator(selector),touch)
    def photo(stage):
        if os.getenv('FIELD_SHOTS'):
            if stage!='swing': p.wait_for_timeout(500)
            p.screenshot(path=str(Path(os.environ['FIELD_SHOTS'])/(name+'-'+stage+'.jpg')))
    def stock():
        return p.evaluate("id=>JSON.parse(localStorage.getItem('first-ferry:solo:v1')).alchemy.stock['sample-'+id]||0",name)
    p.goto(url)
    enter_village(p,touch)
    expect(p.locator('#interact')).to_have_attribute('data-site','alchemy-'+name)
    click('#interact')
    expect(p.locator('[data-tool='+tool+']')).to_have_attribute('data-needed','')
    photo('pack')
    click('[data-tool='+tool+']')
    expect(p.locator('#sheet')).not_to_be_visible()
    click('#interact')
    expect(p.locator('.gather-rhythm')).to_be_visible()
    p.keyboard.press(keys[1])
    p.keyboard.press(keys[0])
    p.keyboard.press(keys[0])
    p.keyboard.press(keys[1])
    assert stock()==0
    expect(p.locator('.alchemy-desk')).not_to_be_visible()
    p.keyboard.press('Escape')
    expect(p.locator('.gather-rhythm')).not_to_be_visible()
    click('#interact')
    photo('start')
    # Resolve tap centres before the timed sequence. Locator.tap waits for
    # additional stable frames, which can miss a pulse on software WebGL.
    pads = [p.locator('[data-stroke="%d"]'%i).bounding_box() for i in range(2)] if touch else []
    for step in range(6):
        i=step%2
        target='.gather-rhythm[data-ready] [data-stroke="%d"][data-next]'%i
        p.wait_for_function('selector => !!document.querySelector(selector)',arg=target, timeout=3500)
        if touch:
            pad=pads[i]
            p.touchscreen.tap(pad['x']+pad['width']/2,pad['y']+pad['height']/2)
        else:
            p.keyboard.press(keys[i])
        expect(p.locator('.gather-count')).to_have_attribute('aria-valuenow',str(step+1),timeout=1200)
        if step==2:
            photo('swing')
    expect(p.locator('.gather-rhythm')).not_to_be_visible()
    assert stock()==1
    click('#inventory-btn')
    expect(p.locator('[data-sample='+name+'] .kit-count')).to_have_text('× 1')
    photo('after')
    click('[data-sample='+name+']')
    expect(p.locator('.field-samples')).to_be_visible()
    p.reload()
    enter_village(p,touch)
    click('#inventory-btn')
    expect(p.locator('[data-tool='+tool+']')).to_have_attribute('aria-pressed','true')
    assert stock()==1
    assert not errors,errors
    print('Passed',tool, 'touch' if touch else 'keyboard')
    p.close()

if __name__=='__main__':
    with game_url(None,ROOT/'dist') as url, sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
             args=['--disable-webgl'] if os.getenv('FIELD_CANVAS') else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for touch in (False,True):
            check(b,url,touch)
        b.close()
