"""Two independent browser profiles collaborate on a shared laboratory foundation."""

import argparse
import contextlib
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from browser_alchemy import Journey
from browser_coop import classroom, tap


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--output',type=Path)
    ap.add_argument('--record', action='store_true', help='Capture both profiles. Requires --output.')
    args=ap.parse_args()
    if args.record and not args.output: ap.error('--record requires --output')
    if args.output:
        args.output.mkdir(parents=True,exist_ok=True)
    with classroom() as (url, code), sync_playwright() as pw, contextlib.ExitStack() as stack:
        errors=[]
        def join(invitation=None):
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox',
                '--disable-dev-shm-usage','--disable-webgl','--disable-background-timer-throttling',
                '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
            stack.callback(browser.close)
            label='guest' if invitation else 'host'
            options={'viewport':{'width':1000,'height':680},'device_scale_factor':.85}
            if args.record: options.update(record_video_dir=args.output/label,record_video_size={'width':850,'height':578})
            context=browser.new_context(**options)
            stack.callback(context.close)
            page=context.new_page();page.set_default_timeout(45_000)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url)
            expect(page.locator('#title-screen:not([inert])')).to_be_visible(timeout=45_000)
            tap(page,'Play with friends')
            if not invitation: page.get_by_role('tab',name='Create a room').click()
            page.locator('#code').fill(invitation or code)
            tap(page,'Join the village' if invitation else 'Create a private village')
            tap(page,'Skip opening')
            expect(page.locator('#play:not([aria-busy])')).to_be_visible(timeout=60_000)
            expect(page.locator('#journal-btn')).to_be_visible(timeout=60_000)
            return Journey(page,False,args.output)
        host=join()
        expect(host.page.locator('#party')).to_contain_text('Room')
        invite=re.search(r'Room ([A-Z0-9]{6})',host.page.locator('#party').inner_text()).group(1)
        guest=join(invite)
        for role in (host,guest): expect(role.page.locator('#party')).to_contain_text('2/4',timeout=60_000)
        host.open()
        host.contents()
        host.desk.get_by_text('Shared laboratory & recovery',exact=True).click()
        grant=host.desk.locator('[data-change="grant"]');grant.check()
        expect(grant).to_be_checked()
        guest.open();guest.tab('lab');guest.travel('lab')
        host.tab('lab');host.travel('lab')
        expect(host.desk.locator('.al-account')).to_contain_text('90')
        guest.place('plan','foundation','5,1')
        for role in (host,guest): expect(role.desk.locator('.al-account')).to_contain_text('86',timeout=12_000)
        host.place('interior','vent','5,1')
        for role in (host,guest): expect(role.desk.locator('.al-account')).to_contain_text('78',timeout=12_000)
        host.capture('12-coop-host');guest.capture('13-coop-guest')
        assert not errors,errors
        print('Guest extended the floor and host installed ventilation. Both browsers showed the same 78-coin balance.')

if __name__=='__main__':
    main()
