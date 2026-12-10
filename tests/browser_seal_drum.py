"""Exercise the orange's real hit regions and the seal drum's animated input."""

import os
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import enter_village, game_url
from browser_quest_flow import interact, quest_button, seed_quest


FRUIT_LABELS = {'flesh': 'Press the flesh', 'pith': 'Press the pith', 'rind': 'Flex the coloured rind'}


def open_orange(page, url, touch):
    seed_quest(page, (7, 6))
    page.goto(url)
    enter_village(page, via_touch=touch)
    interact(page, 'market', touch)
    expect(page.get_by_role('heading', name='The orange barrow', exact=True)).to_be_visible()


def press_layer(page, layer, touch):
    guide = page.locator(f'.wa-fruit-guides [data-layer="{layer}"] circle')
    hit = guide.evaluate("""mark => {
        const point = new DOMPoint(mark.cx.baseVal.value, mark.cy.baseVal.value).matrixTransform(mark.getScreenCTM());
        const region = document.elementFromPoint(point.x, point.y)?.closest('circle[data-kind="tab"]');
        return {x: point.x, y: point.y, layer: region?.dataset.value};
    }""")
    assert hit.get('layer') == layer, hit
    if touch:
        page.touchscreen.tap(hit['x'], hit['y'])
    else:
        page.mouse.click(hit['x'], hit['y'])


def check_cutaway(page, touch):
    fruit = page.locator('.wa-fruit-regions circle[data-value="rind"]')
    labels = page.get_by_role('group', name='Layers of the orange', exact=True)
    expect(fruit).to_be_in_viewport(ratio=.95)
    expect(labels).to_be_in_viewport(ratio=.95)
    fruit_bounds, label_bounds = fruit.bounding_box(), labels.bounding_box()
    assert fruit_bounds['width'] >= (150 if touch else 300), fruit_bounds
    clear = (fruit_bounds['x'] + fruit_bounds['width'] <= label_bounds['x']
             or label_bounds['x'] + label_bounds['width'] <= fruit_bounds['x']
             or fruit_bounds['y'] + fruit_bounds['height'] <= label_bounds['y']
             or label_bounds['y'] + label_bounds['height'] <= fruit_bounds['y'])
    assert clear, (fruit_bounds, label_bounds)
    for layer, name in FRUIT_LABELS.items():
        button = labels.get_by_role('button', name=name, exact=True)
        expect(button).to_be_in_viewport(ratio=.95)
        bounds = button.bounding_box()
        assert bounds['height'] >= 44, (name, bounds)
        guide = page.locator(f'.wa-fruit-guides [data-layer="{layer}"] circle')
        guide_y = guide.evaluate('mark => new DOMPoint(mark.cx.baseVal.value, mark.cy.baseVal.value).matrixTransform(mark.getScreenCTM()).y')
        assert abs(guide_y - bounds['y'] - bounds['height'] / 2) <= 1.5, (name, guide_y, bounds)

    press_layer(page, 'flesh', touch)
    expect(labels.get_by_role('button', name=FRUIT_LABELS['flesh'], exact=True)).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.wa-instruction')).to_contain_text('Juice wets the paper')
    press_layer(page, 'pith', touch)
    expect(labels.get_by_role('button', name=FRUIT_LABELS['pith'], exact=True)).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.wa-instruction')).to_contain_text('white pith')
    press_layer(page, 'rind', touch)
    expect(page.locator('.wa-seal')).to_have_attribute('data-seal-state', 'matching')


def expect_stamp(page, name):
    control = page.get_by_role('button', name=f'Stamp the {name} impression', exact=True)
    expect(control).to_be_visible()
    return control


