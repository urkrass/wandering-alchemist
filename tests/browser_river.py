"""Wind the river wheel and lift the chest latch with real pointer drags."""

import io
import math
import os
import re
from argparse import ArgumentParser
from contextlib import contextmanager
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import expect, sync_playwright

from browser_joystick import enter_village, game_url
from browser_quest_flow import finish_monitor, interact, quest_button, seed_quest, start_monitor


def artwork_points(art, points):
    return art.evaluate("""(svg, points) => points.map(pair => {
        const point = new DOMPoint(...pair).matrixTransform(svg.getScreenCTM());
        return [point.x, point.y];
    })""", points)


def expect_hit(control, point):
    assert control.evaluate('(element, [x,y]) => element.contains(document.elementFromPoint(x, y))', point), point


@contextmanager
def hold_pointer(page, point, touch):
    if touch:
        client = page.context.new_cdp_session(page)
        client.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': point[0], 'y': point[1]}]})

        def move(x, y):
            client.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})

        try:
            yield move
        finally:
            client.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            client.detach()
    else:
        page.mouse.move(*point)
        page.mouse.down()
        try:
            yield lambda x, y: page.mouse.move(x, y, steps=4)
        finally:
            page.mouse.up()


def marker_point(button):
    return button.evaluate("""button => {
        const rect=button.getBoundingClientRect(), mark=getComputedStyle(button,'::after');
        return [rect.left+parseFloat(mark.left),rect.top+parseFloat(mark.top)];
    }""")


def wheel_points(button):
    direct=marker_point(button)
    box=button.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    dx,dy=direct[0]-x,direct[1]-y
    return [direct,*[(x+dx*math.cos(a)-dy*math.sin(a),y+dx*math.sin(a)+dy*math.cos(a))
                      for a in (.22,.46,.76)]]


def check_art_extent(page, touch, webgl):
    illustration = page.locator('.wa-river-illustration')
    expect(illustration).to_be_in_viewport(ratio=.95)
    sizes = illustration.evaluate("""image => {
        const copy = image.closest('.wa-copy');
        const style = getComputedStyle(copy);
        const canvas = image.querySelector('.wa-river-canvas');
        if (canvas) {
            const size = canvas.getBoundingClientRect(), stage=image.getBoundingClientRect();
            return {art:size.width,content:copy.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),coverage:size.width*size.height/(stage.width*stage.height)};
        }
        const svg = image.querySelector('.wa-river-art');
        const view = svg.viewBox.baseVal;
        const matrix = svg.getScreenCTM();
        const topLeft = new DOMPoint(view.x, view.y).matrixTransform(matrix);
        const bottomRight = new DOMPoint(view.x + view.width, view.y + view.height).matrixTransform(matrix);
        const stage = image.getBoundingClientRect();
        const width = Math.max(0, Math.min(stage.right, bottomRight.x) - Math.max(stage.left, topLeft.x));
        const height = Math.max(0, Math.min(stage.bottom, bottomRight.y) - Math.max(stage.top, topLeft.y));
        return {art: image.clientWidth, content: copy.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
            coverage: width * height / (stage.width * stage.height)};
    }""")
    assert sizes['art'] >= sizes['content'] * .94, sizes
    assert sizes['coverage'] >= (.99 if webgl else .58 if touch else .65), sizes
    stage = illustration.bounding_box()
    assert stage['height'] >= (220 if touch else 260), stage
    selectors = ['.wa-river-stops']
    if page.locator('.wa-river-timer').count():
        selectors.append('.wa-river-timer')
    for selector in selectors:
        overlay = page.locator(selector)
        expect(overlay).to_be_in_viewport(ratio=.95)
        box = overlay.bounding_box()
        assert stage['x'] <= box['x'] + box['width'] / 2 <= stage['x'] + stage['width'], (selector, stage, box)
        assert stage['y'] <= box['y'] + box['height'] / 2 <= stage['y'] + stage['height'], (selector, stage, box)


