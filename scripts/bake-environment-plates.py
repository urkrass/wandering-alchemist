"""Regenerate the software-renderer plates from the Three.js village with the Vite dev server running."""
import base64
import io
import os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

out = Path(__file__).resolve().parents[1] / "game" / "art" / "plates"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    base = os.getenv("VITE_DEV_URL", "http://localhost:5173").rstrip("/")
    page = browser.new_page()
    page.goto(base)
    ground = page.evaluate('''async () => {
        const {paintGround} = await import('/game/art/paint-ground.js');
        return paintGround().toDataURL('image/webp', .95);
    }''')
    pixels = base64.b64decode(ground.split(",")[1])
    (out.parent / "materials" / "village-ground.webp").write_bytes(pixels)
    page.goto(base + "/scripts/bake-environment-plates.html")
    page.locator("body[data-ready]").wait_for(timeout=90000)
    for name, inside in [("village", False), ("workshop", True)]:
        pair = page.evaluate("inside => capture(inside)", inside)
        (out / f"{name}-image.webp").write_bytes(base64.b64decode(pair["image"].split(",")[1]))
        if pair.get("walk"):
            (out / "village-walk.webp").write_bytes(base64.b64decode(pair["walk"].split(",")[1]))
        numeric = Image.open(io.BytesIO(base64.b64decode(pair["depth"].split(",")[1]))).convert("RGB")
        reduced = numeric.resize((numeric.width // 2, numeric.height // 2), Image.Resampling.NEAREST)
        reduced.save(out / f"{name}-depth.webp", lossless=True, method=5)
    browser.close()
