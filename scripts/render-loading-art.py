"""Render the ferry and perfumery intertitles from the live opening's 3D scene."""
import base64
import io
import os
import socket
import subprocess
import time
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright


def grade(image, departure):
    rgb = np.asarray(image.convert('RGB'), dtype=np.float32) / 255
    light = rgb @ np.array([.2126, .7152, .0722], dtype=np.float32)
    if departure:
        # Warm light on the hull against a cool, low evening sky.
        ink = np.array([.035, .102, .127])
        glow = np.array([1., .86, .68])
        tint = ink + light[..., None] ** 1.25 * (glow - ink)
        rgb = rgb * np.array([.74, .79, .85]) * .73 + tint * .27
    else:
        # The warmer village frame picks up the copper and clay.
        rgb = (rgb - light[..., None]) * .94 + light[..., None]
        rgb = rgb * np.array([1.035, .972, .88])
    rng = np.random.default_rng(54)
    rgb += rng.normal(0, .007, light.shape)[..., None]
    return Image.fromarray(np.uint8(np.clip(rgb, 0, 1) * 255), 'RGB')


def run():
    root = Path(__file__).resolve().parents[1]
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        port = listener.getsockname()[1]
    base = f'http://127.0.0.1:{port}'
    server = subprocess.Popen(
        ['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', str(port), '--strictPort'],
        cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(120):
            try:
                with urlopen(base, timeout=1):
                    break
            except OSError:
                time.sleep(.1)
        else:
            raise RuntimeError('Vite did not start')
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            page = browser.new_page(viewport={'width':1440,'height':900})
            page.goto(base)
            page.locator('#title-screen:not([inert])').wait_for()
            page.evaluate("""async () => {
                const canvas = document.createElement('canvas');
                canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh';
                document.body.replaceChildren(canvas);
                const {createOpeningScene} = await import('/game/opening-scene.js');
                window.intertitleScene = await createOpeningScene(canvas);
                await intertitleScene.ready;
                window.intertitleCanvas = canvas;
            }""")
            for name, shot in [('ferry', 0), ('village', 2)]:
                raw = page.evaluate("""shot => {
                    intertitleScene.render(shot,.60,4.4,true);
                    return intertitleCanvas.toDataURL('image/png').split(',')[1];
                }""", shot)
                image = Image.open(io.BytesIO(base64.b64decode(raw)))
                graded = grade(image, departure=shot==0)
                graded.save(root/'game'/'art'/f'loading-{name}.webp', quality=87, method=6)
                print(name, image.size, flush=True)
            browser.close()
    finally:
        server.terminate()
        server.wait()


if __name__ == '__main__':
    run()
