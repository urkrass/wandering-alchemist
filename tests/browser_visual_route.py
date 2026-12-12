"""Capture the same route on two builds. Requires Playwright, Chromium and Pillow.

    npm run build
    python tests/browser_visual_route.py --out /tmp/before
    # Rebuild after the change, then review /tmp/after/index.html
    python tests/browser_visual_route.py --out /tmp/after --reference /tmp/before

Use the same Chromium build, fonts and renderer for both runs. Select a browser
with CHROMIUM_PATH and a render path with --renderer canvas, software or native.
Each run stores PNGs, measured controls in report.json and an index.html that
links both directories. Check the roof, tree, doorway, bridge and walking frames
in pairs before choosing a reference. A run with a known fault still writes its
images and exits with the failures. Only use passing, reviewed runs as baselines.

--strict additionally flags changes above 0.25% of the screen or 4% of the area
around the traveller. The clock is stepped for repeatability, not timing tests.
"""
import json
import os
from argparse import ArgumentParser, RawDescriptionHelpFormatter
from html import escape
from math import hypot
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter
from playwright.sync_api import sync_playwright

from browser_inventory import ROOT, stocked_save
from browser_joystick import enter_village, game_url, position

SCENES = {
    'market': (0, 9), 'bakery': (-.4, -10.1), 'tree': (-3, 1),
    'east-a': (-5.41, -1.8), 'east-b': (-5.45, -1.8), 'interior': (-9, -1.5),
    'bridge': (-15.1, -9.5), 'mine': (-21, -20.8), 'meadow': (14, 22),
    'workshop': (-13, 7.4),
}
SIZES = [(1280, 720), (390, 844), (320, 568), (560, 320), (667, 375)]
HERO = (562, 255, 718, 403)


# Ignore minor antialiasing noise. Blur the smaller crops to tolerate a few
# pixels of camera movement on the walk beside the perfumery.
def changed_pixels(first, second, region=None):
    def read(path):
        with Image.open(path) as img:
            rgb = img.convert('RGB')
            return rgb.crop(region).filter(ImageFilter.GaussianBlur(2)) if region else rgb
    a, b = read(first), read(second)
    if a.size != b.size:
        return 100
    red, green, blue = ImageChops.difference(a, b).split()
    counts = ImageChops.lighter(ImageChops.lighter(red, green), blue).histogram()
    return round(100 * sum(counts[32:]) / (a.width * a.height), 3)


def controls(page, kind):
    selectors = {
        'inventory': ['.kit-note', '.kit-avatar', '[data-use]', '.kit-grid [data-entry]'],
        'refinement': ['.refine-cost', '.refine-risk', '.refine-stage', '[data-choice]', '[data-refine]'],
        'order': ['.al-contents', '.al-close', '.commission-scene', '.commission-terms',
                  '.commission-actions button', '.commission-index summary'],
    }[kind]
    return page.evaluate("""selectors => {
        const issues = [], pixels = {};
        for (const s of selectors) {
            const items = [...document.querySelectorAll(s)].filter(e => e.getClientRects().length);
            if (!items.length) issues.push(s + ' missing');
            for (const e of items) {
                const r = e.getBoundingClientRect();
                if (r.left < -.5 || r.top < -.5 || r.right > innerWidth+.5 || r.bottom > innerHeight+.5)
                    issues.push(s + ' off screen');
                if (e.matches('button,summary')) {
                    pixels[s] = Math.min(pixels[s] ?? Infinity, r.width, r.height);
                    if (!e.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2)))
                        issues.push(s + ' covered');
                }
            }
        }
        const order = document.querySelector('.commission-leaf');
        if (order) {
            const main = order.closest('.al-main'), title = document.querySelector('#al-folio-title');
            if (main.scrollWidth > main.clientWidth || main.scrollHeight > main.clientHeight + 1)
                issues.push('order requires scrolling');
            if (title.offsetHeight > parseFloat(getComputedStyle(title).lineHeight) + 1)
                issues.push('first order title wrapped');
            if (document.querySelector('.al-account').offsetWidth)
                issues.push('purse competes with order pay');
        }
        const copy = document.querySelector('.refine-copy');
        if (copy && copy.scrollHeight > copy.clientHeight + 1) issues.push('scrolling question');
        for (const [s,n] of Object.entries(pixels))
            if (n < 43.5) issues.push(s + ' only ' + n.toFixed(1) + ' px');
        return {pixels, issues: [...new Set(issues)]};
    }""", selectors)


