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
    page.get_by_role('button',name='Skip opening').click()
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
    plate = page.locator('.pocket-chart .chart-aerial').get_attribute('href')
    assert page.locator('.pocket-chart').evaluate("""async (chart, source) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const {width, height} = chart.viewBox.baseVal;
        return image.naturalWidth === 3 * width && image.naturalHeight === 3 * height;
    }""", plate)
    expect(arrow).to_be_hidden()
    expect(caption).to_be_hidden()
    fold.click()
    page.reload()
    page.locator('#solo').click()
    expect(fold).to_have_attribute('aria-expanded', 'false', timeout=45000)
    page.get_by_role('button', name='Open full village map').click()
    expect(page.locator('#sheet[open]')).to_be_visible()
    expect(page.locator('.village-chart .chart-aerial')).to_have_attribute('href', plate)
    expect(arrow).to_be_hidden()
    if width == 390:
        expect(panel).to_have_attribute('hidden', '')
        page.set_viewport_size({'width': 320, 'height': 568})
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        page.locator('#dismiss').click()
        expect(panel).to_be_visible()
        toolbar = page.locator('.hud-tools').bounding_box()
        assert panel.bounding_box()['y'] >= toolbar['y'] + toolbar['height']
        page.get_by_role('button', name='Field folio').click(timeout=5000)
        expect(page.get_by_role('heading', name='The field folio')).to_be_visible()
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
        expect(arrow).to_be_hidden()
        page.locator('.pocket-next').click()
        expect(label).to_have_text('Sluice wheel')
        page.get_by_role('button', name='Field folio').click()
        expect(page.get_by_role('heading', name='The village route')).to_be_visible()
        expect(page.locator('.wa-map .chart-aerial')).to_have_attribute('href', plate)
        expect(page.locator('.wa-map-clue-active text')).to_have_text(['Market', 'Garden', 'River'])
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
