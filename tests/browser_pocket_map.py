"""Run against a Vite build. Set CHROMIUM_PATH to use a system Chromium."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os

from playwright.sync_api import expect, sync_playwright


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def check_map(page, width, height, url):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    page.locator('#solo').click()
    panel = page.locator('.pocket-plan')
    fold = page.locator('.pocket-fold')
    arrow = page.locator('.quest-compass')
    caption = page.locator('#caption')
    label = page.locator('.pocket-track-label')
    small = width <= 550 or height <= 460
    expect(fold).to_have_attribute('aria-expanded', str(not small).lower(), timeout=45000)
    if small:
        fold.click()
    expect(label).to_have_text('Mara')
    expect(arrow).to_be_visible()
    expect(caption).to_be_visible()
    # Font load can alter the height of the objective and the opening subtitle.
    page.evaluate('document.fonts.ready')
    page.wait_for_function("""() => {
        const a = document.querySelector('.pocket-plan').getBoundingClientRect();
        const b = document.querySelector('#caption').getBoundingClientRect();
        return a.bottom <= b.top || a.left >= b.right || a.right <= b.left;
    }""")
    fold.click()
    page.reload()
    page.locator('#solo').click()
    expect(fold).to_have_attribute('aria-expanded', 'false', timeout=45000)
    page.get_by_role('button', name='Open full village map').click()
    expect(page.locator('#sheet[open]')).to_be_visible()
    expect(arrow).to_be_hidden()
    if not small:
        page.locator('button[data-place="perfumer"]').click()
        expect(page.locator('.wa-exit')).to_be_visible(timeout=45000)
        expect(panel).to_be_hidden()
        expect(arrow).to_be_hidden()
        page.locator('.wa-exit').click()
        fold.click()
        expect(page.locator('.pocket-range')).to_have_text('Here')
        expect(arrow).to_be_hidden()
        page.locator('#interact').click()
        page.locator('[data-type=accept]').click()
        page.locator('.wa-chapter button[data-value=lavender]').click()
        page.locator('.wa-route[data-value=garden]').click()
        expect(label).to_have_text('Lavender terrace')
        expect(arrow).to_be_visible()
        page.locator('.pocket-next').click()
        expect(label).to_have_text('Sluice wheel')
    assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--dist', default=Path(__file__).resolve().parents[1]/'dist')
    args = parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietFiles, directory=args.dist)) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--disable-webgl', '--no-sandbox'])
            for width, height in [(1152, 720), (390, 700), (568, 320)]:
                context = browser.new_context(viewport={'width': width, 'height': height})
                check_map(context.new_page(), width, height, f'http://127.0.0.1:{server.server_port}')
                context.close()
                print(f'{width}x{height} passed', flush=True)
            browser.close()
        finally:
            server.shutdown()