def capture(browser, url, save, args, shots, issues):
    for name, (x, z) in SCENES.items():
        touch = name == 'workshop'
        page = browser.new_page(viewport={'width': 1280, 'height': 720},
                                is_mobile=touch, has_touch=touch, reduced_motion='reduce')
        page.on('pageerror', lambda err: issues.append(str(err)))
        # A GLSL compile failure may leave the game running with missing geometry.
        page.on('console', lambda msg: issues.append(msg.text[:500]) if
                msg.type == 'error' and 'shader error' in msg.text.lower() else None)
        # Skip the title transition, then step the actual play loop at fixed times.
        page.clock.install(time=1800000000)
        page.clock.pause_at(1800000001)
        save['player'] = {'x': x, 'z': z, 'facing': 1}
        page.add_init_script("""(() => {
            localStorage.setItem('first-ferry:solo:v1', JSON.stringify(%s));
            let seed = 42;
            Math.random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
        })()""" % json.dumps(save))
        page.goto(url)
        enter_village(page, touch)
        actual = page.locator('#village').evaluate("""canvas => {
            const gl = canvas.getContext('webgl2');
            if (!gl) return 'canvas';
            const ext = gl.getExtension('WEBGL_debug_renderer_info');
            const vendor = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
            return /SwiftShader|llvmpipe|software rasterizer/i.test(vendor) ? 'software' : 'native';
        }""")
        if actual != args.renderer:
            raise RuntimeError(f'{name} used {actual}, requested {args.renderer}')
        page.emulate_media(reduced_motion='no-preference')
        page.clock.run_for(64)
        page.wait_for_load_state('networkidle')
        page.evaluate('document.fonts.ready')
        page.clock.run_for(128)

        def snap(label, kind=None):
            at = position(page)
            shots[label] = dict(at, **page.viewport_size)
            if kind:
                check = controls(page, kind)
                shots[label]['touch'] = check['pixels']
                issues.extend(f'{label}: {error}' for error in check['issues'])
            page.screenshot(path=args.out / f'{label}.png', animations='disabled')
            return hypot(at['x'] - x, at['z'] - z)

        if snap(name) > .01:
            issues.append(f'{name}: save landed in a different location')
        if name == 'market':
            page.keyboard.down('ArrowRight')
            for elapsed in (160, 320, 480):
                page.clock.run_for(160)
                distance = snap(f'walk-{elapsed}')
                if abs(distance - 2.2 * elapsed / 1000) > .05:
                    issues.append(f'Unexpected travel at {elapsed} ms')
            page.keyboard.up('ArrowRight')
            page.clock.run_for(240)
            if abs(snap('stopped') - distance) > .01:
                issues.append('Player moved after releasing the key')
        if touch:
            for key, kind, ready in [('i', 'inventory', '.kit-avatar canvas'),
                                     ('g', 'refinement', '.refine-stage canvas')]:
                page.keyboard.press(key)
                page.locator(ready).wait_for()
                if key == 'g':
                    page.locator('[data-choice="1"]').click()
                page.wait_for_load_state('networkidle')
                for w, h in SIZES:
                    page.set_viewport_size({'width': w, 'height': h})
                    page.clock.run_for(96)
                    snap(f'{kind}-{w}x{h}', kind)
                page.keyboard.press('Escape')
                page.locator(ready).wait_for(state='hidden')
            page.locator('#journal-btn').tap()
            page.locator('#alchemy-btn').tap()
            desk = page.locator('.alchemy-desk[open]')
            desk.locator('.al-contents').tap()
            desk.locator('.al-navigation [data-page="commission"]').tap()
            desk.locator('.commission-scene').evaluate('img => img.decode()')
            for w, h in SIZES + [(360, 645)]:
                page.set_viewport_size({'width': w, 'height': h})
                page.clock.run_for(96)
                snap(f'order-{w}x{h}', 'order')
            desk.locator('.commission-index summary').tap()
            desk.locator('nav [data-order="clear-fraction"]').tap()
            desk.locator('.commission-actions [data-order="ferry-essence"]').tap()
            desk.locator('.commission-actions [data-page="experiment"]').tap()
            desk.locator('.al-bench').wait_for()
        page.close()
        print('Captured', name, flush=True)


