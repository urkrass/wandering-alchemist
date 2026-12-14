"""Check the sparring yard, inventory saves, or timed hit chains."""

import argparse
import os
from datetime import datetime, timezone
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
    press(page.get_by_role('tab', name='Sparring'))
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
    health = page.get_by_role('meter', name='Health')
    armor = page.get_by_role('meter', name='Armor')
    expect(health).to_have_attribute('aria-valuenow', '6')
    expect(armor).to_have_attribute('aria-valuenow', '2')
    expect(controls).to_have_attribute('data-danger', '', timeout=11_000)
    expect(armor).to_have_attribute('aria-valuenow', '1', timeout=5_000)
    expect(health).to_have_attribute('aria-valuenow', '6')
    expect(armor).to_have_attribute('aria-valuenow', '0', timeout=5_000)
    expect(health).to_have_attribute('aria-valuenow', '5', timeout=5_000)
    press(controls.locator('[data-spar=salve]'))
    expect(health).to_have_attribute('aria-valuenow', '6')
    expect(armor).to_have_attribute('aria-valuenow', '0')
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
    press(page.get_by_role('tab', name='Sparring'))
    expect(maul).to_be_enabled()
    press(maul)
    expect(maul).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.pack-salve-count')).to_have_text('× 1')

    page.reload()
    expect_loaded()
    press(page.locator('#inventory-btn'))
    press(page.get_by_role('tab', name='Sparring'))
    expect(maul).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.pack-salve-count')).to_have_text('× 1')
    assert page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter.items") == []


def play_combo(page, url, touch):
    page.clock.install(time=datetime.now(timezone.utc))
    page.add_init_script(f"""(() => {{
        ({OLD_SAVE})();
        const key = 'first-ferry:solo:v1';
        const save = JSON.parse(localStorage.getItem(key));
        save.player = {{x:-5.25, z:11.30, facing:0}};
        localStorage.setItem(key, JSON.stringify(save));
    }})();""")
    page.goto(url)
    enter_village(page, via_touch=touch)
    bell = page.get_by_role('button', name='Ring the sparring bell')
    expect(bell).to_be_visible()

    controls = page.locator('.sparring-controls')
    combo = controls.locator('.sparring-combo')
    caption = controls.locator('.sparring-caption')
    strike = controls.locator('[data-spar=strike]')
    # Step game time so slow renderers can observe the short timing cue.
    # The attacks still use normal keyboard events or screen taps.
    page.clock.pause_at((page.evaluate('Date.now()') + 1000) / 1000)

    def advance_until(predicate, message, limit=1200):
        elapsed = 0
        while not predicate() and elapsed < limit:
            page.clock.run_for(20)
            elapsed += 20
        assert predicate(), (message, caption.inner_text(), combo.get_attribute('data-hits'), combo.inner_text())
        return elapsed

    def tap(control):
        box = control.bounding_box()
        assert box, caption.inner_text()
        page.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)

    def strike_once():
        if touch:
            tap(strike)
        else:
            page.keyboard.press('KeyF')

    if touch:
        tap(bell)
    else:
        page.keyboard.press('KeyE')
    advance_until(lambda: WEAPON_NAMES['staff'] in caption.inner_text(), 'Ringing did not start the bout')
    assert combo.get_attribute('data-hits') == '0' and strike.is_enabled()

    # The first sentry begins outside staff range. Let a real swing finish
    # before checking that it did not start a counter or offer a follow-up.
    strike_once()
    advance_until(strike.is_disabled, 'The first swing did not start')
    page.clock.run_for(650)
    assert strike.is_enabled()
    assert combo.get_attribute('data-hits') == '0'
    assert strike.get_attribute('data-chain-ready') is None

    advance_until(lambda: controls.get_attribute('data-danger') is not None, 'The first sentry did not approach', limit=6000)
    strike_once()
    advance_until(lambda: combo.get_attribute('data-hits') == '1', 'The first confirmed hit did not count')
    advance_until(lambda: combo.get_attribute('data-hits') == '0', 'The first hit did not decay', limit=2400)

    # Use normal strikes to finish the sprout. The second bout's keeper has
    # enough health to verify all four confirmed hits without a fixture enemy.
    for _ in range(8):
        if caption.inner_text() == 'Next bout in a moment':
            break
        if strike.is_enabled():
            strike_once()
        page.clock.run_for(640)
    advance_until(lambda: 'Bout 2' in caption.inner_text(), 'The second bout did not start', limit=2500)

    advance_until(lambda: controls.get_attribute('data-danger') is not None, 'The second bout did not approach', limit=6000)
    strike_once()
    advance_until(strike.is_disabled, 'The opener did not enter wind-up')
    assert combo.get_attribute('data-hits') == '0'
    advance_until(lambda: combo.get_attribute('data-hits') == '1', 'The opener did not connect')
    for hits in range(2, 5):
        wait = advance_until(lambda: strike.get_attribute('data-on-beat') is not None, 'The beat cue never opened')
        strike_once()
        wait += advance_until(lambda: combo.get_attribute('data-queued') is not None, 'The timed press was not queued')
        wait += advance_until(lambda: combo.get_attribute('data-queued') is None, 'The follow-up did not start')
        assert combo.get_attribute('data-hits') == str(hits - 1), (hits, combo.inner_text())
        wait += advance_until(lambda: combo.get_attribute('data-hits') == str(hits), f'Hit {hits} did not connect')
        assert combo.get_attribute('data-step') == str(hits)
        assert 200 <= wait <= 530, (hits, wait)
    assert combo.get_attribute('data-total') == '4'
    advance_until(lambda: combo.get_attribute('data-hits') == '0', 'The confirmed chain did not decay', limit=2400)
    page.clock.resume()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--file', type=Path)
    parser.add_argument('--canvas', action='store_true')
    parser.add_argument('--touch', action='store_true')
    parser.add_argument('--combo', action='store_true', help='Check missed and confirmed timed hits instead of the yard rewards.')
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
            if args.combo:
                play_combo(page, url, args.touch)
            else:
                play(page, url, args.touch)
            assert not (errors or external), (errors, external)
        browser.close()
    if args.combo:
        print(f'Confirmed a four-hit chain on beat, then reset after a pause at {viewport}.')
    else:
        print(f'Cleared two bouts, dodged, healed, claimed a prize and restored the equipped maul at {viewport}.')
