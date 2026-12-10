"""Exercise touch movement and handedness against a built or hosted game in Chromium."""

import os
from argparse import ArgumentParser
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from math import hypot
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextmanager
def game_url(url, dist):
    if url:
        yield url
        return
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietFiles, directory=dist)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()


def activate(control, via_touch):
    if via_touch:
        control.tap()
    else:
        control.click()


def enter_village(page, via_touch=False):
    expect(page.locator('#title-screen:not([inert])')).to_be_visible(timeout=30000)
    begin = page.locator('#solo')
    fresh = begin.inner_text().strip() == 'Begin the chapter'
    activate(begin, via_touch)
    if fresh:
        skip = page.get_by_role('button', name='Skip opening')
        expect(skip).to_be_visible(timeout=30000)
        activate(skip, via_touch)
    expect(page.locator('#play:not([aria-busy])')).to_be_visible(timeout=45000)


def open_controls(page, button, via_touch=False):
    activate(page.locator(button), via_touch)
    activate(page.get_by_role('tab', name='Controls'), via_touch)
    expect(page.locator('#controls-panel')).to_be_visible()


def joystick_corner(page, side):
    joystick = page.locator('.touch-joystick')
    expect(joystick).to_be_visible()
    expect(page.locator('#hud')).to_have_attribute('data-joystick-side', side)
    w, h = page.viewport_size['width'], page.viewport_size['height']
    box = joystick.bounding_box()
    left, right = box['x'], w - box['x'] - box['width']
    bottom = h - box['y'] - box['height']
    assert 0 <= bottom < 60 and box['y'] >= 0, (h, box)
    assert left >= 0 and right >= 0 and (left if side == 'left' else right) < 60, (w, box)
    assert (left < right) == (side == 'left'), box
    assert joystick.evaluate('element => { const r = element.getBoundingClientRect(); return element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }')
    return box


def position(page):
    return page.evaluate("""() => {
        dispatchEvent(new PageTransitionEvent('pagehide'));
        return JSON.parse(localStorage.getItem('first-ferry:solo:v1')).player;
    }""")


def expect_upward_movement(page, before):
    page.wait_for_function("""start => {
        dispatchEvent(new PageTransitionEvent('pagehide'));
        const {x, z} = JSON.parse(localStorage.getItem('first-ferry:solo:v1')).player;
        return x < start.x - .15 && z < start.z - .35;
    }""", arg=before, timeout=6000)


def drag_and_stop(page, touch, box, end):
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    before = position(page)
    touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    try:
        # Pull up outside the base. Capture should keep the same finger in control.
        touch.send('Input.dispatchTouchEvent', {
            'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y - box['height'] * .82}],
        })
        expect_upward_movement(page, before)
    finally:
        touch.send('Input.dispatchTouchEvent', {'type': end, 'touchPoints': []})
    stopped = position(page)
    page.wait_for_timeout(520)
    final = position(page)
    assert hypot(final['x'] - stopped['x'], final['z'] - stopped['z']) < .13, (end, stopped, final)


def check_mobile(browser, url):
    with browser.new_context(viewport={'width': 390, 'height': 740}, is_mobile=True, has_touch=True) as context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        touch = context.new_cdp_session(page)
        page.goto(url)
        expect(page.locator('#title-screen:not([inert])')).to_be_visible(timeout=30000)
        open_controls(page, '#title-settings', via_touch=True)
        expect(page.locator('input[name=joystick-side][value=left]')).to_be_checked()
        page.locator('#dismiss').tap()
        enter_village(page, via_touch=True)
        drag_and_stop(page, touch, joystick_corner(page, 'left'), 'touchEnd')

        open_controls(page, '#settings-btn', via_touch=True)
        expect(page.locator('.touch-joystick')).to_be_hidden()
        right = page.get_by_role('radio', name='Right', exact=True)
        right.locator('..').tap()
        expect(right).to_be_checked()
        page.locator('#dismiss').tap()
        joystick_corner(page, 'right')

        page.reload()
        enter_village(page, via_touch=True)
        joystick_corner(page, 'right')
        page.set_viewport_size({'width': 740, 'height': 390})
        drag_and_stop(page, touch, joystick_corner(page, 'right'), 'touchCancel')
        assert not errors, errors


