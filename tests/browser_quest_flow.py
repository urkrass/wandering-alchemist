"""Exercise consecutive quest stages and detect visible changes to their shared shell."""

import json
import os
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import enter_village, game_url
from browser_seal import QUESTS


MONITOR_SHELL = """() => {
    const selector = '#chapter-root > .wa-chapter';
    const shell = document.querySelector(selector);
    const anchors = ['.wa-leaf-head', '.wa-copy', '.wa-page-actions'].map(name => [name, shell.querySelector(name)]);
    const bounds = element => {
        const {x, y, width, height} = element.getBoundingClientRect();
        return [x, y, width, height];
    };
    const baseline = bounds(shell);
    const issues = new Set(anchors.filter(([, element]) => !element).map(([name]) => `Missing ${name}`));
    let id, frames = 0;
    function inspect() {
        frames++;
        if (document.querySelector(selector) !== shell) issues.add('Quest shell was replaced');
        for (const [name, element] of anchors) {
            if (shell.querySelector(name) !== element) issues.add(`${name} was replaced`);
        }
        const style = getComputedStyle(shell);
        if (shell.hidden || style.visibility !== 'visible' || Number(style.opacity) < .99)
            issues.add('Quest shell flashed or disappeared');
        if (!shell.querySelector('.wa-leaf h2')?.textContent.trim())
            issues.add('Quest content was empty');
        const current = bounds(shell);
        if (current.some((value, index) => Math.abs(value - baseline[index]) > 1))
            issues.add(`Quest shell bounds changed from ${baseline} to ${current}`);
        id = requestAnimationFrame(inspect);
    }
    id = requestAnimationFrame(inspect);
    window.questShellResult = () => {
        cancelAnimationFrame(id);
        return {frames, issues: [...issues]};
    };
}"""


def seed_quest(page, site_position, **progress):
    x, z = site_position
    chapter = dict(version=1, started=True, tide='closed', items=[], seals=[], inscriptions=[],
                   cedar=False, observed=[], blend=[], bottled=False, complete=False, wheel=None, air=None)
    chapter.update(progress)
    save = {'chapter': chapter, 'player': {'x': x, 'z': z, 'facing': 0}}
    page.add_init_script(f"localStorage.setItem('first-ferry:solo:v1', {json.dumps(json.dumps(save))})")


def quest_button(page, name, touch=False):
    button = page.get_by_role('button', name=name, exact=True)
    if touch:
        button.tap()
    else:
        button.press('Enter')


def start_monitor(page):
    page.evaluate(MONITOR_SHELL)


def finish_monitor(page):
    page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
    result = page.evaluate('window.questShellResult()')
    assert result['frames'] >= 2, result
    assert not result['issues'], result['issues']


def interact(page, site, touch):
    prompt = page.locator('#interact')
    expect(prompt).to_have_attribute('data-site', site)
    if touch:
        prompt.tap()
    else:
        page.keyboard.press('KeyE')


def expect_site_heading(page, name, focus=False):
    heading = page.get_by_role('heading', name=name, exact=True, level=2)
    expect(heading).to_be_visible()
    if focus:
        expect(heading).to_be_focused()


def expect_focus_inside(page):
    assert page.locator('.wa-chapter').evaluate('shell => shell.contains(document.activeElement)')


def expect_primary_action(page, name, enabled=True):
    shell = page.locator('.wa-chapter')
    primary = shell.locator('button.game-button--primary, button.game-button--craft')
    expect(primary).to_have_count(1)
    expect(primary).to_have_accessible_name(name)
    expect(primary).to_be_in_viewport(ratio=.98)
    if enabled:
        expect(primary).to_be_enabled()
    else:
        expect(primary).to_be_disabled()
    return primary


def expect_same_bounds(locator, original):
    actual = locator.bounding_box()
    assert all(abs(actual[key] - original[key]) <= 1 for key in actual), (original, actual)