def review(args, shots, issues):
    out = args.out
    # A 4 cm step outside Mara's east wall should barely shift the clay tiles.
    change = changed_pixels(out/'east-a.png', out/'east-b.png', (350, 100, 570, 230))
    if change > 10:
        issues.append(f'Outside perfumery roof changed by {change}%')
    # Both paths are pale limestone. With the traveller painted directly
    # over the tiles or canopy, less than 1% of this strip shows the path.
    for scene in ('bakery', 'tree'):
        with Image.open(out / f'{scene}.png') as frame:
            patch = frame.convert('RGB').crop((610, 299, 668, 322))
            visible = sum(max(c) - min(c) < 42 and min(c) > 100
                          for c in zip(*[channel.tobytes() for channel in patch.split()]))
            if visible < patch.width * patch.height * .2:
                issues.append(f'{scene}: foreground hides the path behind the player')
    if changed_pixels(out/'market.png', out/'walk-320.png', HERO) < 4:
        issues.append('Walking did not update the visible scene')
    rows = []
    for name, data in shots.items():
        current = out / f'{name}.png'
        images, title = [current], name
        if args.reference:
            old = args.reference / current.name
            if old.is_file():
                images.insert(0, old)
                delta = data['changedPercent'] = changed_pixels(old, current)
                title += f' · {delta}% changed'
                if 'touch' not in data:
                    data['heroChangedPercent'] = changed_pixels(old, current, HERO)
                focus = data.get('heroChangedPercent', 0)
                if args.strict and (delta > .25 or focus > 4):
                    issues.append(f'{name} differs from reference ({delta}% overall, {focus}% near hero)')
            else:
                issues.append(f'Missing reference for {name}')
        urls = [escape(os.path.relpath(p, out)) for p in images]
        rows.append(f'<h2>{title}</h2>' + ''.join(f'<a href="{s}"><img src="{s}"></a>' for s in urls))
    report = {'renderer': args.renderer, 'roofChangePercent': change, 'shots': shots, 'issues': issues}
    (out/'report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    (out/'index.html').write_text(
        '<!doctype html><meta charset="utf-8"><title>Visual route</title>'
        '<style>body{margin:3%;background:#fff8ed;color:#182d2e;font:16px system-ui}'
        'img{max-width:49%;max-height:80vh;margin-right:1%}pre{white-space:pre-wrap}</style>'
        f'<h1>Visual route · {args.renderer}</h1>' +
        ('Reference on the left, current build on the right.' if args.reference else '') +
        '<pre>' + escape('\n'.join(issues)) + '</pre>' + ''.join(rows), encoding='utf-8')
    print(out / 'index.html')
    if issues:
        raise SystemExit('\n'.join(issues))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__, formatter_class=RawDescriptionHelpFormatter)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--reference', type=Path)
    parser.add_argument('--strict', action='store_true')
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--renderer', choices=['canvas', 'software', 'native'], default='canvas')
    args = parser.parse_args()
    if args.strict and not args.reference:
        parser.error('--strict needs a reviewed --reference directory')
    if args.reference and args.reference.resolve() == args.out.resolve():
        parser.error('Use a separate output directory')
    if args.reference:
        reference = json.loads((args.reference / 'report.json').read_text(encoding='utf-8'))
        if reference['renderer'] != args.renderer:
            parser.error('Use a reference captured with the same renderer')
    args.out.mkdir(parents=True, exist_ok=True)
    flags = {'canvas': ['--disable-webgl'], 'native': [],
             'software': ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}
    shots, issues = {}, []
    with game_url(None, args.dist) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=flags[args.renderer])
        capture(browser, url, stocked_save(), args, shots, issues)
        browser.close()
    review(args, shots, issues)
