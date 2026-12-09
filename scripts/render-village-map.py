"""Render the north-up map plate from the playable village using a running Vite server."""
import base64
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

base = os.getenv("VITE_DEV_URL", "http://localhost:5173").rstrip("/")
output = Path(__file__).resolve().parents[1] / "game" / "art" / "village-map.webp"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )
    page = browser.new_page()
    page.goto(base + "/scripts/render-village-map.html")
    page.locator("body[data-ready]").wait_for(timeout=90000)
    capture = page.evaluate("captureVillageMap()")
    output.write_bytes(base64.b64decode(capture.split(",", 1)[1]))
    browser.close()
    print(f"{output.name}: {output.stat().st_size:,} bytes")
