"""Play the first alchemical commission through ordinary village controls in Chromium."""

import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import enter_village, game_url

ROOT = Path(__file__).resolve().parents[1]
DESK = 'dialog.alchemy-desk'
FIRST_STUDIES = ('carbon-bonding', 'structural-formulas', 'functional-groups', 'alcohols',
                 'carboxylic-acids', 'esters', 'esterification')


class Journey:
    def __init__(self, page, touch, output):
        self.page = page
        self.touch = touch
        self.output = output
        self.desk = page.locator(DESK)

    def press(self, locator):
        expect(locator).to_be_enabled(timeout=15_000)
        if self.touch:
            locator.tap()
        else:
            locator.click()

    def capture(self, name):
        if self.output:
            self.page.screenshot(path=self.output / f'{name}.png', animations='allow')

    def open(self):
        self.press(self.page.locator('#journal-btn'))
        self.press(self.page.locator('#alchemy-btn'))
        expect(self.desk).to_be_visible(timeout=25_000)
        expect(self.desk.locator('.al-navigation')).to_be_hidden()

    def contents(self):
        if not self.desk.locator('.al-navigation').is_visible():
            self.press(self.desk.locator('[data-act="contents"]'))

    def tab(self, name):
        self.contents()
        section = self.desk.locator(f'.al-navigation [data-page="{name}"]')
        self.press(section)
        expect(self.desk.locator('.al-navigation')).to_be_hidden()

    def travel(self, site):
        button=self.desk.locator(f'[data-act="travel"][data-site="{site}"]').first
        self.press(button)
        expect(self.desk).to_be_visible(timeout=60_000)

    def action(self, kind, **attrs):
        selector = f'[data-act="{kind}"]' + ''.join(f'[data-{k}="{v}"]' for k,v in attrs.items())
        self.press(self.desk.locator(selector).first)

    def check_frame(self):
        box = self.desk.bounding_box()
        width, height = self.page.viewport_size.values()
        assert box and box['x'] >= -1 and box['y'] >= -1, box
        assert box['x'] + box['width'] <= width + 1 and box['y'] + box['height'] <= height + 1, box
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')

    def place(self, mode, tool, cell):
        self.press(self.desk.locator(f'[data-lab-mode="{mode}"]'))
        self.desk.locator('.lab-catalog-picker').select_option(tool)
        self.press(self.desk.locator(f'[data-lab-cell="{cell}"]'))
        self.press(self.desk.locator('[data-lab-commit]'))


