"""Check the sparring yard, inventory saves, or buffered weapon chains."""

import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import activate, enter_village, game_url

ROOT = Path(__file__).resolve().parents[1]
WEAPON_NAMES = {'staff': 'Ash staff', 'blade': 'Copper blade', 'maul': 'Ironwood maul'}
OLD_SAVE = """() => {
    if (localStorage.getItem('first-ferry:solo:v1')) return;
    const chapter = {version:1,started:true,tide:'closed',items:[],seals:[],inscriptions:[],
                     cedar:false,observed:[],blend:[],bottled:false,complete:false,wheel:null,air:null};
    localStorage.setItem('first-ferry:solo:v1',JSON.stringify({chapter,player:{x:0,z:9,facing:0}}));
}"""


def play(page, url, touch):
    def press(locator):
        activate(locator, via_touch=touch)

    def expect_loaded():
        enter_village(page, via_touch=touch)
        expect(page.locator('#inventory-btn')).to_be_visible()

    page.add_init_script(f'({OLD_SAVE})()')
    page.goto(url)
    expect_loaded()
    if touch:
        press(page.locator('#inventory-btn'))
    else:
        page.keyboard.press('KeyI')
    expect(page.get_by_role('heading', name='Inventory')).to_be_visible()
    blade = page.locator('[data-equip=blade]')
    maul = page.locator('[data-equip=maul]')
    expect(maul).to_be_disabled()
    press(blade)
    expect(blade).to_have_attribute('aria-pressed', 'true')
    press(page.get_by_role('button', name='Walk to the sparring yard'))
    bell = page.get_by_role('button', name='Ring the sparring bell')
    expect(bell).to_be_visible(timeout=20_000)
    # Let the final walking steps settle before ringing from the north edge.
    page.wait_for_timeout(1050)
    press(bell)
    controls = page.locator('.sparring-controls')
    health = controls.get_by_role('meter', name='Health')
    expect(health).to_have_attribute('aria-valuenow', '6')
    expect(controls).to_have_attribute('data-danger', '', timeout=11_000)
    expect(health).to_have_attribute('aria-valuenow', '5', timeout=5_000)
    press(controls.locator('[data-spar=salve]'))
    expect(health).to_have_attribute('aria-valuenow', '6')
    expect(controls.locator('.sparring-stock')).to_have_text('0')

    expect(controls).to_have_attribute('data-danger', '', timeout=7_000)
    if touch:
        press(controls.locator('[data-spar=dodge]'))
    else:
        page.keyboard.press('Space')
    expect(controls).to_have_attribute('data-dodging', '')

    strike = controls.locator('[data-spar=strike]')
    prize = controls.locator('.sparring-prize')
    for _ in range(28):
        if prize.is_visible():
            break
        if strike.is_enabled():
            if touch:
                press(strike)
            else:
                page.keyboard.press('KeyF')
        page.wait_for_timeout(520)
    expect(prize).to_be_visible(timeout=5000)
    if prize.inner_text() == 'Walk to prize chest':
        press(prize)
    expect(prize).to_have_text('Open prize chest', timeout=12_000)
    press(prize)
    press(page.locator('#inventory-btn'))
    expect(maul).to_be_enabled()
    press(maul)
    expect(maul).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.pack-salve-count')).to_have_text('× 1')

    page.reload()
    expect_loaded()
    press(page.locator('#inventory-btn'))
    expect(maul).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.pack-salve-count')).to_have_text('× 1')
    assert page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter.items") == []


def play_combo(page, url, touch, weapon):
    page.add_init_script(f"""(() => {{
        ({OLD_SAVE})();
        const key = 'first-ferry:solo:v1';
        const save = JSON.parse(localStorage.getItem(key));
        save.player = {{x:-5.25, z:10.10, facing:0}};
        save.pack = {{weapons:['staff','blade','maul'], weapon:{json.dumps(weapon)}, salves:1}};
        localStorage.setItem(key, JSON.stringify(save));
    }})();""")
    page.goto(url)
    enter_village(page, via_touch=touch)
    bell = page.get_by_role('button', name='Ring the sparring bell')
    activate(bell, via_touch=touch)

    controls = page.locator('.sparring-controls')
    combo = controls.locator('.sparring-combo')
    strike = controls.locator('[data-spar=strike]')
    expect(controls.locator('.sparring-caption')).to_contain_text(WEAPON_NAMES[weapon])
    expect(combo).to_have_attribute('data-step', '0')
    expect(strike).to_be_enabled()
    combo.evaluate("""element => {
        const history = [];
        const read = () => {
            const step = Number(element.dataset.step);
            const queued = element.hasAttribute('data-queued');
            const last = history.at(-1);
            if (!last || last.step !== step || last.queued !== queued) history.push({step, queued});
        };
        new MutationObserver(read).observe(element, {
            attributes: true, attributeFilter: ['data-step', 'data-queued'],
        });
        read();
        window.comboHistory = history;
    }""")

    # Send real key presses and taps at a repeatable pace. A raw tap can still
    # be sent during the portion of wind-up where the button ignores input.
    def strike_once():
        if touch:
            box = strike.bounding_box()
            if box:
                page.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        else:
            page.keyboard.press('KeyF')

    for _ in range(45):
        strike_once()
        page.wait_for_timeout(55)
        history = page.evaluate('window.comboHistory')
        if any(frame['step'] == 3 for frame in history):
            break
    ordered = []
    for frame in history:
        step = frame['step']
        if step and (not ordered or ordered[-1] != step):
            ordered.append(step)
    assert ordered[:3] == [1, 2, 3], (weapon, history)
    assert any(frame['queued'] for frame in history), (weapon, history)
    expect(combo).to_have_attribute('data-total', '3')

    expect(combo).to_have_attribute('data-step', '0', timeout=4000)
    expect(strike).to_be_enabled(timeout=4000)
    strike_once()
    expect(combo).to_have_attribute('data-step', '1')
    expect(combo).to_have_attribute('data-step', '0', timeout=4000)
    expect(strike).to_be_enabled(timeout=4000)
    strike_once()
    expect(combo).to_have_attribute('data-step', '1')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--file', type=Path)
    parser.add_argument('--canvas', action='store_true')
    parser.add_argument('--touch', action='store_true')
    parser.add_argument('--combo', action='store_true', help='Check all three buffered weapon chains instead of the yard rewards.')
    args = parser.parse_args()
    file_url = args.file.resolve().as_uri() if args.file else None
    flags = ['--disable-webgl', '--disable-gpu'] if args.canvas else ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    with game_url(file_url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox', *flags])
        viewport = {'width': 390, 'height': 740} if args.touch else {'width': 1120, 'height': 710}
        for weapon in WEAPON_NAMES if args.combo else (None,):
            with browser.new_context(viewport=viewport, has_touch=args.touch, is_mobile=args.touch, offline=bool(args.file)) as context:
                page = context.new_page()
                errors, external = [], []
                page.on('pageerror', lambda error: errors.append(str(error)))
                if args.file:
                    page.on('request', lambda request: external.append(request.url) if request.url.startswith(('http:', 'https:')) else None)
                if weapon:
                    play_combo(page, url, args.touch, weapon)
                else:
                    play(page, url, args.touch)
                assert not (errors or external), (errors, external)
            if weapon:
                print(f'{weapon}: buffered all three strikes and reset after a pause at {viewport}.', flush=True)
        browser.close()
    if not args.combo:
        print(f'Cleared two bouts, dodged, healed, claimed a prize and restored the equipped maul at {viewport}.')
