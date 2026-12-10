"""Exercise the orange's real hit regions and direct selection from the seal tray."""

import os
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import enter_village, game_url
from browser_quest_flow import interact, quest_button, seed_quest
from browser_seal import MOLECULES, note_state, seal_choice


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
    expect(page.locator('.wa-fruit-cue')).to_contain_text('Juice wets the paper')
    press_layer(page, 'pith', touch)
    expect(labels.get_by_role('button', name=FRUIT_LABELS['pith'], exact=True)).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.wa-fruit-cue')).to_contain_text('white pith')
    press_layer(page, 'rind', touch)
    expect(page.locator('.wa-seal')).to_have_attribute('data-seal-state', 'matching')


def check_tray(page, touch):
    seal = page.locator('.wa-seal')
    tray = page.get_by_role('group', name='Engraved stamp plates', exact=True)
    expect(tray.get_by_role('button')).to_have_count(len(MOLECULES))
    cards = {molecule: seal_choice(page, molecule) for molecule in MOLECULES}
    for card in cards.values():
        expect(card).to_be_in_viewport(ratio=.95)
    wax = page.get_by_role('button', name='Press the wax seal', exact=True)
    expect(tray.locator('[aria-pressed=true]')).to_have_count(0)
    expect(wax).to_be_disabled()

    before = {molecule: card.bounding_box() for molecule, card in cards.items()}
    for molecule, activation in (('Limonene', 'Enter'), ('Linalool', 'Space'),
                                 ('Vanillin', 'Enter'), ('Limonene', 'Space')):
        choice = cards[molecule]
        if touch:
            choice.tap()
        else:
            choice.press(activation)
            expect(choice).to_be_focused()
        expect(tray.locator('[aria-pressed=true]')).to_have_count(1)
        expect(choice).to_have_attribute('aria-pressed', 'true')
        expect(seal.locator('.wa-die').get_by_role('img', name=f'{molecule} skeletal structure')).to_be_visible()
        expect(wax).to_be_enabled()
        expect(seal).to_have_attribute('data-seal-state', 'matching')
        expect(page.locator('.wa-message[data-kind=error]')).to_be_hidden()
        assert 'orange' not in note_state(page)['seals']
        for name, card in cards.items():
            after = card.bounding_box()
            assert all(abs(after[axis] - before[name][axis]) <= 1 for axis in after), (name, before[name], after)
    quest_button(page, 'Press the wax seal', touch)
    expect(seal).to_have_attribute('data-seal-state', 'matched')
    assert 'orange' in note_state(page)['seals']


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
        check_tray(page, touch)
        assert not errors, errors
    print(f'Orange cutaway and seal tray passed at {width}×{height}, reduced motion {reduced}.', flush=True)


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
