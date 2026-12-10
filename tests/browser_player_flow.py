"""Exercise the first objective and nearby interaction with real mouse, key and touch input."""

import os
from argparse import ArgumentParser
from math import hypot
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import activate, enter_village, game_url, position
from browser_quest_flow import finish_monitor, seed_quest, start_monitor


def wait_for_movement(page, start):
    page.wait_for_function("""start => {
        dispatchEvent(new PageTransitionEvent('pagehide'));
        const {x, z} = JSON.parse(localStorage.getItem('first-ferry:solo:v1')).player;
        return Math.hypot(x - start.x, z - start.z) > .18;
    }""", arg=start)


def check_mara_arrival(page):
    heading = page.get_by_role('heading', name='The last perfumer', exact=True, level=2)
    expect(heading).to_be_visible(timeout=30000)
    expect(page.locator('#interact')).to_be_hidden()
    assert not page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter.started")


def check_new_journey(page, url, touch):
    page.goto(url)
    enter_village(page, via_touch=touch)
    objective = page.locator('#objective')
    objective_panel = page.locator('#heading')
    route_action = page.locator('#objective-action')
    shell = page.locator('.wa-chapter')
    expect(objective).to_have_text('Talk to Mara')
    expect(objective_panel).to_have_attribute('data-target', 'perfumer')
    expect(shell).to_be_hidden()
    expect(page.locator('#interact')).to_be_hidden()

    expect(route_action).to_have_text('Walk to Mara')
    expect(route_action).to_be_in_viewport()
    spawn = position(page)
    if touch:
        route_action.tap()
    else:
        page.locator('#village').focus()
        page.keyboard.press('Tab')
        expect(route_action).to_be_focused()
        page.keyboard.press('Enter')
    expect(route_action).to_have_text('Stop walking')
    expect(route_action).to_be_in_viewport()
    wait_for_movement(page, spawn)
    activate(route_action, touch)
    expect(route_action).to_have_text('Walk to Mara')
    stopped = position(page)
    page.wait_for_timeout(420)
    settled = position(page)
    assert hypot(settled['x'] - stopped['x'], settled['z'] - stopped['z']) < .13, (stopped, settled)
    expect(shell).to_be_hidden()

    activate(route_action, touch)
    check_mara_arrival(page)
    start_monitor(page)
    activate(page.get_by_role('button', name='Take Elise’s field folio', exact=True), touch)
    assert page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter.started")
    expect(objective).to_have_text('Find orange peel')
    expect(objective_panel).to_have_attribute('data-target', 'market')
    finish_monitor(page)
    activate(page.get_by_role('button', name='Walk to the orange barrow', exact=True), touch)
    expect(route_action).to_have_text('Stop walking')
    expect(page.get_by_role('heading', name='The orange barrow', exact=True, level=2)).to_be_visible(timeout=30000)


def move_to_mara(page, context, touch):
    prompt = page.locator('#interact')
    expect(prompt).to_be_hidden()
    if not touch:
        page.keyboard.down('ArrowUp')
        try:
            expect(prompt).to_be_visible(timeout=6000)
        finally:
            page.keyboard.up('ArrowUp')
        return

    stick = page.locator('.touch-joystick')
    expect(stick).to_be_visible()
    box = stick.bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    pointer = context.new_cdp_session(page)
    pointer.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    try:
        pointer.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y - 25}]})
        expect(prompt).to_be_visible(timeout=6000)
    finally:
        pointer.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})


def check_manual_arrival(page, context, url, touch):
    # Start just outside Mara’s interaction radius, on the path from the square.
    seed_quest(page, (-4, 7), started=False)
    page.goto(url)
    enter_village(page, via_touch=touch)
    move_to_mara(page, context, touch)

    prompt = page.locator('#interact')
    expect(prompt).to_have_attribute('data-site', 'perfumer')
    expect(prompt).to_have_attribute('aria-label', 'Talk to Mara')
    expect(prompt).to_be_in_viewport(ratio=.99)
    expect(page.locator('#objective-action')).to_have_text('Talk')
    expect(page.locator('.wa-chapter')).to_be_hidden()
    if touch:
        expect(prompt.locator('kbd')).to_be_hidden()
        expect(prompt.locator('.interaction-touch')).to_be_visible()
        prompt.tap()
    else:
        expect(prompt.locator('kbd')).to_be_visible()
        expect(prompt.locator('kbd')).to_have_text('E')
        page.keyboard.press('KeyE')
    check_mara_arrival(page)


def run_flow(browser, url, viewport, touch):
    for fresh in (True, False):
        with browser.new_context(viewport=viewport, is_mobile=touch, has_touch=touch) as context:
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            if fresh:
                check_new_journey(page, url, touch)
            else:
                check_manual_arrival(page, context, url, touch)
            assert not errors, errors
    print(f"First objective, cancelled route and manual interaction passed at {viewport['width']}×{viewport['height']}.", flush=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    args = parser.parse_args()
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--no-sandbox', '--disable-webgl'])
        run_flow(browser, url, {'width': 1280, 'height': 768}, touch=False)
        run_flow(browser, url, {'width': 390, 'height': 740}, touch=True)
        browser.close()
