"""Exercise a fresh opening, keyboard skip and return to a saved chapter."""
import os

from playwright.sync_api import expect, sync_playwright

from browser_coop import classroom


def run():
    with classroom() as (base, _), sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.getenv('CHROMIUM_PATH'),
            args=['--no-sandbox', '--disable-webgl'],
        )
        page = browser.new_page(viewport={'width':390,'height':740}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base)
        page.get_by_role('button', name='Begin the chapter').click()
        opening = page.locator('.opening-cinematic')
        skip = opening.get_by_role('button', name='Skip opening')
        expect(skip).to_be_visible()
        expect(page.locator('#title-screen')).to_have_attribute('inert', '')
        expect(page.locator('#play')).to_be_hidden()
        expect(opening).to_have_attribute('data-renderer', 'canvas', timeout=30000)
        expect(opening.locator('canvas')).to_be_visible()
        expect(opening.locator('video, img')).to_have_count(0)
        expect(opening.locator('audio[data-track=score]')).to_have_count(0)
        page.wait_for_function("""['narration', 'ambience', 'effects'].every(track =>
            document.querySelector('.opening-cinematic audio[data-track=' + track + ']')?.duration > 0)
        """)
        caption = opening.locator('.opening-caption')
        expect(opening).to_have_attribute('data-shot', 'arrival')
        expect(caption).to_contain_text('smell spring from the ferry')
        opening.get_by_role('button', name='Pause', exact=True).click()
        expect(caption).to_contain_text('smell spring from the ferry')
        assert opening.locator('audio').evaluate_all('tracks => tracks.every(track => track.paused)')
        opening.get_by_role('button', name='Resume', exact=True).click()
        expect(opening).to_have_attribute('data-shot', 'canal', timeout=7000)
        expect(caption).to_contain_text('followed a light on the water', timeout=7000)
        expect(opening).to_have_attribute('data-shot', 'workbench', timeout=7000)
        expect(caption).to_contain_text('spring, in a bottle', timeout=7000)
        expect(opening).to_have_attribute('data-shot', 'title', timeout=7000)
        expect(opening).to_be_hidden(timeout=12000)
        expect(page.locator('#play:not([aria-busy])')).to_be_visible()
        expect(page.locator('#journey-loading')).to_be_hidden()
        expect(page.locator('#objective')).to_contain_text('Mara')
        expect(page.locator('#caption')).to_be_hidden()

        page.wait_for_function("localStorage.getItem('first-ferry:solo:v1') !== null")
        page.reload()
        page.get_by_role('button', name='Continue the chapter').click()
        expect(page.locator('#play:not([aria-busy])')).to_be_visible()
        expect(opening).to_have_count(0)

        fresh = browser.new_page(viewport={'width':960,'height':635})
        fresh.on('pageerror', lambda error: errors.append(str(error)))
        fresh.goto(base)
        fresh.evaluate("""() => {
            window.loadingSteps = [];
            const loader = document.querySelector('#journey-loading');
            const status = document.querySelector('#journey-loading-status');
            new MutationObserver(() => window.loadingSteps.push([status.textContent, loader.dataset.scene]))
                .observe(status, {subtree:true, childList:true, characterData:true});
        }""")
        fresh.get_by_role('button', name='Begin the chapter').click()
        expect(fresh.get_by_role('button', name='Skip opening')).to_be_visible()
        fresh.keyboard.press('Escape')
        expect(fresh.locator('#play:not([aria-busy])')).to_be_visible()
        expect(fresh.locator('.opening-cinematic')).to_be_hidden()
        expect(fresh.locator('#journey-loading')).to_be_hidden()
        assert fresh.evaluate("loadingSteps.some(([message, scene]) => message === 'Preparing the opening…' && scene === 'ferry')")
        assert fresh.evaluate("loadingSteps.some(([message, scene]) => message === 'Entering the village…' && scene === 'village')")
        fresh.wait_for_function("[...document.querySelectorAll('#journey-loading .journey-art')].every(image => image.naturalWidth > 0)")
        assert not errors, errors
        browser.close()
        print('Spring in a Bottle progresses in Canvas, skips with Escape, and stays out of saved chapters.')


if __name__ == '__main__':
    run()