def start_motion_probe(page):
    page.evaluate("""() => {
        const travel = new Map();
        const ghostVisibility = new Set();
        let frame;
        function inspect() {
            const drum = document.querySelector('.wa-seal .wa-die');
            for (const part of drum.querySelectorAll('.wa-drum-plate')) {
                const style = getComputedStyle(part);
                const x = style.transform === 'none' ? 0 : new DOMMatrixReadOnly(style.transform).m41;
                const horizontal = Math.round(x + (parseFloat(style.translate) || 0) + part.scrollLeft);
                if (!travel.has(part)) travel.set(part, new Set());
                travel.get(part).add(horizontal);
                if (part.classList.contains('wa-drum-ghost')) ghostVisibility.add(part.getAttribute('aria-hidden'));
            }
            frame = requestAnimationFrame(inspect);
        }
        frame = requestAnimationFrame(inspect);
        window.finishDrumProbe = () => {
            cancelAnimationFrame(frame);
            const samples = [...travel.values()].map(values => ({count: values.size, travel: Math.max(...values) - Math.min(...values)}));
            return {samples, ghostVisibility: [...ghostVisibility]};
        };
    }""")


def expect_motion(page, animated):
    page.wait_for_timeout(450)
    result = page.evaluate('window.finishDrumProbe()')
    samples = result['samples']
    assert samples, 'No seal frames were sampled.'
    moved = any(sample['count'] >= 3 and sample['travel'] >= 8 for sample in samples)
    assert moved == animated, samples
    assert result['ghostVisibility'] == (['true'] if animated else []), result
    expect(page.locator('.wa-drum-ghost')).to_have_count(0)


def swipe(context, page, control, to_right):
    box = control.bounding_box()
    start = box['x'] + box['width'] * (.24 if to_right else .76)
    end = box['x'] + box['width'] * (.76 if to_right else .24)
    y = box['y'] + box['height'] / 2
    client = context.new_cdp_session(page)
    client.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': start, 'y': y}]})
    try:
        for step in range(1, 7):
            x = start + (end - start) * step / 6
            client.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
    finally:
        client.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        client.detach()


def check_keyboard(page, reduced):
    expect_stamp(page, 'Linalool')
    start_motion_probe(page)
    left = page.get_by_role('button', name='Turn the seal drum left', exact=True)
    left.press('Enter')
    expect_stamp(page, 'Limonene')
    expect(page.locator('.wa-drum-index')).to_have_text('3 / 3')
    expect(left).to_be_focused()
    expect_motion(page, animated=not reduced)
    right = page.get_by_role('button', name='Turn the seal drum right', exact=True)
    right.press('Space')
    original = expect_stamp(page, 'Linalool')
    expect(page.locator('.wa-drum-index')).to_have_text('1 / 3')
    expect(right).to_be_focused()
    original.press('ArrowLeft')
    correct = expect_stamp(page, 'Limonene')
    expect(correct).to_be_focused()
    correct.press('ArrowRight')
    expect(expect_stamp(page, 'Linalool')).to_be_focused()


def check_swipes(context, page):
    seal = page.locator('.wa-seal')
    message = page.locator('.wa-message[data-kind="error"]')
    start_motion_probe(page)
    swipe(context, page, expect_stamp(page, 'Linalool'), to_right=True)
    correct = expect_stamp(page, 'Limonene')
    expect_motion(page, animated=True)
    expect(seal).to_have_attribute('data-seal-state', 'matching')
    expect(message).to_be_hidden()
    swipe(context, page, correct, to_right=False)
    expect_stamp(page, 'Linalool')
    expect(seal).to_have_attribute('data-seal-state', 'matching')
    expect(message).to_be_hidden()
    quest_button(page, 'Turn the seal drum left', touch=True)
    expect_stamp(page, 'Limonene').tap()
    expect(seal).to_have_attribute('data-seal-state', 'matched')


def run_case(browser, url, viewport, reduced=False):
    width, height = viewport
    touch = width < 600
    with browser.new_context(viewport={'width': width, 'height': height}, is_mobile=touch, has_touch=touch,
                             reduced_motion='reduce' if reduced else 'no-preference') as context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        open_orange(page, url, touch)
        check_cutaway(page, touch)
        if touch:
            check_swipes(context, page)
        else:
            check_keyboard(page, reduced)
        assert not errors, errors
    print(f'Orange cutaway and seal drum passed at {width}×{height}, reduced motion {reduced}.', flush=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    args = parser.parse_args()
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--no-sandbox', '--disable-webgl'])
        run_case(browser, url, (1366, 768))
        run_case(browser, url, (320, 568))
        run_case(browser, url, (1366, 768), reduced=True)
        browser.close()