def check_ingredient(page, url, quest, touch):
    seed_quest(page, (quest['x'], quest['z']), tide='open' if quest['site'] == 'sluice' else 'closed')
    page.goto(url)
    enter_village(page, via_touch=touch)
    interact(page, quest['site'], touch)
    expect_site_heading(page, quest['heading'], focus=not touch)
    start_monitor(page)

    if quest['expose']:
        quest_button(page, quest['expose'], touch)
    seal = page.locator('.wa-seal')
    expect(seal).to_have_attribute('data-seal-state', 'matching')
    paper = seal.locator('.wa-rubbing-print svg')
    paper.evaluate('node => { window.originalPaper = node; }')
    wax = expect_primary_action(page, 'Press the wax seal', enabled=False)
    action_area = seal.locator('.wa-stamp-action')
    initial_area = action_area.bounding_box()
    initial_action = wax.bounding_box()
    quest_button(page, f"Select {quest['initial']} stamp", touch)
    expect_primary_action(page, 'Press the wax seal')
    expect_same_bounds(action_area, initial_area)
    expect_same_bounds(wax, initial_action)
    quest_button(page, 'Press the wax seal', touch)
    expect(seal.locator('.wa-stamp-appraisal .wa-message')).to_contain_text('The impression misses the cut lines')
    expect(wax).to_be_in_viewport(ratio=.98)
    expect(wax).to_be_disabled()
    expect(seal).to_have_attribute('data-seal-state', 'matching')
    quest_button(page, f"Select {quest['target']} stamp", touch)
    expect_same_bounds(action_area, initial_area)
    expect_same_bounds(wax, initial_action)
    quest_button(page, 'Press the wax seal', touch)
    expect(seal).to_have_attribute('data-seal-state', 'matched')
    expect(page.get_by_text('Wax impression matched. Pack the sample.', exact=True)).to_be_visible()
    expect_primary_action(page, quest['collect'])
    expect(seal.locator('.wa-stamp-receipt .wa-molecule')).to_be_in_viewport(ratio=.95)
    expect_site_heading(page, quest['heading'])
    if not touch:
        expect_focus_inside(page)

    quest_button(page, quest['collect'], touch)
    expect(seal).to_have_attribute('data-seal-state', 'collected')
    expect(page.get_by_text(quest['filed'], exact=True)).to_be_visible()
    expect(seal.locator('.wa-stamp-receipt .wa-molecule')).to_be_in_viewport(ratio=.95)
    assert paper.evaluate('node => node === window.originalPaper')
    destination = 'lavender terrace' if quest['site'] == 'market' else 'orange barrow'
    expect(page.get_by_role('button', name=f'Walk to the {destination}', exact=True)).to_be_enabled()
    expect_site_heading(page, quest['heading'])
    if not touch:
        expect_focus_inside(page)
    finish_monitor(page)


SAMPLES = ['vanilla', 'lavender', 'orange']
RECIPE = ['vanilla', 'lavender', 'lavender', 'orange', 'orange', 'orange']
RUBBINGS = ['rain', 'paper', 'spark']


def check_board(page, url, touch):
    seed_quest(page, (-4, -12), tide='open', items=SAMPLES, seals=SAMPLES)
    page.goto(url)
    enter_village(page, via_touch=touch)
    interact(page, 'cedar', touch)
    expect_site_heading(page, 'The old ferry board', focus=not touch)
    stage = page.locator('.wa-rubbing-stage')
    start_monitor(page)

    for count in range(3):
        expect(stage.get_by_role('img', name=f'{count} of 3 carvings revealed', exact=True)).to_be_in_viewport()
        expect_primary_action(page, 'Take a rubbing')
        quest_button(page, 'Take a rubbing', touch)

    expect(stage.get_by_role('img', name='3 of 3 carvings revealed', exact=True)).to_be_in_viewport()
    expect(page.locator('.wa-action-hint')).to_have_text('Elise’s clues are revealed.')
    expect_primary_action(page, 'Walk to the blending bench')
    finish_monitor(page)
    quest_button(page, 'Walk to the blending bench', touch)
    expect(page.get_by_role('heading', name='The blending bench', exact=True, level=2)).to_be_visible(timeout=30000)


def check_workbench(page, url, touch):
    seed_quest(page, (-8, 2), tide='open', items=SAMPLES, seals=SAMPLES, cedar=True, inscriptions=RUBBINGS)
    page.goto(url)
    enter_village(page, via_touch=touch)
    interact(page, 'still', touch)
    expect_site_heading(page, 'The blending bench', focus=not touch)
    expect(page.get_by_role('heading', name='Paper witnesses', exact=True, level=3)).to_be_visible()
    flacon = page.locator('.wa-receiver')
    flacon.evaluate('node => { window.originalReceiver = node; }')
    expect(flacon).to_be_hidden()
    start_monitor(page)

    for period in ('morning', 'noon', 'dusk'):
        expect_primary_action(page, f'Record the {period} reading')
        expect(page.locator('.wa-bench-tool').get_by_role('button', name=f'Record the {period} reading', exact=True)).to_be_in_viewport(ratio=.95)
        quest_button(page, f'Record the {period} reading', touch)
    expect(page.get_by_role('heading', name='Blend First Ferry', exact=True, level=3)).to_be_visible()
    expect_site_heading(page, 'The blending bench')
    if not touch:
        expect_focus_inside(page)

    reference = page.locator('.wa-workbench-reference')
    expect(flacon).to_be_visible()
    expect(reference).to_have_attribute('id', 'wa-witness-reference')
    expect(reference).to_be_hidden()
    review = page.get_by_role('button', name='Review paper witnesses', exact=True)
    expect(review).to_have_attribute('aria-expanded', 'false')
    expect(review).to_have_attribute('aria-controls', 'wa-witness-reference')
    quest_button(page, 'Review paper witnesses', touch)
    expect(reference).to_be_in_viewport(ratio=.95)
    expect(flacon).to_be_visible()
    for sample in ('Vanilla pod', 'Lavender', 'Orange peel'):
        expect(page.get_by_role('button', name=f'Add one measure of {sample}', exact=True)).to_be_in_viewport(ratio=.95)
    expect(page.get_by_role('button', name='Hide paper witnesses', exact=True)).to_have_attribute('aria-expanded', 'true')
    quest_button(page, 'Hide paper witnesses', touch)
    expect(reference).to_be_hidden()
    expect(flacon).to_be_visible()

    quest_button(page, 'Add one measure of Orange peel', touch)
    feedback = page.locator('.wa-workbench [data-wa-feedback] .wa-message[data-kind=error]')
    expect(feedback).to_contain_text('Compare the dusk readings for order')
    expect(feedback).to_be_in_viewport(ratio=.95)
    expect(flacon).to_contain_text('0 of 6 measures')

    doses = ('Vanilla pod', 'Lavender', 'Lavender', 'Orange peel', 'Orange peel', 'Orange peel')
    for count, sample in enumerate(doses, start=1):
        pour = page.get_by_role('button', name=f'Add one measure of {sample}', exact=True)
        expect(pour).to_be_enabled()
        expect(pour).to_be_in_viewport(ratio=.95)
        quest_button(page, f'Add one measure of {sample}', touch)
        if count < len(doses):
            expect(pour).to_have_attribute('data-last', 'true')
        expect(flacon.locator('.wa-measures [data-last=true]')).to_have_count(1)
    expect(page.get_by_role('heading', name='Fit the glass stopper', exact=True, level=3)).to_be_visible()
    expect_site_heading(page, 'The blending bench')
    expect_primary_action(page, 'Walk to the air treadle')
    assert flacon.evaluate('node => node === window.originalReceiver')
    finish_monitor(page)
    quest_button(page, 'Walk to the air treadle', touch)
    expect(page.get_by_role('heading', name='The air treadle', exact=True, level=2)).to_be_visible(timeout=30000)
    expect(page.locator('.wa-air-tool').get_by_role('button', name='Press the treadle', exact=True)).to_be_in_viewport(ratio=.95)


