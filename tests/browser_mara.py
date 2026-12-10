"""Check Mara's specimen choices and field-folio handoff at desktop and phone sizes."""

import os
import re
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import enter_village, game_url
from browser_quest_flow import finish_monitor, interact, quest_button, seed_quest, start_monitor


SPECIMENS = (
    ('Orange peel', 'Market barrow', 'Find where the fruit leaves an oil spot.', 'Walk to the orange barrow'),
    ('Lavender', 'Garden terrace', 'Rub the violet-threaded flower.', 'Walk to the lavender terrace'),
    ('Vanilla pod', 'Ferry chest', 'Wind the sluice wheel.', 'Walk to the sluice wheel'),
)


def expect_panel_fits(page, *content):
    shell = page.locator('.wa-chapter')
    expect(shell).to_be_in_viewport(ratio=.99)
    metrics = shell.locator('.wa-copy').evaluate("""body => ({
        width: body.clientWidth, contentWidth: body.scrollWidth,
        height: body.clientHeight, contentHeight: body.scrollHeight, scroll: body.scrollTop,
    })""")
    assert metrics['height'] > 0 and metrics['width'] > 0, metrics
    assert metrics['contentHeight'] <= metrics['height'] + 1, metrics
    assert metrics['contentWidth'] <= metrics['width'] + 1, metrics
    assert metrics['scroll'] == 0, metrics
    for item in content:
        expect(item).to_be_in_viewport(ratio=.97)


def expect_hit(control):
    assert control.evaluate("""button => {
        const {x, y, width, height} = button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }""")


def start_with_mara(page, url, touch):
    seed_quest(page, (-6, 5), started=False)
    page.goto(url)
    enter_village(page, via_touch=touch)
    interact(page, 'perfumer', touch)
    expect(page.get_by_role('heading', name='The last perfumer', level=2, exact=True)).to_be_visible()
    page.evaluate('document.fonts.ready')


def specimen_name(specimen):
    label, location, *_ = specimen
    return f'Inspect {label} at the {location}'


def expect_mara_layout(page, prompt, button_name, accepted, selected):
    title = page.get_by_role('heading', name='The last perfumer', level=2, exact=True)
    stage = page.get_by_role('region', name='Elise’s specimens', exact=True)
    status = page.locator('.wa-specimen-status')
    hint = status.locator('p.wa-specimen-prompt')
    advance = page.get_by_role('button', name=button_name, exact=True)
    actions = page.locator('.wa-specimen-quest .wa-page-actions').get_by_role('button')
    expect(stage.locator('.wa-subhead')).to_have_count(0)
    expect(actions).to_have_count(1)
    expect(hint).to_have_text(prompt)
    expected_count = page.locator('.wa-specimen-count')
    if accepted:
        expect(expected_count).to_be_in_viewport(ratio=.97)
    else:
        expect(expected_count).to_be_hidden()
    expect_panel_fits(page, title, hint, advance)
    expect_hit(advance)

    for specimen in SPECIMENS:
        label, location, *_ = specimen
        card = stage.get_by_role('button', name=specimen_name(specimen), exact=True)
        expect(card).to_have_attribute('aria-pressed', str(specimen == selected).lower())
        expect(card).to_be_in_viewport(ratio=.97)
        expect_hit(card)
        for text in (label, location):
            expect(card.get_by_text(text, exact=True)).to_be_in_viewport(ratio=.97)
        image = card.locator('img')
        expect(image).to_be_in_viewport(ratio=.97)
        image.evaluate('image => image.decode()')
        assert image.evaluate('image => image.naturalWidth > 0')


def check_handoff(page, url, touch):
    start_with_mara(page, url, touch)
    expect(page.locator('.wa-chapter')).to_have_class(re.compile('wa-specimen-quest'))
    start_monitor(page)
    take = 'Take Elise’s field folio'
    expect_mara_layout(page, 'Help me remake First Ferry.', take, accepted=False, selected=None)
    for specimen in SPECIMENS:
        quest_button(page, specimen_name(specimen), touch)
        expect_mara_layout(page, specimen[2], take, accepted=False, selected=specimen)
    vanilla = SPECIMENS[2]
    quest_button(page, specimen_name(vanilla), touch)
    expect_mara_layout(page, 'Help me remake First Ferry.', take, accepted=False, selected=None)

    quest_button(page, specimen_name(vanilla), touch)
    assert not page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter.started")
    quest_button(page, take, touch)
    expect(page.locator('#objective')).to_have_text('Find orange peel')
    assert page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter.started")
    expect_mara_layout(page, vanilla[2], vanilla[3], accepted=True, selected=vanilla)

    quest_button(page, specimen_name(vanilla), touch)
    expect_mara_layout(page, 'Gather three scents for First Ferry.', SPECIMENS[0][3], accepted=True, selected=None)
    for specimen in SPECIMENS:
        quest_button(page, specimen_name(specimen), touch)
        expect_mara_layout(page, specimen[2], specimen[3], accepted=True, selected=specimen)

    quest_button(page, specimen_name(SPECIMENS[1]), touch)
    finish_monitor(page)
    quest_button(page, SPECIMENS[1][3], touch)
    expect(page.locator('.wa-chapter')).to_be_hidden()
    expect(page.locator('.pocket-track-label')).to_have_text('Lavender terrace')
    expect(page.get_by_role('heading', name='The lavender terrace', exact=True, level=2)).to_be_visible(timeout=30000)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    args = parser.parse_args()
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--no-sandbox', '--disable-webgl'])
        for width, height in ((1280, 768), (320, 568), (568, 320)):
            touch = width < 600
            with browser.new_context(viewport={'width': width, 'height': height}, is_mobile=touch, has_touch=touch) as context:
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                check_handoff(page, url, touch)
                assert not errors, errors
            print(f'Mara selection, handoff and route fit without scrolling at {width}×{height}.', flush=True)
        browser.close()
