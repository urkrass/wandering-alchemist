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
        press('Choose your traveller')
        page.locator('.w-room[data-ready=true]').wait_for()
        for label in ('Archivist', 'Madder', 'Work cap', 'Field book'):
            page.locator('label').filter(has=page.get_by_role('radio', name=label, exact=True)).click()
        expect(page.get_by_role('img', name='Archivist wearing Madder wool, work cap and field book.')).to_be_visible()
        press('Turn character right')
        press('Walk')
        press('Wear this outfit')

        press('Begin the chapter')
        expect(page.get_by_role('heading', name='Walk the village')).to_be_visible()
        expect(page.locator('.quest-compass')).to_be_visible()
        page.keyboard.down('ArrowUp')
        expect(page.locator('.cc-count')).to_contain_text('2')
        page.keyboard.up('ArrowUp')
        capture('navigation-guide.webp')
        press('Pocket map')
        expect(page.locator('.pocket-fold')).to_have_attribute('aria-expanded', 'false')
        press('Pocket map')
        expect(page.locator('.pocket-fold')).to_have_attribute('aria-expanded', 'true')

        press('Village map')
        page.locator('.map-list [data-place=perfumer]').click()
        page.get_by_role('heading', name='The last perfumer', exact=True).wait_for()
        press('Take Elise’s field folio')
        page.locator('.wa-specimen-button[data-value=lavender]').click()
        expect(page.locator('.wa-mount img')).to_have_count(3)
        page.wait_for_function("Array.from(document.querySelectorAll('.wa-mount img')).every(i=>i.complete && i.naturalWidth>150)")
        page.locator('button[data-kind=track]').click()
        expect(page.locator('.pocket-track-label')).to_contain_text('Lavender')
        expect(page.locator('.quest-compass')).to_be_visible()
        press('Field folio')
        page.get_by_role('heading', name='The field folio', exact=True).wait_for()
        page.wait_for_function("localStorage.getItem('first-ferry:controls-complete:v1')==='yes'")
        press('Close folio')
        press('Sound and session')
        press('Replay controls guide')
        expect(page.get_by_role('heading', name='Walk the village')).to_be_visible()
        press('Skip guide')

        page.reload()
        press('Continue the chapter')
        expect(page.locator('.controls-coach')).to_be_hidden()
        press('Sound and session')
        press('Dress your traveller')
        for label in ('Archivist', 'Madder', 'Work cap', 'Field book'):
            expect(page.get_by_role('radio', name=label, exact=True)).to_be_checked()
        press('Close wardrobe')
        assert not errors, errors
        browser.close()
        print('Wardrobe, controls, collection illustrations, route tracking and reload passed.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--media', action='store_true')
    parser.add_argument('--file', type=Path, help='Open a single-file build from disk with networking disabled.')
    args = parser.parse_args()
    run(args.media, args.file)