def watch_lid(page):
    page.evaluate("""() => {
        const frames = [], events = [];
        let id, opened = false;
        const note = event => events.push(event.target.querySelector('.wa-river-lid')?.dataset.lidPose
            || event.target.closest('.wa-river-lid')?.dataset.lidPose);
        document.addEventListener('wa-river-lid-opened', note);
        function sample() {
            const rig = document.querySelector('.wa-river-rig');
            opened ||= rig?.dataset.riverState === 'open';
            if (opened) {
                const lid = rig?.querySelector('.wa-river-lid');
                const path = lid?.querySelector('.wa-river-lid-outline');
                const box = path?.getBoundingClientRect();
                const view = rig?.querySelector('.wa-river-illustration')?.getBoundingClientRect();
                const visible = !!box?.width && !!box?.height && view &&
                    box.left < view.right && box.right > view.left && box.top < view.bottom && box.bottom > view.top &&
                    getComputedStyle(path).visibility === 'visible';
                frames.push({pose: lid?.dataset.lidPose, shape: path?.getAttribute('d'), visible});
            }
            id = requestAnimationFrame(sample);
        }
        id = requestAnimationFrame(sample);
        window.finishLidProbe = () => {
            cancelAnimationFrame(id);
            document.removeEventListener('wa-river-lid-opened', note);
            return {frames, events};
        };
    }""")


def expect_lid_result(page, before, reduced):
    page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
    result = page.evaluate('window.finishLidProbe()')
    frames = result['frames']
    assert frames and frames[-1]['pose'] == 'open', result
    assert all(frame['visible'] for frame in frames), result
    assert frames[-1]['shape'] != before, 'The lid never moved away from its closed pose.'
    assert all(frame['shape'].split('M')[1] == before.split('M')[1] for frame in frames), 'The rear hinge shifted.'
    mid = {frame['shape'] for frame in frames if frame['pose'] == 'opening'}
    if reduced:
        assert not mid, result
    else:
        assert len(mid) >= 3 and result['events'] == ['open'], result


