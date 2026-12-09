"""Render the opening with the game's Three.js assets.

Requires Chromium, FFmpeg with libvpx, Playwright and Pillow.
Set CHROMIUM_PATH to use a specific Chromium binary.
"""
import base64
import io
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
from time import sleep
from urllib.request import urlopen

from PIL import Image
from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
assets = root / 'game' / 'art' / 'opening'
cues = json.loads((assets / 'cues.json').read_text())
fps = 15


def render(page, directory):
    page.locator('body[data-ready]').wait_for(timeout=90000)
    for index, shot in enumerate(cues['shots']):
        preview = frame_bytes(page, index, .36, shot['start'])
        with Image.open(io.BytesIO(preview)) as image:
            image.save(assets / (shot['id'] + '.webp'), quality=88, method=6)
    for number in range(round(cues['duration'] * fps)):
        now = number / fps
        index = max(i for i, shot in enumerate(cues['shots']) if now >= shot['start'])
        start = cues['shots'][index]['start']
        end = (cues['shots'][index + 1]['start']
               if index + 1 < len(cues['shots']) else cues['duration'])
        frame = frame_bytes(page, index, (now - start) / (end - start), now)
        (directory / f'frame-{number:04d}.jpg').write_bytes(frame)
    subprocess.run([
        'ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps),
        '-i', str(directory / 'frame-%04d.jpg'), '-an', '-c:v', 'libvpx-vp9',
        '-b:v', '0', '-crf', '33', '-row-mt', '1', '-deadline', 'good',
        '-cpu-used', '3', '-pix_fmt', 'yuv420p', str(assets / 'opening.webm')
    ], check=True)


def frame_bytes(page, shot, progress, seconds):
    data = page.evaluate('([i,t,s]) => captureOpeningFrame(i,t,s)', [shot, progress, seconds])
    return base64.b64decode(data.split(',', 1)[1])


def main():
    with socket.socket() as address:
        address.bind(('127.0.0.1', 0))
        port = address.getsockname()[1]
    base = f'http://127.0.0.1:{port}'
    command = ['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1',
               '--port', str(port), '--strictPort']
    with subprocess.Popen(command, cwd=root, stdout=subprocess.DEVNULL) as server:
        try:
            for _ in range(100):
                try:
                    with urlopen(base, timeout=1):
                        break
                except OSError:
                    sleep(.1)
            else:
                raise RuntimeError('Vite did not start')
            with tempfile.TemporaryDirectory() as directory, sync_playwright() as playwright:
                browser = playwright.chromium.launch(
                    executable_path=os.getenv('CHROMIUM_PATH'),
                    args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
                )
                page = browser.new_page(viewport={'width': 960, 'height': 540})
                page.goto(base + '/scripts/render-opening-scene.html')
                render(page, Path(directory))
                browser.close()
        finally:
            server.terminate()


if __name__ == '__main__':
    main()
