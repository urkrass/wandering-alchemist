"""Exercise the distributed HTML from file:// in Chromium with networking disabled."""
import asyncio
import os
import sys
import time
from pathlib import Path

from playwright.async_api import async_playwright, expect


async def verify(file):
    async with async_playwright() as playwright:
        executable = os.environ.get('CHROMIUM_EXECUTABLE')
        browser = await playwright.chromium.launch(
            executable_path=executable,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
        )
        context = await browser.new_context(offline=True, viewport={'width': 1060, 'height': 720})
        # Record decoded buffers and user-visible audio elements during normal playback.
        await context.add_init_script("""(() => {
          const audit=window.audioAudit={decoded:0,plays:0,started:0};
          const proto=globalThis.BaseAudioContext?.prototype;
          if(proto){const decode=proto.decodeAudioData;proto.decodeAudioData=function(...args){
            const result=decode.apply(this,args);result.then(()=>audit.decoded++,()=>{});return result;
          }}
          const media=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(...args){
            const result=media.apply(this,args);result?.then(()=>audit.plays++,()=>{});return result;
          };
          const source=globalThis.AudioBufferSourceNode?.prototype;
          if(source){const start=source.start;source.start=function(...args){audit.started++;return start.apply(this,args);}}
        })();""")
        page = await context.new_page()
        requests, errors = [], []
        page.on('request', lambda request: requests.append(request.url.split(':', 1)[0]))
        page.on('websocket', lambda socket: requests.append(socket.url.split(':', 1)[0]))
        page.on('pageerror', lambda err: errors.append(str(err)))
        opened=time.perf_counter()
        await page.goto(file.as_uri(), timeout=120_000)
        await expect(page.locator('#title-screen:not([inert])')).to_be_visible()
        await page.evaluate('document.fonts.ready')
        fonts = await page.evaluate("[...document.fonts].filter(f=>f.status==='loaded').length")
        cover = await page.locator('.frontispiece').evaluate("(e)=>getComputedStyle(e).backgroundImage.startsWith('url(\"data:')")
        await page.wait_for_function("[...document.querySelectorAll('.journey-art')].every(image=>image.naturalWidth>0)")
        at_title=time.perf_counter()
        await expect(page.locator('#preview-toggle')).to_be_visible(timeout=60_000)
        preview_renderer = await page.locator('.frontispiece').get_attribute('data-preview')
        assert preview_renderer in ('webgl', 'canvas'), preview_renderer
        before_start=time.perf_counter()
        await page.locator('#solo').click()
        await page.get_by_role('button',name='Skip opening').click()
        await page.wait_for_function("document.querySelector('#play').hidden===false && document.querySelector('#boot-status').textContent===''", timeout=120_000)
        at_chapter=time.perf_counter()
        await expect(page.locator('#objective')).to_contain_text('Mara')
        await page.keyboard.press('m')
        await expect(page.locator('#sheet-title')).to_contain_text('Village plan')
        assert await page.locator('.atlas-map image').evaluate("async image => {const asset=new Image();asset.src=image.getAttribute('href');await asset.decode();return asset.naturalWidth>0;}")
        await page.get_by_role('button',name='Close',exact=True).click()
        await page.keyboard.down('w')
        await page.wait_for_timeout(850)
        await page.keyboard.up('w')
        await page.locator('#journal-btn').click()
        await expect(page.get_by_role('heading', name='The field folio')).to_be_visible()
        await page.wait_for_timeout(1200)
        audio = await page.evaluate('window.audioAudit')
        assert cover and fonts, 'Illustration or fonts did not load from the embedded assets.'
        assert not errors, errors
        assert requests.count('file') == 1 and not ({'http', 'https', 'ws', 'wss'} & set(requests)), (requests.count('file'), sorted(set(requests)))
        assert audio['started'] or audio['plays'], audio
        print(f'Offline file passed: {preview_renderer} title preview, {fonts} loaded font faces, 3D chapter, objective, map, movement, journal, audio {audio}.')
        print(f'File {file.stat().st_size/1048576:.2f} MiB, title ready {(at_title-opened):.2f}s, chapter entry {(at_chapter-before_start):.2f}s on this Chromium host.')
        print(f'Network audit: {requests.count("file")} file navigation; resource schemes {sorted(set(requests))}.')
        await browser.close()


if __name__ == '__main__':
    asyncio.run(verify(Path(sys.argv[1]).resolve()))
