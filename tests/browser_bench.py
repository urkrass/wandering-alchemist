"""Follow the blending bench's bottle, flacon and treadle guidance in Chromium."""
import argparse
from contextlib import ExitStack
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading

from playwright.sync_api import expect, sync_playwright
from browser_solo import QuietFiles

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = {
    'chapter': {
        'version': 1, 'started': True, 'tide': 'open',
        'items': ['orange', 'lavender', 'vanilla'], 'seals': ['orange', 'lavender', 'vanilla'],
        'inscriptions': ['rain', 'paper', 'spark'], 'cedar': True,
        'observed': ['fresh', 'noon', 'dusk'], 'blend': [], 'bottled': False,
        'complete': False, 'wheel': None, 'air': None,
    },
    'player': {'x': -8, 'z': 2, 'facing': 2.4},
}


def run(source_file=None):
    with ExitStack() as stack:
        if source_file:
            url = source_file.resolve().as_uri()
        else:
            server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietFiles, directory=ROOT / 'dist'))
            threading.Thread(target=server.serve_forever, daemon=True).start()
            stack.callback(server.server_close)
            stack.callback(server.shutdown)
            url = f'http://127.0.0.1:{server.server_port}'
        playwright = stack.enter_context(sync_playwright())
        browser = playwright.chromium.launch(
            executable_path=os.getenv('CHROMIUM_PATH'),
            args=['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
        )
        stack.callback(browser.close)
        page = browser.new_page(offline=bool(source_file), viewport={'width': 960, 'height': 635})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        save_key = 'first-ferry:solo:v1'
        page.add_init_script('localStorage.setItem(' + json.dumps(save_key) + ',' + json.dumps(json.dumps(SNAPSHOT)) + ');')
        page.goto(url)

        def tap(name):
            page.get_by_role('button', name=name, exact=True).click()

        bench = page.locator('.physical-bench')
        guide = bench.locator('.pb-guide strong')

        def marker(target):
            return bench.locator('.pb-marker[data-target="' + target + '"]')

        def marker_point(target):
            mark = marker(target)
            expect(mark).to_be_visible()
            return mark.evaluate('(node) => [parseFloat(node.style.left), parseFloat(node.style.top)]')

        tap('Continue the chapter')
        page.locator('#interact').wait_for()
        page.keyboard.press('KeyE')
        tap('Handle the glassware')
        expect(guide).to_contain_text('vanilla', ignore_case=True)
        expect(marker('vanilla')).to_be_visible()

        # The current hint and its scene marker still fit at phone width.
        page.set_viewport_size({'width': 360, 'height': 760})
        expect(guide).to_be_visible()
        expect(marker('vanilla')).to_be_in_viewport()
        assert bench.evaluate('node => node.scrollWidth === innerWidth')
        assert marker('vanilla').bounding_box()['y'] < bench.locator('.pb-desk').bounding_box()['y']
        page.mouse.click(*marker_point('vanilla'))
        expect(bench.get_by_role('button', name='Select Vanilla pod', exact=True)).to_have_attribute('aria-pressed', 'true')
        expect(marker('flask')).to_be_visible()
        page.set_viewport_size({'width': 960, 'height': 635})

        tap('Select Orange peel')
        expect(bench.get_by_role('progressbar')).to_have_attribute('aria-valuenow', '0')
        expect(marker('vanilla')).to_be_visible()
        expect(guide).to_contain_text('Switch to vanilla pod')
        expect(bench.get_by_role('button', name='Pour into flacon', exact=True)).to_be_disabled()

        recipe = (
            ('vanilla', 'Vanilla pod'), ('lavender', 'Lavender'), ('lavender', 'Lavender'),
            ('orange', 'Orange peel'), ('orange', 'Orange peel'), ('orange', 'Orange peel'),
        )
        for count, (ingredient, material) in enumerate(recipe, 1):
            expect(marker(ingredient)).to_be_visible(timeout=20000)
            button = bench.get_by_role('button', name='Select ' + material, exact=True)
            if count == 1:
                page.mouse.move(*marker_point(ingredient))
                page.mouse.down()
                expect(button).to_have_attribute('aria-pressed', 'true')
                page.mouse.move(*marker_point('flask'), steps=12)
                page.mouse.up()
            else:
                button.press('Enter')
                expect(button).to_have_attribute('aria-pressed', 'true')
                expect(marker('flask')).to_be_visible()
                bench.get_by_role('button', name='Pour into flacon', exact=True).press('Enter')
            expect(bench.get_by_role('progressbar')).to_have_attribute('aria-valuenow', str(count))
        expected = [ingredient for ingredient, _ in recipe]
        page.wait_for_function('key => JSON.parse(localStorage.getItem(key)).chapter.blend.length === 6', arg=save_key)
        assert page.evaluate('key => JSON.parse(localStorage.getItem(key)).chapter.blend', save_key) == expected

        expect(guide).to_contain_text('treadle', ignore_case=True)
        expect(marker('stopper')).to_be_hidden()
        tap('Go to the air treadle')
        expect(page.get_by_role('heading', name='The air treadle', exact=True)).to_be_visible(timeout=20000)
        tap('Press the treadle')
        tap('Walk back to the blending bench')
        expect(marker('stopper')).to_be_visible(timeout=20000)
        expect(bench.get_by_role('button', name='Fit the glass stopper', exact=True)).to_be_enabled()
        page.mouse.click(*marker_point('stopper'))
        page.wait_for_function('key => JSON.parse(localStorage.getItem(key)).chapter.bottled', arg=save_key)
        expect(guide).to_contain_text('First Ferry is ready')
        expect(bench.locator('.pb-guide')).to_contain_text('fountain')
        assert not errors, errors
        print('Followed bottle and flacon markers, corrected a selection, poured six measures and fitted the stopper after the treadle.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, help='Open a single-file build from disk with networking disabled.')
    run(parser.parse_args().file)
