"""Check the large molecular seal controls and collect all three specimens in Chromium."""

import json
import os
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import activate, enter_village, game_url


QUESTS = (
    dict(ingredient='orange', site='market', x=7, z=6, heading='The orange barrow',
         expose='Flex the coloured rind', target='Limonene', initial='Linalool',
         collect='Fold the peel into the case', filed='Orange peel is in the shared case.'),
    dict(ingredient='lavender', site='garden', x=9, z=-7, heading='The lavender terrace',
         expose='Rub the illustrated lavender sprig', target='Linalool', initial='Vanillin',
         collect='Wrap the flowering sprig', filed='Lavender is in the shared case.'),
    dict(ingredient='vanilla', site='sluice', x=-8, z=-7, heading='The flood chest',
         expose=None, target='Vanillin', initial='Limonene',
         collect='Pack the sealed jar', filed='Vanilla pod is in the shared case.'),
)
MOLECULES = ('Limonene', 'Linalool', 'Vanillin')
VIEWPORTS = ((1366, 768, 160), (320, 568, 110), (568, 320, 75))


def fixture(quest):
    chapter = dict(version=1, started=True, tide='open' if quest['site'] == 'sluice' else 'closed',
                   items=[], seals=[], inscriptions=[], cedar=False, observed=[], blend=[],
                   bottled=False, complete=False, wheel=None, air=None)
    return {'chapter': chapter, 'player': {'x': quest['x'], 'z': quest['z'], 'facing': 0}}


def note_state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter")


def set_viewport(page, width, height):
    dims = {'width': width, 'height': height}
    if page.viewport_size != dims:
        page.set_viewport_size(dims)
        page.wait_for_function('({width,height}) => innerWidth === width && innerHeight === height', arg=dims)
        page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')


def seal_choice(page, molecule):
    return page.get_by_role('button', name=f'Select {molecule} stamp', exact=True)


def check_layout(page, viewport):
    width, height, face_height = viewport
    set_viewport(page, width, height)
    seal = page.locator('.wa-seal[data-seal-state=matching]')
    expect(seal).to_be_visible()
    bounds = page.locator('.wa-chapter').bounding_box()
    assert -1 <= bounds['x'] < bounds['x'] + bounds['width'] <= width + 1, bounds
    assert -1 <= bounds['y'] < bounds['y'] + bounds['height'] <= height + 1, bounds
    assert page.locator('.wa-copy').evaluate('node => node.scrollWidth <= node.clientWidth + 1')
    expect(seal.locator('.wa-seal-clue')).to_be_in_viewport(ratio=.95)

    paper = seal.locator('.wa-rubbing-print .wa-molecule')
    expect(paper).to_be_in_viewport(ratio=.95)
    paper_bounds = paper.bounding_box()
    assert paper_bounds['height'] >= face_height - 1, (viewport, paper_bounds)

    expect(page.locator('.wa-seal-tray .wa-seal-choice')).to_have_count(len(MOLECULES))
    for molecule in MOLECULES:
        button = seal_choice(page, molecule)
        expect(button).to_be_in_viewport(ratio=.95)
        bounds = button.bounding_box()
        assert bounds['width'] >= 44 and bounds['height'] >= 44, (viewport, molecule, bounds)
        expect(button.locator('.wa-choice-molecule')).to_be_in_viewport(ratio=.95)
        horizontal_overlap = min(paper_bounds['x'] + paper_bounds['width'], bounds['x'] + bounds['width']) - max(paper_bounds['x'], bounds['x'])
        vertical_overlap = min(paper_bounds['y'] + paper_bounds['height'], bounds['y'] + bounds['height']) - max(paper_bounds['y'], bounds['y'])
        assert min(horizontal_overlap, vertical_overlap) <= 1, (paper_bounds, bounds)

    wax = seal.locator('.wa-stamp-action').get_by_role('button', name='Press the wax seal', exact=True)
    expect(wax).to_be_in_viewport(ratio=.95)
    assert wax.bounding_box()['height'] >= 44, (viewport, wax.bounding_box())


