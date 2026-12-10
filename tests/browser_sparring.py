"""Check the sparring yard, rewards and a round trip through the inventory save."""

import argparse
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import activate, enter_village, game_url

ROOT = Path(__file__).resolve().parents[1]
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


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--file', type=Path)
    parser.add_argument('--canvas', action='store_true')
    parser.add_argument('--touch', action='store_true')
    args = parser.parse_args()
    file_url = args.file.resolve().as_uri() if args.file else None
    flags = ['--disable-webgl', '--disable-gpu'] if args.canvas else ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    with game_url(file_url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox', *flags])
        viewport = {'width': 390, 'height': 740} if args.touch else {'width': 1120, 'height': 710}
        with browser.new_context(viewport=viewport, has_touch=args.touch, is_mobile=args.touch, offline=bool(args.file)) as context:
            page = context.new_page()
            errors, external = [], []
            page.on('pageerror', lambda error: errors.append(str(error)))
            if args.file:
                page.on('request', lambda request: external.append(request.url) if request.url.startswith(('http:', 'https:')) else None)
            play(page, url, args.touch)
            assert not (errors or external), (errors, external)
        browser.close()
    print(f'Cleared two bouts, dodged, healed, claimed a prize and restored the equipped maul at {viewport}.')
