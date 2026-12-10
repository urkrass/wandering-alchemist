"""Run against a Vite build. Set CHROMIUM_PATH to use a system Chromium."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os

from playwright.sync_api import expect, sync_playwright

from browser_joystick import activate


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def wait_for_corner(page, above_stick=False):
    page.wait_for_function("""aboveStick => {
        const bounds = selector => document.querySelector(selector).getBoundingClientRect();
        const map = bounds('.pocket-plan');
        const tools = bounds('.hud-tools');
        const right = innerWidth <= 700 ? 8 : 16;
        const bottom = aboveStick ? bounds('.touch-joystick').top - 8 : innerHeight - (innerWidth <= 700 ? 8 : 14);
        return map.height > 0 && map.top >= tools.bottom + 7 &&
            Math.abs(innerWidth - map.right - right) < 1 && Math.abs(map.bottom - bottom) < 1;
    }""", arg=above_stick)


def check_touch_stack(page):
    joystick = page.locator('.touch-joystick')
    expect(joystick).to_be_visible()
    left_stick = joystick.bounding_box()
    party = page.locator('#party').evaluate("""label => {
        label.hidden = false;
        const bounds = label.getBoundingClientRect().toJSON();
        label.hidden = true;
        return bounds;
    }""")
    assert party['left'] < 20 and party['bottom'] <= left_stick['y'] - 7, (party, left_stick)
    page.locator('#hud').evaluate("hud => { hud.dataset.joystickSide = 'right'; }")
    wait_for_corner(page, above_stick=True)

    caption = page.locator('#caption')
    caption.evaluate("""line => {
        line.textContent = 'Take the path by the water, then bring the samples from the garden and market back to Mara at the perfumery.';
        line.hidden = false;
    }""")
    page.wait_for_function("""() => {
        const map = document.querySelector('.pocket-plan').getBoundingClientRect();
        const line = document.querySelector('#caption').getBoundingClientRect();
        const view = document.querySelector('.pocket-chart').getBoundingClientRect();
        return line.height > 0 && line.left < map.right && line.right > map.left &&
            line.bottom <= map.top - 7 && line.top >= 0 && view.height > 0;
    }""")
    caption.evaluate("line => { line.hidden = true; line.textContent = ''; }")

    page.mouse.move(1, 1)
    expect(joystick).to_be_hidden()
    wait_for_corner(page)
    fold = page.locator('.pocket-fold')
    fold.tap()
    expect(joystick).to_be_visible()
    wait_for_corner(page, above_stick=True)
    fold.tap()


def check_map(page, width, height, url, touch=False):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    press = partial(activate, via_touch=touch)
    page.goto(url)
    press(page.locator('#solo'))
    press(page.get_by_role('button',name='Skip opening'))
    panel = page.locator('.pocket-plan')
    fold = page.locator('.pocket-fold')
    arrow = page.locator('.quest-compass')
    caption = page.locator('#caption')
    label = page.locator('.pocket-track-label')
    small = width <= 550 or height <= 460
    expect(fold).to_have_attribute('aria-expanded', str(not small).lower(), timeout=45000)
    if small:
        press(fold)
    expect(label).to_have_text('Mara')
    wait_for_corner(page)
    if touch:
        check_touch_stack(page)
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
    press(fold)
    page.reload()
    press(page.locator('#solo'))
    expect(fold).to_have_attribute('aria-expanded', 'false', timeout=45000)
    press(page.get_by_role('button', name='Open full village map'))
    expect(page.locator('#sheet[open]')).to_be_visible()
    expect(page.locator('.village-chart .chart-aerial')).to_have_attribute('href', plate)
    expect(arrow).to_be_hidden()
    if width == 390:
        expect(panel).to_have_attribute('hidden', '')
        page.set_viewport_size({'width': 320, 'height': 568})
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        press(page.locator('#dismiss'))
        expect(panel).to_be_visible()
        wait_for_corner(page)
        press(page.get_by_role('button', name='Field folio'))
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
        page.get_by_role('button', name='Walk to the lavender terrace', exact=True).click()
        expect(label).to_have_text('Lavender terrace')
        expect(arrow).to_be_visible()
        stop = page.locator('#objective-action')
        expect(stop).to_have_text('Stop walking')
        stop.click()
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
            for width, height, touch in [(1152, 720, False), (390, 700, True), (568, 320, True)]:
                context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=touch, is_mobile=touch)
                check_map(context.new_page(), width, height, f'http://127.0.0.1:{server.server_port}', touch)
                context.close()
                print(f'{width}x{height} passed', flush=True)
            browser.close()
        finally:
            server.shutdown()
