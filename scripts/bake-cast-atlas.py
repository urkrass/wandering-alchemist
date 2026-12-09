"""Bake the four chapter actors' actual meshes, accessories and animation into transparent atlases.
Run from the repo root with a local Chromium installation and Python Playwright and Pillow.
"""
import base64
import io
import os
from pathlib import Path
import socket
import subprocess
import time
from urllib.request import urlopen
from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / "game/art/cast-atlas"
out.mkdir(exist_ok=True)
with socket.socket() as sock:
    sock.bind(('127.0.0.1', 0))
    port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
server=subprocess.Popen(['node','node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(100):
        try:
            if urlopen(base,timeout=1).status==200:break
        except OSError: time.sleep(.1)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=b.new_page()
        pg.goto(base+'/scripts/bake-cast-atlas.html')
        pg.locator('body[data-ready]').wait_for(state="attached",timeout=90000)
        roles=[('traveller',0),('perfumer',4),('gardener',5),('ferryman',6),('traveller',1),('traveller',2),('traveller',3)]
        if os.getenv('NPC_ONLY'): roles=roles[1:4]
        if os.getenv('SCENERY_ONLY'): roles=[]
        for role,slot in roles:
            url=pg.evaluate('([r,s])=>capture(r,s)',[role,slot])
            im=Image.open(io.BytesIO(base64.b64decode(url.split(',')[1])))
            suffix=f'-{slot}' if role=='traveller' and slot else ''
            dest=out/f'{role}{suffix}.webp'
            im.save(dest,format='WEBP',quality=87,method=5)
            print(dest.name,dest.stat().st_size,flush=True)
        if os.getenv('CAST_ONLY'): raise SystemExit(0)
        pg.goto(base+'/scripts/bake-cast-scenery.html')
        pg.locator('body[data-ready]').wait_for(state="attached",timeout=90000)
        for name in ['fresh','open','festival','workshop']:
            url=pg.evaluate('s=>capture(s)',name)
            im=Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
            import numpy as np
            data=np.asarray(im).copy()
            blank=(data[:,:,0]>249)&(data[:,:,1]<8)&(data[:,:,2]>249)
            data[blank]=0
            rgba=Image.fromarray(data)
            dest=out/f'scenery-{name}.webp'
            rgba.save(dest,format='WEBP',quality=88,method=5)
            print(dest.name,dest.stat().st_size,flush=True)
finally:
    server.terminate()