def check_river(page, url, touch, reduced, webgl=False):
    seed_quest(page, (-12, -7))
    page.goto(url)
    enter_village(page, via_touch=touch)
    interact(page, 'wheel', touch)
    expect(page.get_by_role('heading', name='The sluice wheel', exact=True)).to_be_visible()
    rig = page.locator('.wa-river-rig')
    art = rig.locator('.wa-river-art')
    gesture_surface = rig.locator('.wa-river-viewport')
    canvas = rig.locator('.wa-river-canvas')
    expect(rig).to_have_attribute('data-river-state', 'slack')
    if webgl:
        expect(gesture_surface).to_have_attribute('data-river-renderer','3d')
        canvas.evaluate('node => window.wheelCanvas = node')
    check_art_extent(page, touch, webgl)
    wheel = page.get_by_role('button', name='Turn the wheel', exact=True)
    # Follow the handle clockwise around the hub instead of clicking the hot spot.
    handle, *arc = wheel_points(wheel) if webgl else artwork_points(art, [[215, 63], [227, 86], [230, 118], [221, 155]])
    expect_hit(wheel, handle)
    with hold_pointer(page, handle, touch) as move:
        for coordinates in arc:
            move(*coordinates)
        assert gesture_surface.evaluate("part => parseFloat(part.style.getPropertyValue('--wa-river-drag'))") > 22
        expect(rig).to_have_attribute('data-river-state', 'slack')
    expect(rig).to_have_attribute('data-river-state', 'winding')
    if webgl:
        assert canvas.evaluate('node => node === window.wheelCanvas')

    seconds = rig.locator('.wa-river-seconds')
    expect(seconds).to_have_text(re.compile(r'^\d+ s left$'))
    expect(rig.locator('.wa-river-timer')).to_contain_text('Rope hold')
    fill = rig.locator('.wa-river-meter i')
    remaining = fill.evaluate('bar => new DOMMatrixReadOnly(getComputedStyle(bar).transform).a')
    assert 0 < remaining <= 1, remaining
    page.wait_for_function("""initial => {
        const bar = document.querySelector('.wa-river-meter i');
        return bar && new DOMMatrixReadOnly(getComputedStyle(bar).transform).a < initial;
    }""", arg=remaining, timeout=1500)

    quest_button(page, 'Walk to the ferry chest', touch)
    expect(page.get_by_role('heading', name='The flood chest', exact=True)).to_be_visible(timeout=12000)
    expect(rig).to_have_attribute('data-river-site', 'sluice')
    expect(rig).to_have_attribute('data-river-state', 'winding')
    if webgl:
        expect(gesture_surface).to_have_attribute('data-river-renderer','3d')
        canvas.evaluate('node => window.chestCanvas = node')
        closed_paint=Image.open(io.BytesIO(canvas.screenshot())).convert('RGB')
    check_art_extent(page, touch, webgl)
    start_monitor(page)

    latch = page.get_by_role('button', name='Lift the latch', exact=True)
    hand = marker_point(latch) if webgl else artwork_points(art, [[535, 182]])[0]
    expect_hit(latch, hand)
    if not webgl:
        before = rig.locator('.wa-river-lid-outline').get_attribute('d')
        watch_lid(page)
    with hold_pointer(page, hand, touch) as move:
        move(hand[0], hand[1] - 34)
        assert gesture_surface.evaluate("part => parseFloat(part.style.getPropertyValue('--wa-river-lift'))") < -8
        expect(rig).to_have_attribute('data-river-state', 'winding')
    expect(rig).to_have_attribute('data-river-state', 'open', timeout=2500)
    expect(rig.locator('.wa-river-lid')).to_have_attribute('data-lid-pose', 'open')
    if not reduced:
        # Remain on the settled artwork beyond the old automatic reveal delay.
        page.wait_for_timeout(500)
    expect(page.get_by_role('button', name='Inspect the seal', exact=True)).to_be_in_viewport(ratio=.95)
    expect(page.locator('.wa-seal')).to_have_count(0)
    if webgl:
        assert canvas.evaluate('node => node === window.chestCanvas')
        opened_paint=Image.open(io.BytesIO(canvas.screenshot())).convert('RGB')
        box=canvas.bounding_box()
        side=(int(box['width']*(.20 if touch else .12)),int(box['height']*.26))
        x,y=int(hand[0]-box['x']),int(hand[1]-box['y']-side[1]*.56)
        crop=(x-side[0],y-side[1],x+side[0],y+side[1])
        changes=ImageStat.Stat(ImageChops.difference(closed_paint.crop(crop),opened_paint.crop(crop))).mean
        assert max(changes)>9, changes
        expect(page.get_by_role('button',name='Inspect the parcel',exact=True)).to_be_visible()
    else:
        expect_lid_result(page, before, reduced)
    quest_button(page, 'Inspect the parcel' if webgl and touch and not reduced else 'Inspect the seal', touch)
    expect(page.locator('.wa-seal')).to_have_attribute('data-seal-state', 'matching')
    expect(canvas).to_have_count(0)
    expect(page.get_by_role('heading', name='The flood chest', exact=True)).to_be_visible()
    state = page.evaluate("JSON.parse(localStorage.getItem('first-ferry:solo:v1')).chapter")
    assert state['tide'] == 'open' and state['wheel'] is None, state
    finish_monitor(page)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    parser.add_argument('--webgl',action='store_true',help='Test the live 3D scene instead of the artwork fallback.')
    args = parser.parse_args()
    flags=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] if args.webgl else ['--disable-webgl']
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                             args=['--no-sandbox',*flags])
        viewports = ((1280, 768, False, False), (320, 568, True, True), (390, 740, True, False))
        for width, height, touch, reduced in viewports:
            with browser.new_context(viewport={'width': width, 'height': height}, is_mobile=touch, has_touch=touch,
                                     reduced_motion='reduce' if reduced else 'no-preference') as context:
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                if args.webgl:
                    page.on('console',lambda message:errors.append(message.text) if message.type=='error' and 'WebGL' in message.text else None)
                check_river(page, url, touch, reduced, args.webgl)
                assert not errors, errors
            print(f'Wheel, expanded river art, chest reveal and stable seal entry passed at {width}×{height}.', flush=True)
        browser.close()
