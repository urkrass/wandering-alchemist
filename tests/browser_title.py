"""Exercise the full-screen title, live preview and chapter entry in Chromium."""

import os
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_joystick import game_url


PREVIEW_PROBE = """() => {
    window.titleDraws = 0;
    const titleCanvases = new WeakSet();
    for (const [context, methods] of [
        [CanvasRenderingContext2D, ['drawImage', 'fillRect', 'clearRect']],
        [WebGL2RenderingContext, ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']],
    ]) {
        for (const method of methods) {
            const draw = context.prototype[method];
            context.prototype[method] = function (...args) {
                if (this.canvas.id === 'title-preview') titleCanvases.add(this.canvas);
                if (titleCanvases.has(this.canvas)) window.titleDraws++;
                return draw.apply(this, args);
            };
        }
    }
}"""


def expect_layout(page):
    layout = page.evaluate("""() => {
        const title = document.querySelector('#title-screen');
        const viewport = title.getBoundingClientRect().toJSON();
        const bounds = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
        const controls = Object.fromEntries([
            '#chapter-title', '#solo', '#coop', '#title-wardrobe', '#title-settings', '#preview-toggle',
        ].map(selector => [selector, bounds(selector)]));
        const covered = Object.entries(controls).filter(([selector, box]) =>
            selector !== '#chapter-title' && !document.querySelector(selector).contains(
                document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2))
        ).map(([selector]) => selector);
        return {viewport, width:innerWidth, height:innerHeight, controls,
            canvas:bounds('#title-preview'), covered,
            scrollWidth:title.scrollWidth, scrollHeight:title.scrollHeight};
    }""")
    width, height = layout['width'], layout['height']
    viewport, canvas = layout['viewport'], layout['canvas']
    assert abs(viewport['left']) <= 2 and abs(viewport['top']) <= 2, viewport
    assert abs(viewport['right'] - width) <= 2 and abs(viewport['bottom'] - height) <= 2, viewport
    assert canvas['left'] <= 2 and canvas['top'] <= 2, canvas
    assert canvas['right'] >= width - 2 and canvas['bottom'] >= height - 2, canvas
    assert layout['scrollWidth'] <= width + 1 and layout['scrollHeight'] <= height + 1, layout
    assert not layout['covered'], layout['covered']
    for name, box in layout['controls'].items():
        assert -1 <= box['left'] < box['right'] <= width + 1, (name, box)
        assert -1 <= box['top'] < box['bottom'] <= height + 1, (name, box)
    solo, coop = layout['controls']['#solo'], layout['controls']['#coop']
    action_center = (min(solo['left'], coop['left']) + max(solo['right'], coop['right'])) / 2
    assert abs(action_center - width / 2) <= max(8, width * .04), action_center


def show_title(page, renderer):
    expect(page.locator('#title-screen:not([inert])')).to_be_visible(timeout=30000)
    expect(page.locator('.frontispiece')).to_have_attribute('data-preview', renderer, timeout=40000)
    expect(page.locator('#title-preview')).to_be_visible()
    page.wait_for_function('window.titleDraws > 0')
    page.evaluate('document.fonts.ready')
    expect_layout(page)


def expect_motion(page):
    previous = page.evaluate('window.titleDraws')
    page.wait_for_function('count => window.titleDraws > count', arg=previous, timeout=6000)


def expect_paused(page):
    # Let a final already-queued frame finish, then verify rendering has stopped.
    page.wait_for_timeout(180)
    previous = page.evaluate('window.titleDraws')
    page.wait_for_timeout(550)
    assert page.evaluate('window.titleDraws') == previous


def check_desktop(browser, url, renderer):
    with browser.new_context(viewport={'width': 1366, 'height': 768}) as context:
        page = context.new_page()
        page.add_init_script(f'({PREVIEW_PROBE})()')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url)
        show_title(page, renderer)
        expect_motion(page)
        toggle = page.get_by_role('button', name='Pause village preview', exact=True)
        expect(toggle).to_have_attribute('aria-pressed', 'false')
        toggle.press('Enter')
        expect(toggle).to_have_attribute('aria-pressed', 'true')
        expect_paused(page)
        toggle.press('Enter')
        expect(toggle).to_have_attribute('aria-pressed', 'false')
        expect_motion(page)

        page.evaluate("window.originalPreview = document.querySelector('#title-preview')")
        page.locator('#title-settings').press('Enter')
        expect(page.locator('#sheet[open]')).to_be_visible()
        expect(page.get_by_role('slider', name='Music', exact=True)).to_be_visible()
        expect_paused(page)
        page.keyboard.press('Escape')
        expect(page.locator('#sheet')).to_be_hidden()
        assert page.evaluate("window.originalPreview === document.querySelector('#title-preview')")
        expect_motion(page)

        solo = page.get_by_role('button', name='Begin the chapter', exact=True)
        solo.press('Enter')
        skip = page.get_by_role('button', name='Skip opening', exact=True)
        expect(skip).to_be_visible(timeout=30000)
        expect_paused(page)
        skip.click()
        expect(page.locator('#play:not([aria-busy])')).to_be_visible(timeout=45000)
        expect(page.locator('#title-preview')).to_be_hidden()
        expect(page.locator('.frontispiece')).not_to_have_attribute('data-preview', renderer)
        expect_paused(page)

        page.locator('#settings-btn').click()
        page.get_by_role('button', name='Return to title', exact=True).click()
        show_title(page, renderer)
        assert page.evaluate("window.originalPreview !== document.querySelector('#title-preview')")
        expect_motion(page)
        page.get_by_role('button', name='Continue the chapter', exact=True).press('Enter')
        expect(page.locator('#play:not([aria-busy])')).to_be_visible(timeout=45000)
        expect(skip).to_have_count(0)
        assert not errors, errors


def check_mobile(browser, url, renderer, width, height):
    with browser.new_context(viewport={'width': width, 'height': height}, is_mobile=True,
                             has_touch=True, reduced_motion='reduce') as context:
        page = context.new_page()
        page.add_init_script(f'({PREVIEW_PROBE})()')
        page.goto(url)
        show_title(page, renderer)
        expect(page.locator('#preview-toggle')).to_have_attribute('aria-pressed', 'true')
        expect_paused(page)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--url', help='Test a deployed URL instead of the local build.')
    parser.add_argument('--webgl', action='store_true', help='Use Chromium software WebGL instead of Canvas fallback.')
    args = parser.parse_args()
    flags = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if args.webgl else ['--disable-webgl']
    renderer = 'webgl' if args.webgl else 'canvas'
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox', *flags])
        check_desktop(browser, url, renderer)
        check_mobile(browser, url, renderer, 320, 568)
        check_mobile(browser, url, renderer, 568, 320)
        browser.close()
    print(f'{renderer} title fits laptop and both phone orientations. Preview pauses for gameplay and reduced motion. Chapter resume works.')