def check_quest(browser, url, quest, interaction_viewport):
    width, height, _ = interaction_viewport
    touch = width < 600
    with browser.new_context(viewport={'width': width, 'height': height}, is_mobile=touch,
                             has_touch=touch, reduced_motion='reduce') as context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script(f"localStorage.setItem('first-ferry:solo:v1', {json.dumps(json.dumps(fixture(quest)))})")
        page.goto(url)
        enter_village(page, via_touch=touch)

        interact = page.locator('#interact')
        expect(interact).to_have_attribute('data-site', quest['site'])
        if touch:
            interact.tap()
        else:
            page.keyboard.press('KeyE')
        expect(page.get_by_role('heading', name=quest['heading'], exact=True)).to_be_visible()
        if quest['expose']:
            expect(page.locator('.wa-seal')).to_have_count(0)
            activate(page.get_by_role('button', name=quest['expose'], exact=True), touch)

        wax = page.get_by_role('button', name='Press the wax seal', exact=True)
        expect(wax).to_be_in_viewport(ratio=.95)
        expect(wax).to_be_disabled()
        expect(page.locator('.wa-seal-tray [aria-pressed=true]')).to_have_count(0)
        expect(page.locator('.wa-seal .wa-molecule')).to_have_count(1)
        activate(seal_choice(page, quest['initial']), touch)
        expect(wax).to_be_enabled()
        expect(page.get_by_role('heading', name='Match the structures', exact=True)).to_be_visible()
        check_layout(page, interaction_viewport)
        for viewport in VIEWPORTS:
            if viewport != interaction_viewport:
                check_layout(page, viewport)
        set_viewport(page, width, height)

        activate(wax, touch)
        message = page.locator('.wa-stamp-appraisal .wa-message')
        expect(message).to_be_in_viewport(ratio=.95)
        expect(message).to_contain_text('The impression misses the cut lines')
        expect(message).to_have_attribute('data-kind', 'error')
        expect(wax).to_be_disabled()
        expect(seal_choice(page, quest['initial'])).to_have_attribute('data-rejected', '')
        assert quest['ingredient'] not in note_state(page)['seals']
        if height == 320:
            for molecule in MOLECULES:
                expect(seal_choice(page, molecule)).to_be_in_viewport(ratio=.95)
            expect(page.get_by_role('button', name='Press the wax seal', exact=True)).to_be_in_viewport(ratio=.95)

        choice = seal_choice(page, quest['target'])
        if touch:
            choice.tap()
        else:
            choice.press('Enter')
            expect(choice).to_be_focused()
        expect(choice).to_have_attribute('aria-pressed', 'true')
        expect(page.locator('.wa-message[data-kind=error]')).to_be_hidden()
        expect(choice.locator('.wa-choice-molecule')).to_be_visible()
        assert quest['ingredient'] not in note_state(page)['seals']
        activate(wax, touch)
        expect(page.get_by_text('Wax impression matched. Pack the sample.', exact=True)).to_be_visible()
        expect(page.locator('.wa-seal')).to_have_attribute('data-seal-state', 'matched')
        expect(page.get_by_role('heading', name='Seal matched', exact=True)).to_be_visible()
        assert quest['ingredient'] in note_state(page)['seals']

        activate(page.get_by_role('button', name=quest['collect'], exact=True), touch)
        expect(page.get_by_text(quest['filed'], exact=True)).to_be_visible()
        expect(page.get_by_role('heading', name=quest['heading'], exact=True)).to_be_visible()
        expect(page.locator('.wa-seal')).to_have_attribute('data-seal-state', 'collected')
        expect(page.get_by_role('heading', name='Sample collected', exact=True)).to_be_visible()
        expect(page.locator('.wa-stamp-receipt .wa-molecule')).to_be_in_viewport(ratio=.95)
        assert quest['ingredient'] in note_state(page)['items']
        assert not errors, errors
        print(f"{quest['ingredient']} seal fits all three viewports. Error, selection and collection worked at {width}×{height}.", flush=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    args = parser.parse_args()
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--no-sandbox', '--disable-webgl'])
        for quest, interaction_viewport in zip(QUESTS, VIEWPORTS):
            check_quest(browser, url, quest, interaction_viewport)
        browser.close()
