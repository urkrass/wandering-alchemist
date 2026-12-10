"""Wind the illustrated river wheel and lift the chest latch with real pointer drags."""

import os
import re
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import enter_village, game_url
from browser_quest_flow import interact, quest_button, seed_quest


def artwork_points(art, points):
    return art.evaluate("""(svg, points) => points.map(pair => {
        const point = new DOMPoint(...pair).matrixTransform(svg.getScreenCTM());
        return [point.x, point.y];
    })""", points)


def expect_hit(control, point):
    assert control.evaluate('(element, [x,y]) => element.contains(document.elementFromPoint(x, y))', point), point


def check_river(page, url):
    seed_quest(page, (-12, -7))
    page.goto(url)
    enter_village(page)
    interact(page, 'wheel', touch=False)
    expect(page.get_by_role('heading', name='The sluice wheel', exact=True)).to_be_visible()
    rig = page.locator('.wa-river-rig')
    art = rig.locator('.wa-river-art')
    illustration = rig.locator('.wa-river-illustration')
    expect(rig).to_have_attribute('data-river-state', 'slack')
    wheel = page.get_by_role('button', name='Turn the illustrated wheel', exact=True)
    # Follow the handle clockwise around the hub instead of clicking the hot spot.
    handle, *arc = artwork_points(art, [[215, 63], [227, 86], [230, 118], [221, 155]])
    expect_hit(wheel, handle)
    page.mouse.move(*handle)
    page.mouse.down()
    try:
        for coordinates in arc:
            page.mouse.move(*coordinates, steps=4)
        assert illustration.evaluate("part => parseFloat(part.style.getPropertyValue('--wa-river-drag'))") > 22
        expect(rig).to_have_attribute('data-river-state', 'slack')
    finally:
        page.mouse.up()
    expect(rig).to_have_attribute('data-river-state', 'winding')

    seconds = rig.locator('.wa-river-seconds')
    expect(seconds).to_have_text(re.compile(r'^\d+ s on the pawl$'))
    fill = rig.locator('.wa-river-meter i')
    remaining = fill.evaluate('bar => new DOMMatrixReadOnly(getComputedStyle(bar).transform).a')
    assert 0 < remaining <= 1, remaining
    page.wait_for_function("""initial => {
        const bar = document.querySelector('.wa-river-meter i');
        return bar && new DOMMatrixReadOnly(getComputedStyle(bar).transform).a < initial;
    }""", arg=remaining, timeout=1500)

    quest_button(page, 'Walk to the ferry chest')
    expect(page.get_by_role('heading', name='The flood chest', exact=True)).to_be_visible(timeout=12000)
    expect(rig).to_have_attribute('data-river-site', 'sluice')
    expect(rig).to_have_attribute('data-river-state', 'winding')

    latch = page.get_by_role('button', name='Lift the illustrated chest latch', exact=True)
    hand, = artwork_points(art, [[535, 182]])
    expect_hit(latch, hand)
    page.mouse.move(*hand)
    page.mouse.down()
    try:
        page.mouse.move(hand[0], hand[1] - 34, steps=8)
        assert illustration.evaluate("part => parseFloat(part.style.getPropertyValue('--wa-river-lift'))") < -8
        expect(rig).to_have_attribute('data-river-state', 'winding')
    finally:
        page.mouse.up()
    expect(rig).to_have_attribute('data-river-state', 'open', timeout=2500)
    expect(page.locator('.wa-seal')).to_have_attribute('data-seal-state', 'matching')
    expect(page.get_by_role('heading', name='The flood chest', exact=True)).to_be_visible()
    state = page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter")
    assert state['tide'] == 'open' and state['wheel'] is None, state


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    args = parser.parse_args()
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--no-sandbox', '--disable-webgl'])
        page = browser.new_page(viewport={'width': 1280, 'height': 768})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        check_river(page, url)
        assert not errors, errors
        browser.close()
    print('The live wheel drag started the pawl timer; walking to the chest and lifting the latch opened the vanilla seal.')