def run(page, url, touch, output):
    journey = Journey(page, touch, output)
    page.goto(url, wait_until='domcontentloaded')
    enter_village(page, via_touch=touch)
    journey.capture('01-village')
    journey.open()
    journey.check_frame()
    # Desktop folios keep the village visible around the page, like First Ferry.
    if not touch:
        frame = journey.desk.bounding_box()
        width, height = page.viewport_size.values()
        assert frame['width'] < width * .96 and frame['height'] < height * .98, frame
    contents = journey.desk.locator('[data-act="contents"]')
    journey.press(contents)
    expect(contents).to_have_attribute('aria-expanded', 'true')
    page.keyboard.press('Escape')
    expect(journey.desk).to_be_visible()
    expect(journey.desk.locator('.al-navigation')).to_be_hidden()
    if not touch:
        expect(contents).to_be_focused()
    journey.capture('02-journal')
    journey.tab('expedition')
    journey.travel('garden')
    journey.capture('03-manuscript')
    journey.action('discover', source='garden')
    journey.tab('codex')
    journey.capture('04-codex')
    for index, node in enumerate(FIRST_STUDIES):
        branch = 'Foundations' if index < 3 else ('Compound classes' if index < 6 else 'Transformations')
        journey.desk.locator('[data-change="branch"]').select_option(branch)
        journey.action('node', node=node)
        journey.action('study', node=node)
        if node=='carbon-bonding':
            journey.press(journey.desk.locator('.al-practice-open'))
            exercise=journey.desk.locator('.al-practice dialog[open]')
            journey.press(exercise.locator('[data-part="branch-0"]'))
            journey.press(exercise.locator('.al-practice-submit'))
            expect(exercise.locator('.al-practice-message')).to_contain_text('Look again')
            journey.press(exercise.locator('[data-part="branch-0"]'))
            journey.press(exercise.locator('[data-part="branch-1"]'))
            journey.capture('04b-carbon-observation')
            journey.press(exercise.locator('.al-practice-submit'))
            expect(journey.desk.locator('[data-act="node"][data-node="carbon-bonding"]').first).to_have_attribute('data-level','mastered')
    journey.tab('journal')
    journey.travel('market')
    for item in ('ethanol','acetic-acid'):
        expect(journey.desk.locator(f'[data-change="quantity"][data-item="{item}"]')).to_have_value('6', timeout=30_000)
        journey.action('buy',item=item)
    journey.capture('05-reagent-merchant')
    journey.tab('journal')
    journey.travel('glass')
    for part in ('stand','flask','condenser'):
        journey.action('buy',item=part)
    journey.tab('journal')
    journey.travel('lab')
    journey.capture('06-workshop-plot')
    journey.tab('experiment')
    for index, item in enumerate(('ethanol','acetic-acid')):
        journey.desk.locator(f'[data-change="input"][data-slot="{index}"]').select_option(item)
    journey.desk.locator('[data-change="mode"]').select_option('equilibrate')
    journey.action('bench-step',step=1)
    for part in ('stand','flask','condenser'):
        piece=journey.desk.locator(f'.assembly-tray [data-fit="{part}"]')
        if not touch and piece.is_visible():
            # Use the component tray and the actual three-dimensional stage when available.
            piece.drag_to(journey.desk.locator('.assembly-viewport'))
            expect(journey.desk.locator(f'[data-act="assemble"][data-part="{part}"]')).to_be_disabled()
        else:
            journey.action('assemble',part=part)
    run_button=journey.desk.locator('[data-act="run"]')
    expect(run_button).to_be_disabled()
    expect(journey.desk.locator('.al-bench-check')).to_contain_text('vent', ignore_case=True)
    journey.capture('07-safety-and-apparatus')
    journey.tab('lab')
    journey.place('plan','foundation','5,1')
    journey.place('interior','vent','5,1')
    journey.capture('08-interior')
    journey.press(journey.desk.locator('[data-lab-mode="walk"]'))
    journey.press(journey.desk.locator('[data-lab-cell="3,1"]'))
    expect(journey.desk.locator('[data-lab-go]')).to_be_visible(timeout=15_000)
    journey.capture('09-visit')
    journey.press(journey.desk.locator('[data-lab-go]'))
    journey.action('bench-step',step=1)
    expect(run_button).to_be_enabled()
    journey.action('run')
    journey.action('bench-step',step=2)
    journey.capture('10-characterize')
    journey.action('characterize',evidence='ethyl-acetate')
    assay=journey.desk.locator('.al-batch-result')
    expect(assay).to_contain_text('4 of 6 mmol possible · 67% yield')
    expect(assay).to_contain_text('33 mol%')
    journey.capture('10b-batch-analysis')
    journey.tab('journal')
    journey.action('inspect')
    journey.tab('commission')
    journey.travel('perfumer')
    journey.action('deliver',order='ferry-essence')
    journey.capture('11-paid-order')
    page.evaluate("dispatchEvent(new PageTransitionEvent('pagehide'))")
    result=page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1'))")
    assert result['version']==2 and 'ferry-essence' in result['alchemy']['commissions'], result['alchemy']['commissions']
    assert any(i['kind']=='vent' for i in result['alchemy']['lab']['objects'])
    assert result['alchemy']['players']['solo']['knowledge']['esterification']=='mastered'
    page.reload()
    enter_village(page,via_touch=touch)
    journey.open()
    expect(journey.desk.get_by_text('The order is delivered')).to_be_visible()
    journey.contents()
    journey.press(journey.desk.get_by_text('Journal backups',exact=True))
    with page.expect_download() as download:
        journey.action('export')
    received=download.value
    assert received.suggested_filename=='alchemical-journal.json'
    checkpoint=json.loads(received.path().read_text())
    assert checkpoint['lab']['commissions']==['ferry-essence']
    file_input=journey.desk.locator('.al-import-file')
    file_input.set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"version":0}'})
    expect(journey.desk.locator('.al-feedback')).to_contain_text('solo workshop journal')
    file_input.set_input_files({'name':'original.json','mimeType':'application/json','buffer':json.dumps(checkpoint).encode()})
    expect(journey.desk.locator('.al-feedback')).to_have_text('Journal restored.')
    expect(journey.desk.get_by_text('The order is delivered')).to_be_visible()
    print(json.dumps({'coins':result['alchemy']['coins'],'xp':result['alchemy']['players']['solo']['xp'],'commissions':result['alchemy']['commissions']}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--url')
    parser.add_argument('--file', type=Path, help='Exercise a standalone build with network access disabled.')
    parser.add_argument('--output', type=Path, help='Directory for gameplay screenshots.')
    parser.add_argument('--record', action='store_true', help='Record the browser viewport. Requires --output.')
    parser.add_argument('--touch', action='store_true')
    parser.add_argument('--canvas', action='store_true')
    args = parser.parse_args()
    if args.record and not args.output:
        parser.error('--record requires --output')
    if args.output:
        args.output.mkdir(parents=True, exist_ok=True)
    url = args.file.resolve().as_uri() if args.file else args.url
    flags = ['--disable-webgl', '--disable-gpu'] if args.canvas else [
        '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    viewport = {'width': 390, 'height': 740} if args.touch else {'width': 1152, 'height': 720}
    with game_url(url, args.dist) as served, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
            args=['--no-sandbox', '--disable-dev-shm-usage', *flags])
        options = {'viewport': viewport, 'device_scale_factor': 1, 'has_touch': args.touch,
                   'is_mobile': args.touch, 'offline': bool(args.file)}
        if args.record:
            options.update(record_video_dir=args.output, record_video_size=viewport)
        context = browser.new_context(**options)
        page = context.new_page()
        errors, external = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        if args.file:
            page.on('request', lambda req: external.append(req.url) if req.url.startswith(('http:', 'https:')) else None)
        try:
            run(page, served, args.touch, args.output)
            assert not errors and not external, (errors, external)
        finally:
            if args.output and not page.is_closed():
                page.screenshot(path=args.output / 'last-screen.png')
            context.close()
            browser.close()
    print(json.dumps({'viewport':viewport, 'offline':bool(args.file), 'javascriptErrors':errors, 'externalRequests':external}))


if __name__ == '__main__':
    main()
