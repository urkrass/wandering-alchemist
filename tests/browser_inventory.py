"""Run after npm run build. Exercise a stocked pack with keyboard and touch."""
import json
import os
import subprocess
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import activate, enter_village, game_url

ROOT = Path(__file__).resolve().parents[1]


def stocked_save():
    # Use the game's own defaults so the fixture follows the save schema.
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import {initialChapter,spawn} from './shared/chapter.js';
        import {initialAlchemy,playerRecord,ITEMS} from './shared/alchemy.js';
        const chapter={...initialChapter(),started:true,items:['orange']};
        const alchemy=initialAlchemy();
        alchemy.players.solo={...playerRecord(alchemy,'solo'),satchel:{'sample-iron':2}};
        alchemy.stock=Object.fromEntries(Object.keys(ITEMS).map(id=>[id,3]));
        alchemy.documents=['field-atlas'];
        console.log(JSON.stringify({version:2,player:spawn,chapter,alchemy}));
    """], cwd=ROOT))


def check(browser, url, save, touch):
    viewport = {'width': 390, 'height': 844} if touch else {'width': 1152, 'height': 720}
    page = browser.new_page(viewport=viewport, has_touch=touch)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script("localStorage.setItem('first-ferry:solo:v1', JSON.stringify(%s))" % json.dumps(save))
    page.goto(url)
    enter_village(page, touch)
    find = page.locator

    def press(selector):
        activate(find(selector), touch)

    def avatar_ready():
        expect(find('.kit-avatar canvas')).to_be_visible()
        page.wait_for_function("""() => {
            const c = document.querySelector('.kit-avatar canvas');
            const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let opaque = 0;
            for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 230) opaque++;
            return opaque > c.width * c.height * .05;
        }""", timeout=8000)

    if touch:
        press('#inventory-btn')
    else:
        page.keyboard.press('KeyI')
    expect(find('#field-panel')).to_be_visible()
    avatar_ready()
    expect(find('[data-entry=satchel-sample-iron] .kit-count')).to_have_text('× 2')
    expect(find('[data-entry=stock-sample-iron] .kit-count')).to_have_text('× 3')
    expect(find('[data-entry=quest-orange]')).to_be_visible()

    if touch:
        press('[data-tool=pick]')
    else:
        find('[data-tool=pick]').drag_to(find('.kit-avatar'))
    expect(find('[data-tool=pick]')).to_have_attribute('aria-pressed', 'true')
    expect(find('[data-worn=hand] img')).to_be_visible()
    press('[data-worn=hand]')
    expect(find('[data-tool=pick]')).to_have_attribute('aria-pressed', 'false')
    expect(find('[data-worn=hand]')).to_have_attribute('data-empty', '')
    press('[data-tool=snips]')
    expect(find('[data-tool=snips]')).to_have_attribute('aria-pressed', 'true')

    press('[data-worn=hat]')
    expect(find('#w-tab-hat')).to_have_attribute('aria-selected', 'true')
    press('.w-item[data-value=cap]')
    press('.w-wear')
    expect(find('.wardrobe-dialog')).not_to_be_visible()
    expect(find('[data-worn=hat]')).to_have_attribute('aria-label', 'Change Work cap')
    expect(find('[data-tool=snips]')).to_have_attribute('aria-pressed', 'true')
    avatar_ready()

    # Every stack must be reachable exactly once across pages, including
    # the study copy on the shelf and the loose copies held for trade.
    found = []
    pages = 0
    while True:
        found.extend(find('.kit-grid [data-entry]').evaluate_all('els=>els.map(e=>e.dataset.entry)'))
        more = find('[data-shift="1"]')
        if more.is_disabled():
            break
        assert len(found) <= len(save['alchemy']['stock']) + 5, 'Pagination did not terminate'
        activate(more, touch)
        pages += 1
    expected = ['pick', 'snips', 'quest-orange', 'satchel-sample-iron', 'shelf-field-atlas']
    expected.extend('stock-' + name for name in save['alchemy']['stock'])
    assert sorted(found) == sorted(expected), found
    for _ in range(pages):
        press('[data-shift="-1"]')
    expect(find('[data-tool=snips]')).to_have_attribute('aria-pressed', 'true')
    if touch:
        press('#dismiss')
    else:
        page.keyboard.press('KeyI')
    expect(find('#sheet')).not_to_be_visible()
    assert not errors, errors
    page.close()
    print('Passed inventory', viewport)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    args = parser.parse_args()
    fixture = stocked_save()
    with game_url(None, args.dist) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--disable-webgl'])
        for touch in (False, True):
            check(browser, url, fixture, touch)
        browser.close()