def check_non_touch(browser, url, coarse_pointer=False):
    viewport = {'width': 390 if coarse_pointer else 1100, 'height': 740}
    with browser.new_context(viewport=viewport, is_mobile=coarse_pointer, has_touch=coarse_pointer) as context:
        page = context.new_page()
        if coarse_pointer:
            page.add_init_script("Object.defineProperty(navigator, 'maxTouchPoints', {value: 0})")
        page.goto(url)
        assert page.evaluate('navigator.maxTouchPoints') == 0
        if coarse_pointer:
            assert page.evaluate("matchMedia('(any-pointer: coarse)').matches")
        expect(page.locator('#title-screen:not([inert])')).to_be_visible(timeout=30000)
        open_controls(page, '#title-settings', via_touch=coarse_pointer)
        expect(page.locator('.joystick-setting')).to_have_count(0)
        activate(page.locator('#dismiss'), coarse_pointer)
        enter_village(page, via_touch=coarse_pointer)
        expect(page.locator('.touch-joystick')).to_have_count(0)
        open_controls(page, '#settings-btn', via_touch=coarse_pointer)
        expect(page.locator('.joystick-setting')).to_have_count(0)
        activate(page.locator('#dismiss'), coarse_pointer)
        before = position(page)
        page.keyboard.down('ArrowUp')
        try:
            expect_upward_movement(page, before)
        finally:
            page.keyboard.up('ArrowUp')


def check_wide_touch(browser, url):
    with browser.new_context(viewport={'width': 1100, 'height': 740}, has_touch=True) as context:
        page = context.new_page()
        page.goto(url)
        assert page.evaluate('navigator.maxTouchPoints') > 0
        expect(page.locator('#title-screen:not([inert])')).to_be_visible(timeout=30000)
        open_controls(page, '#title-settings')
        setting = page.locator('.joystick-setting')
        joystick = page.locator('.touch-joystick')
        expect(setting).to_be_hidden()
        controls = page.get_by_role('tab', name='Controls')
        controls.dispatch_event('pointerdown', {'pointerType': 'touch'})
        expect(setting).to_be_hidden()
        controls.tap()
        expect(setting).to_be_visible()
        expect(page.locator('input[name=joystick-side][value=left]')).to_be_checked()
        page.locator('#dismiss').click()
        enter_village(page)
        expect(joystick).to_be_hidden()

        open_controls(page, '#settings-btn', via_touch=True)
        expect(setting).to_be_visible()
        page.locator('#dismiss').tap()
        drag_and_stop(page, context.new_cdp_session(page), joystick_corner(page, 'left'), 'touchEnd')

        page.keyboard.press('ArrowUp')
        expect(joystick).to_be_hidden()
        open_controls(page, '#settings-btn')
        expect(setting).to_be_hidden()
        page.locator('#dismiss').click()

        page.locator('#journal-btn').tap()
        page.get_by_role('button', name='Close folio').tap()
        joystick_corner(page, 'left')
        page.mouse.move(4, 4)
        expect(joystick).to_be_hidden()

        page.locator('#journal-btn').tap()
        page.get_by_role('button', name='Close folio').tap()
        joystick_corner(page, 'left')
        page.mouse.down()
        try:
            expect(joystick).to_be_hidden()
        finally:
            page.mouse.up()


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    args = parser.parse_args()
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox', '--disable-webgl'],
        )
        check_mobile(browser, url)
        check_wide_touch(browser, url)
        check_non_touch(browser, url)
        check_non_touch(browser, url, coarse_pointer=True)
        browser.close()
    print('Joystick responds to trusted touch on phones and laptops, hides for mouse and keyboard, and keeps its saved side.')