def check_fountain(page, url, touch):
    seed_quest(page, (1, 0), tide='open', items=SAMPLES, seals=SAMPLES, cedar=True,
               inscriptions=RUBBINGS, observed=['fresh', 'noon', 'dusk'], blend=RECIPE, bottled=True)
    page.goto(url)
    enter_village(page, via_touch=touch)
    interact(page, 'fountain', touch)
    expect_site_heading(page, 'At the fountain', focus=not touch)
    expect(page.locator('.wa-homecoming')).to_be_visible()
    expect(page.locator('.wa-homecoming')).to_have_attribute('data-fountain-state', 'ready')
    expect_primary_action(page, 'Unstopper First Ferry')
    opener = page.get_by_role('button', name='Open the illustrated flacon', exact=True)
    expect(opener).to_be_in_viewport(ratio=.95)
    page.evaluate("window.originalHomecoming = document.querySelector('.wa-homecoming')")
    start_monitor(page)
    quest_button(page, 'Open the illustrated flacon' if touch else 'Unstopper First Ferry', touch)
    expect(page.locator('.wa-homecoming').get_by_role('heading', name='The first ferry', exact=True, level=3)).to_be_visible()
    expect(page.locator('.wa-homecoming')).to_have_attribute('data-fountain-state', 'complete')
    expect(opener).to_be_hidden()
    expect_primary_action(page, 'Return to the village')
    expect_site_heading(page, 'At the fountain')
    assert page.evaluate("window.originalHomecoming === document.querySelector('.wa-homecoming')")
    expect(page.locator('#objective')).to_have_text('First Ferry has crossed the water.')
    finish_monitor(page)
    quest_button(page, 'Return to the village', touch)
    expect(page.locator('#heading')).to_be_visible()
    expect(page.locator('#objective-action')).to_be_hidden()


def check_early_gate(page, url, site, coordinates, message, progress, touch):
    seed_quest(page, coordinates, **progress)
    page.goto(url)
    enter_village(page, via_touch=touch)
    interact(page, site, touch)
    expect(page.locator('#toasts')).to_have_text(message)
    expect(page.locator('.wa-chapter')).to_be_hidden()


def run_case(browser, url, viewport, exercise, *args):
    width, height = viewport
    touch = width < 600
    with browser.new_context(viewport={'width': width, 'height': height}, is_mobile=touch, has_touch=touch) as context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        exercise(page, url, *args, touch=touch)
        assert not errors, errors
    print(f'{exercise.__name__} passed at {width}×{height}.', flush=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    args = parser.parse_args()
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--no-sandbox', '--disable-webgl'])
        viewports = ((1366, 768), (320, 568), (568, 320))
        for quest, viewport in zip(QUESTS, viewports):
            run_case(browser, url, viewport, check_ingredient, quest)
        for viewport in viewports:
            run_case(browser, url, viewport, check_workbench)
        run_case(browser, url, viewports[2], check_board)
        run_case(browser, url, viewports[1], check_fountain)
        run_case(browser, url, viewports[0], check_early_gate, 'market', (7, 6),
                 'Find Mara at the perfumery to start the chapter.', {'started': False})
        run_case(browser, url, viewports[2], check_early_gate, 'fountain', (1, 0),
                 'Bring First Ferry here once you’ve blended and stoppered it.', {})
        browser.close()
