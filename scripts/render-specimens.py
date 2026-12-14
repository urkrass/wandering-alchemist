"""Capture journal close-ups from the same geometry as the map."""
import base64
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

base = os.getenv("VITE_DEV_URL", "http://localhost:5173").rstrip("/")
output = Path(__file__).resolve().parents[1] / "game/art/specimens"
output.mkdir(exist_ok=True)
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page()
    page.goto(base + "/scripts/bake-environment-plates.html")
    page.locator("body[data-ready]").wait_for(timeout=90000)
    images = page.evaluate("""async () => {
      const {specimens} = await import('/shared/field-samples.js');
      const {createWorld} = await import('/game/world.js');
      const cv=document.createElement('canvas'),w=createWorld(cv,{bake:true});
      await w.ready;
      w.renderer.setPixelRatio(1);
      w.renderer.setSize(768,668,false);
      const result={};
      for (const [id,s] of Object.entries(specimens)) {
        const x=s.x,z=s.z-.91,y=s.height*.62,r=id==='oak'?2.35:1.97;
        const c=w.camera;
        Object.assign(c,{left:-r,right:r,top:r*668/768,bottom:-r*668/768});
        c.position.set(x+8,y+(s.x<0?24:13),z+16);
        c.lookAt(x,y,z);c.updateProjectionMatrix();
        w.render();
        result[id]=cv.toDataURL('image/webp',.92);
      }
      w.dispose();
      return result;
    }""")
    for name, image in images.items():
        (output / f"{name}.webp").write_bytes(base64.b64decode(image.split(",")[1]))
    browser.close()
