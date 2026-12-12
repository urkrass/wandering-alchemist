"""Regenerate the six market-day atlases with Python Playwright and Chromium."""
import base64
import os
from pathlib import Path
import subprocess

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
output = root / 'game/art/residents'
output.mkdir(exist_ok=True)
# Disable hot reload to keep all poses in one session while writing the atlases.
vite = """
import {createServer} from 'vite';
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'});
await server.listen();
console.log(server.resolvedUrls.local[0]);
"""
server = subprocess.Popen(['node','--input-type=module','-e',vite],cwd=root,
                          stdout=subprocess.PIPE,text=True)
try:
    base = server.stdout.readline().strip()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=[
            '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.on('pageerror',lambda error: print(error,flush=True))
        page.goto(base+'scripts/bake-residents.html')
        page.locator('body[data-ready]').wait_for(state='attached',timeout=90000)
        for index,job in enumerate(page.evaluate('window.jobs')):
            url = page.evaluate('i=>window.capture(i)',index)
            if not url.startswith('data:image/webp;base64,'):
                raise RuntimeError('Chromium did not produce a WebP atlas')
            data = base64.b64decode(url.split(',')[1])
            (output/(job+'.webp')).write_bytes(data)
            print(job,len(data),flush=True)
        browser.close()
finally:
    server.terminate()
    server.wait()
