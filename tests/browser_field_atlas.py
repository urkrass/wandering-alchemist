"""Check the cover, clothes, illustrated tasks, controls and tracking through their normal entry points."""
import argparse
from contextlib import nullcontext
import io
import os
from pathlib import Path

from PIL import Image
from playwright.sync_api import expect, sync_playwright

from browser_coop import classroom

ROOT = Path(__file__).resolve().parents[1]


def run(save_images, source_file=None):
    host = nullcontext((source_file.resolve().as_uri(), None)) if source_file else classroom()
    with host as (base, _), sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-webgl', '--disable-gpu'],
        )
        page = browser.new_page(offline=bool(source_file), viewport={'width': 1280, 'height': 800})
        page.set_default_timeout(35000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))

        def press(label):
            page.get_by_role('button', name=label, exact=True).click()

        def capture(filename):
            if save_images:
                picture = Image.open(io.BytesIO(page.screenshot())).convert('RGB')
                picture.save(ROOT / 'docs' / 'media' / filename, quality=87, method=6)

        page.goto(base)
        page.evaluate('document.fonts.ready')
        capture('title.webp')
        press('Sound & controls')
        music = page.locator('#volume-music')
        music.focus()
        page.keyboard.press('ArrowRight')
        expect(page.locator('.slider-row output').first).to_have_text('49%')
        page.get_by_role('tab', name='Sound', exact=True).press('ArrowRight')
        expect(page.get_by_role('tab', name='Controls', exact=True)).to_be_focused()
        expect(page.locator('#controls-panel')).to_be_visible()
        page.keyboard.press('Escape')

        if not source_file:
            press('Play with friends')
            page.locator('#code').fill('12')
            press('Join the village')
            expect(page.locator('#code')).to_have_attribute('aria-invalid', 'true')
            page.locator('#code').fill('ABCDEF')
            expect(page.locator('#room-state')).to_be_empty()
            page.get_by_role('tab', name='Join a room').press('ArrowRight')
            expect(page.locator('#code')).to_have_attribute('type', 'password')
            page.keyboard.press('Escape')
        press('Choose your traveller')
        page.locator('.w-room[data-ready=true]').wait_for()
        def pick(category, label):
            page.get_by_role('tab', name=category, exact=True).click()
            radio = page.get_by_role('radio', name=label, exact=True)
            radio.locator('..').click()
            expect(radio).to_be_checked()

        pick('Traveller', 'Archivist')
        pick('Mantle', 'Madder')
        figure = page.locator('.w-figure').bounding_box()
        head_x = figure['x'] + figure['width'] * .5
        head_y = figure['y'] + figure['height'] * .28
        start = float(page.locator('.w-set').get_attribute('data-angle'))
        page.mouse.move(head_x, head_y)
        page.mouse.down()
        page.mouse.move(head_x + 90, head_y + 2, steps=9)
        page.mouse.up()
        page.wait_for_function("a => Math.abs(Number(document.querySelector('.w-set').dataset.angle)-a) > .35", arg=start)
        page.mouse.click(head_x, head_y)
        expect(page.get_by_role('tab', name='Headwear')).to_have_attribute('aria-selected', 'true')
        cap = page.locator('.w-item[data-value=cap] .w-item-art').bounding_box()
        page.mouse.move(cap['x'] + cap['width'] / 2, cap['y'] + cap['height'] / 2)
        page.mouse.down()
        page.mouse.move(head_x, head_y, steps=10)
        expect(page.locator('.w-drop-label')).to_be_visible()
        page.mouse.up()
        expect(page.get_by_role('radio', name='Work cap')).to_be_checked()
        pick('Kit', 'Field book')
        expect(page.get_by_role('img', name='Archivist wearing Madder wool, work cap and field book.')).to_be_visible()
        press('Turn character right')
        press('Walk')
        press('Wear this outfit')

        press('Begin the chapter')
        press('Skip opening')
        expect(page.locator('#play:not([hidden]):not([aria-busy])')).to_be_visible()
        expect(page.locator('.controls-coach, #controls-hint')).to_have_count(0)
        expect(page.locator('#party')).to_be_hidden()
        expect(page.get_by_text('Solo journey', exact=True)).to_have_count(0)
        expect(page.locator('#interact')).to_be_hidden()
        expect(page.locator('.quest-compass')).to_be_hidden()
        page.keyboard.down('ArrowUp')
        try:
            expect(page.locator('.quest-compass')).to_be_visible()
            capture('navigation-guide.webp')
        finally:
            page.keyboard.up('ArrowUp')
        expect(page.locator('.quest-compass')).to_be_hidden()
        press('Pocket map')
        expect(page.locator('.pocket-fold')).to_have_attribute('aria-expanded', 'false')
        press('Pocket map')
        expect(page.locator('.pocket-fold')).to_have_attribute('aria-expanded', 'true')

        press('Village map')
        page.locator('.map-list [data-place=perfumer]').click()
        page.get_by_role('heading', name='The last perfumer', exact=True).wait_for()
        page.wait_for_function("""() => {
            const sheet = document.querySelector('.wa-chapter').getBoundingClientRect();
            return sheet.width >= 680 &&
                Math.abs(sheet.left + sheet.width / 2 - innerWidth / 2) < 4 &&
                Math.abs(sheet.top + sheet.height / 2 - innerHeight / 2) < 4;
        }""")
        expect(page.locator('#interact')).to_be_hidden()
        press('Close folio')
        scene = page.locator('#village')
        expect(page.locator('#interaction-beam')).to_have_count(0)
        prompt = page.locator('#interact')
        expect(prompt).to_be_visible()
        expect(prompt.locator('kbd')).to_have_text('E')
        expect(prompt).to_have_attribute('data-site', 'perfumer')
        expect(prompt).to_have_accessible_name('Talk to Mara')
        bounds = prompt.bounding_box()
        assert bounds['width'] <= 52, bounds
        assert 0 < bounds['y'] < page.viewport_size['height'] * .76, bounds
        expect(scene).to_have_attribute('data-action-target', 'perfumer')
        prompt.click()
        expect(scene).not_to_have_attribute('data-action-target', 'perfumer')
        page.get_by_role('heading', name='The last perfumer', exact=True).wait_for()
        press('Take Elise’s field folio')
        page.locator('.wa-specimen-button[data-value=lavender]').click()
        expect(page.locator('.wa-mount img')).to_have_count(3)
        page.wait_for_function("Array.from(document.querySelectorAll('.wa-mount img')).every(i=>i.complete && i.naturalWidth>150)")
        press('Walk to the lavender terrace')
        expect(page.locator('.pocket-track-label')).to_contain_text('Lavender')
        expect(page.locator('.quest-compass')).to_be_visible()
        stop = page.locator('#objective-action')
        expect(stop).to_have_text('Stop walking')
        stop.click()
        expect(page.locator('.quest-compass')).to_be_hidden()
        press('Field folio')
        page.get_by_role('heading', name='The field folio', exact=True).wait_for()
        press('Close folio')
        page.reload()
        press('Continue the chapter')
        expect(page.locator('.controls-coach')).to_have_count(0)
        expect(page.locator('#party')).to_be_hidden()
        press('Sound and session')
        press('Dress your traveller')
        for category, label in [('Traveller', 'Archivist'), ('Mantle', 'Madder'), ('Headwear', 'Work cap'), ('Kit', 'Field book')]:
            page.get_by_role('tab', name=category, exact=True).click()
            expect(page.get_by_role('radio', name=label, exact=True)).to_be_checked()
        press('Close wardrobe')
        assert not errors, errors
        browser.close()
        print('Wardrobe, nearby E prompt, clean solo HUD, tasks, route tracking and reload passed.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--media', action='store_true')
    parser.add_argument('--file', type=Path, help='Open a single-file build from disk with networking disabled.')
    args = parser.parse_args()
    run(args.media, args.file)
