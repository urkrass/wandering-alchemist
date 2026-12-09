"""Render inventory plates from the playable GLTF rigs and Three costume meshes.

Run with the root package installed and Playwright, Chromium and Pillow available.
Set CHROMIUM_PATH for a system-provided Chromium binary.
"""
import base64
import io
import os
import socket
import sys
import subprocess
import time
from pathlib import Path
from urllib.request import urlopen

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = Path(__file__).resolve().parent / 'items'
ITEMS = ('wayfarer','archivist','boatwright','petrol','madder','lichen','field','cap','bare','vials','folio','roll',
         'field-madder','field-lichen','cap-madder','cap-lichen','bare-archivist','bare-boatwright')


def main():
    OUTPUT.mkdir(exist_ok=True)
    with socket.socket() as socket_test:
        socket_test.bind(('127.0.0.1', 0))
        port = socket_test.getsockname()[1]
    base = f'http://127.0.0.1:{port}'
    vite = subprocess.Popen(['node','node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=ROOT,stdout=subprocess.DEVNULL)
    try:
        for attempt in range(100):
            try:
                if urlopen(base,timeout=1).status==200: break
            except OSError:
                time.sleep(.1)
        with sync_playwright() as playwright:
            args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
            browser=playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=args)
            page=browser.new_page()
            page.route(base + "/wardrobe-bake", lambda route: route.fulfill(content_type="text/html",body="<title>Wardrobe catalogue</title>"))
            page.goto(base + "/wardrobe-bake")
            for item in sys.argv[1:] or ITEMS:
                if item not in ITEMS:
                    raise ValueError(f"Unknown wardrobe plate {item}")
                png=page.evaluate("async args=>(await import('/game/wardrobe-art/bake-items.mjs')).renderItem(...args)",item.split("-",1))
                image=Image.open(io.BytesIO(base64.b64decode(png.split(',')[1]))).convert('RGBA')
                image=image.resize((264,264),Image.Resampling.LANCZOS)
                image.save(OUTPUT/(item+'.webp'),quality=94,method=6)
            browser.close()
    finally:
        vite.terminate()


if __name__=='__main__':
    main()
