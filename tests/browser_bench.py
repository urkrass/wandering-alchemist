"""Visit the glassware from a saved workshop and pour the recipe through its controls."""
import argparse
from contextlib import ExitStack
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright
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

        tap('Continue the chapter')
        page.locator('#interact').wait_for()
        page.keyboard.press('KeyE')
        tap('Handle the glassware')
        for count, material in enumerate(('Vanilla pod', 'Lavender', 'Lavender', 'Orange peel', 'Orange peel', 'Orange peel'), 1):
            tap('Select ' + material)
            assert page.get_by_role('button', name='Select ' + material, exact=True).get_attribute('aria-pressed') == 'true'
            tap('Pour into flacon')
            page.locator('.pb-meter[aria-valuenow="' + str(count) + '"]').wait_for()
        expected = ['vanilla', 'lavender', 'lavender', 'orange', 'orange', 'orange']
        page.wait_for_function('key => JSON.parse(localStorage.getItem(key)).chapter.blend.length === 6', arg=save_key)
        assert page.evaluate('key => JSON.parse(localStorage.getItem(key)).chapter.blend', save_key) == expected
        tap('Return to the village')
        page.keyboard.press('KeyE')
        page.get_by_role('heading', name='Fit the glass stopper', exact=True).wait_for()
        assert not errors, errors
        print('Entered the 3D bench, saved all six physical pours and returned to the stopper stage.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--file', type=Path, help='Open a single-file build from disk with networking disabled.')
    run(parser.parse_args().file)
