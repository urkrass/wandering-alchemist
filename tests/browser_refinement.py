"""Run after npm run build. Check the workshop, replay and persistence in Chromium."""
import json
import os
import subprocess
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import activate, enter_village, game_url

ROOT = Path(__file__).resolve().parents[1]


def workshop():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import {initialChapter} from './shared/chapter.js';
        import {initialAlchemy, ALCHEMY_SITES} from './shared/alchemy.js';
        import {specimens, sampleId} from './shared/field-samples.js';
        const {x,z}=ALCHEMY_SITES.lab;
        const chapter={...initialChapter(),started:true};
        const alchemy=initialAlchemy();
        alchemy.stock={water:12,'acetic-acid':8};
        for (const id of Object.keys(specimens)) alchemy.stock[sampleId(id)]=3;
        const save={version:2,chapter,player:{x,z,facing:Math.PI},alchemy};
        console.log(JSON.stringify({save,specimens}));
    """], cwd=ROOT))


def check(browser, url, fixture, touch):
    viewport = {'width': 390, 'height': 844} if touch else {'width': 1152, 'height': 720}
    page = browser.new_page(viewport=viewport, has_touch=touch,
                            reduced_motion='reduce' if touch else 'no-preference')
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script("""if (!localStorage.getItem('first-ferry:solo:v1'))
        localStorage.setItem('first-ferry:solo:v1', JSON.stringify(%s))""" % json.dumps(fixture['save']))
    page.goto(url)
    enter_village(page, touch)
    page.keyboard.press('KeyG')
    view = page.locator('.field-samples')
    find = view.locator
    expect(view).to_be_visible()
    expect(find('[data-specimen]')).to_have_count(6)
    expect(find('.refine-risk')).to_contain_text('50%')

    def press(selector):
        activate(find(selector), touch)

    def ledger():
        return page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).alchemy")

    def finish(outcome, skip=True):
        # Exercise the full timeline once. The touch run uses reduced motion.
        if not touch and skip:
            press('[data-skip]')
        expect(view).to_have_attribute('data-outcome', outcome, timeout=9000)
        expect(find('[data-again]')).to_be_visible()

    for sample, spec in fixture['specimens'].items():
        tile = f'[data-specimen="{sample}"]'
        press(tile)
        expect(find(tile)).to_have_attribute('aria-pressed', 'true')
        expect(page.locator('#al-folio-title')).to_have_text(spec['name'])
        expect(find('.refine-stage canvas')).to_be_visible()
        # Software rendering should yield real geometry for every specimen.
        page.wait_for_function("""() => {
            const scene=document.querySelector('.refine-stage canvas');
            if (!scene?.width || !scene.height) return false;
            const pixels=scene.getContext('2d').getImageData(0,0,scene.width,scene.height).data;
            let filled=0;
            for(let i=3;i<pixels.length;i+=16) if(pixels[i]>40) filled++;
            return filled>scene.width*scene.height*.005;
        }""", timeout=8000)
        attempts = ['saved', 'ruined', 'success'] if sample == 'chalk' else ['success']
        for outcome in attempts:
            before = ledger()
            correct = outcome == 'success'
            choice = spec['answer'] if correct else (spec['answer'] + 1) % len(spec['choices'])
            expect(find('[data-refine]')).to_be_disabled()
            method = f'[data-choice="{choice}"]'
            press(method)
            expect(find(method)).to_have_attribute('aria-pressed', 'true')
            assert ledger() == before, 'Selecting a method committed a batch'
            expect(find('[data-refine]')).to_be_enabled()
            # Control only the solo game's draw for a single incorrect commit.
            if not correct:
                page.evaluate("""roll => {
                    window.originalRandom=Math.random;
                    Math.random=()=>roll;
                }""", .75 if outcome == 'saved' else .25)
            try:
                press('[data-refine]')
            finally:
                if not correct:
                    page.evaluate('Math.random=window.originalRandom; delete window.originalRandom')
            finish(outcome, skip=sample != 'iron')
            # Long receipts and equations must leave both retry and replay
            # reachable on a compact screen, including after a failed batch.
            if touch:
                for width,height in [(560,320),(320,568)]:
                    page.set_viewport_size({'width':width, 'height':height})
                    page.wait_for_function('w => innerWidth === w', arg=width)
                    bounds = find('.refine-copy').evaluate('''panel => {
                        const replay = panel.querySelector('[data-replay]').getBoundingClientRect();
                        return [panel.scrollHeight - panel.clientHeight,
                                replay.bottom - panel.getBoundingClientRect().bottom];
                    }''')
                    assert max(bounds) <= 1, (sample, outcome, width, bounds)
                page.set_viewport_size(viewport)
            after = ledger()
            stock = dict(before['stock'])
            if outcome != 'saved':
                stock['sample-' + sample] -= 1
                if 'reagent' in spec:
                    stock[spec['reagent']] -= spec['quantity']
            if correct:
                stock['extract-' + sample] = 1
            assert after['stock'] == stock, (sample, outcome, after['stock'], stock)
            assert after['revision'] == before['revision'] + 1
            expect(find(tile + ' span')).to_have_text(str(stock['sample-' + sample]))
            if not correct:
                expect(view).to_contain_text(spec['mistakes'][choice])
            if not touch and sample in ('iron', 'chalk'):
                press('[data-replay]')
                finish(outcome)
                assert ledger() == after, 'Replaying the animation charged a second batch'
            press('[data-again]')

    page.keyboard.press('Escape')
    expect(view).not_to_be_visible()
    page.reload()
    enter_village(page, touch)
    assert ledger() == after
    page.keyboard.press('KeyG')
    expect(view).to_be_visible()
    assert not errors, errors
    page.close()
    print('Passed workshop', viewport)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    args = parser.parse_args()
    fixture = workshop()
    with game_url(None, args.dist) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--disable-webgl'])
        for touch in (False, True):
            check(browser, url, fixture, touch)
        browser.close()
