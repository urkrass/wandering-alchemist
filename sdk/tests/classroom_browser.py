"""Independent published-module and starter tests. Run from the repository root.

Requires Python Playwright and Chromium; override the browser with CHROMIUM_PATH.
"""
from contextlib import ExitStack
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import re
import secrets
import shutil
import socket
import subprocess
import tempfile
import threading
import time
from urllib.request import Request, urlopen
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def get_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_server(endpoint, proc):
    for _ in range(90):
        if proc.poll() is not None:
            raise RuntimeError("The local classroom server exited")
        try:
            with urlopen(endpoint + "/health", timeout=.5) as reply:
                if json.load(reply)["ok"]:
                    return
        except OSError:
            time.sleep(.1)
    raise RuntimeError("Local classroom server failed to start")


def main():
    with ExitStack() as stack:
        directory = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        port = get_port()
        endpoint = f"http://127.0.0.1:{port}"
        secret = secrets.token_urlsafe(40)
        for sub in ["sdk", "examples", "docs"]:
            (directory / sub).symlink_to(ROOT / sub, target_is_directory=True)
        (directory / "runtime-config.js").write_text("window.ALCHEMIST_CONFIG=" + json.dumps({"endpoint": endpoint}))
        http = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=directory))
        threading.Thread(target=http.serve_forever, daemon=True).start()
        stack.callback(http.server_close)
        stack.callback(http.shutdown)
        origin = f"http://127.0.0.1:{http.server_port}"
        srv = subprocess.Popen(["node", "index.js"], cwd=ROOT / "server", env={
            **os.environ, "PORT": str(port), "TEACHER_SECRET": secret, "ALLOWED_ORIGINS": origin,
        })
        def stop():
            srv.terminate()
            try:
                srv.wait(timeout=4)
            except subprocess.TimeoutExpired:
                srv.kill()
                srv.wait()
        stack.callback(stop)
        wait_server(endpoint, srv)
        request = Request(endpoint+"/api/teacher/access", data=b'{"open":true}', headers={
            "Content-Type": "application/json", "Authorization": "Bearer "+secret,
        })
        with urlopen(request) as response:
            key = json.load(response)["gate"]["accessCode"]
        driver = stack.enter_context(sync_playwright())
        browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or shutil.which("chromium"),
            args=["--no-sandbox", "--disable-dev-shm-usage"], headless=True)
        stack.callback(browser.close)
        host_context, peer_context = browser.new_context(viewport={"width":1280,"height":960}), browser.new_context()
        host, peer = host_context.new_page(), peer_context.new_page()
        errors = []
        for page in [host, peer]:
            page.on("pageerror", lambda err: errors.append(str(err)))
        def enter(page, path):
            page.goto(origin + path)
        def pair(path):
            enter(host, path)
            enter(peer, path)
            host.get_by_label("Class key").fill(key)
            host.get_by_role("button",name="Open a room").click()
            expect(host.locator(".room-identity")).to_have_text(re.compile(r"Room ([A-Z2-9]{6})"))
            code = host.locator(".room-identity").inner_text().split()[1]
            peer.get_by_label("Invitation").fill(code)
            peer.get_by_role("button", name="Join room").click()
            expect(host.locator(".room-identity")).to_contain_text("2/4")
            expect(peer.locator(".room-identity")).to_contain_text("2/4")
            return code
        def leave_both():
            for page in [peer,host]:
                page.get_by_role("button", name="Leave room").click()
                expect(page.get_by_label("Class key")).to_be_visible()
        # Use the same student browser and an independent teacher tab as in class.
        teacher = browser.new_page(viewport={"width": 390, "height": 844})
        teacher.goto(endpoint + "/teacher")
        teacher.get_by_label("Teacher key").fill(secret)
        teacher.get_by_role("button", name="Sign in").click()
        expect(teacher.locator("#gate-state")).to_have_text("Open")
        teacher.get_by_role("button", name="Pause entry").click()
        expect(teacher.locator("#gate-state")).to_have_text("Paused")
        expect(teacher.locator("#pause")).to_be_disabled()
        expect(teacher.locator("#empty")).to_be_visible()
        expect(teacher.locator("#class-code")).to_be_empty()
        teacher.evaluate("document.fonts.ready")
        assert teacher.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if dest := os.getenv("TEACHER_SCREENSHOT"):
            teacher.set_viewport_size({"width": 1120, "height": 760})
            teacher.screenshot(path=dest)
        teacher.get_by_role("button", name="Open class").click()
        expect(teacher.locator("#gate-state")).to_have_text("Open")
        key = teacher.locator("#class-code").inner_text()
        teacher.get_by_role("button", name="Sign out").click()
        expect(teacher.get_by_label("Teacher key")).to_be_visible()
        teacher.close()
        host.set_viewport_size({"width": 390, "height": 844})
        enter(host, "/examples/guide.html")
        expect(host.get_by_role("heading", name="From one player to two")).to_be_visible()
        host.get_by_role("button", name="Copy prompt").click()
        expect(host.locator("#result")).to_contain_text(re.compile("Copied|selected"))
        assert host.evaluate("document.documentElement.scrollWidth <= innerWidth")
        enter(host, "/examples/tide-house/")
        expect(host.get_by_role("button", name="Ring the signal bell")).to_be_enabled()
        assert host.evaluate("document.documentElement.scrollWidth <= innerWidth")
        host.set_viewport_size({"width": 1280, "height": 960})
        host.evaluate("document.fonts.ready")
        if dest:=os.getenv("CLASSROOM_SCREENSHOT"):
            host.screenshot(path=dest, full_page=True)
        host.locator("#signal").click()
        host.locator("#shine").click()
        expect(host.locator("#feedback")).to_contain_text("Check both dials")
        host.locator("#bearing").select_option(index=2)
        host.locator("#shine").click()
        expect(host.locator("#vessel")).to_have_text("The Larkspur")
        host.locator("#restart").click()
        expect(host.locator("#progress")).to_have_text("0 of 3 home")
        code=pair("/examples/tide-house/")
        expect(host.locator("#shine")).to_be_disabled()
        expect(peer.locator("#signal")).to_be_disabled()
        for leg,(angle,focus) in enumerate([(2,0),(0,2),(1,1)]):
            host.locator("#signal").click()
            expect(peer.locator("#chart")).to_contain_text("Bell received")
            peer.locator("#bearing").select_option(index=angle)
            peer.locator("#focus").select_option(index=focus)
            peer.locator("#shine").click()
            for page in [host,peer]:
                expect(page.locator("#progress")).to_have_text(f"{leg+1} of 3 home")
            if leg==0:
                peer.reload()
                expect(peer.locator(".room-identity")).to_contain_text(code,timeout=12000)
                expect(peer.locator(".room-identity")).to_contain_text("Juniper Hare")
                expect(peer.locator("#progress")).to_have_text("1 of 3 home")
        expect(host.locator("#feedback")).to_contain_text("All hands home")
        host.locator("#restart").click()
        expect(peer.locator("#progress")).to_have_text("0 of 3 home")
        leave_both()
        for template in ["exploration","puzzle","turns","scores","sandbox"]:
            pair("/examples/templates/?kind="+template)
            if template=="exploration":
                host.get_by_role("button",name="Claim survey marker").click()
                expect(peer.locator("#read")).to_contain_text("Marker claimed")
                host.locator("canvas").focus();host.keyboard.press("ArrowRight")
                expect(peer.locator("canvas")).to_have_attribute("aria-label", re.compile(r"Copper Finch at 5, 0"))
            if template=="puzzle":
                host.get_by_role("button",name="North sluice").click()
                peer.get_by_role("button",name="South sluice").click()
                expect(host.locator("#read")).to_contain_text("Both sluices are open")
            if template=="turns":
                host.get_by_role("button",name="Plot 1",exact=True).click()
                host.get_by_role("button",name="Pass seed bag").click()
                expect(peer.get_by_role("button",name="Plot 2",exact=True)).to_be_enabled()
                peer.get_by_role("button",name="Plot 2",exact=True).click()
                expect(host.locator(".bed button").nth(1)).to_have_text("Juniper Hare")
            if template=="scores":
                host.get_by_role("button",name="Ring! Tap the buoy").click()
                expect(peer.locator("#read")).to_contain_text("Copper Finch · 1")
            if template=="sandbox":
                host.get_by_role("button",name="high tide").click()
                expect(peer.locator("#read")).to_have_text("The basin is at high tide.")
            leave_both()
        # Exercise the distributed module in two separate browser storage partitions.
        init_rpg = """async endpoint => {
          const { Classroom } = await import('/sdk/v1/classroom.js');
          window.wardrobeSchool = new Classroom({endpoint, game:'wandering-alchemist', template:'rpg'});
        }"""
        for page in (host,peer):
            enter(page,"/examples/tide-house/")
            page.evaluate(init_rpg,endpoint)
        invite=host.evaluate("async key => {window.rpg = await wardrobeSchool.create(key); return rpg.code}",key)
        peer.evaluate("async code => {window.rpg = await wardrobeSchool.join(code)}",invite)
        host.wait_for_function("rpg.state?.players[rpg.id]?.appearance")
        outfit={"character":"boatwright","coat":"lichen","hat":"bare","kit":"roll"}
        host_id=host.evaluate("rpg.id")
        assert host.evaluate("look => rpg.setAppearance(look)",outfit)
        peer.wait_for_function("id => rpg.state?.players[id]?.appearance.kit === 'roll'",arg=host_id)
        assert peer.evaluate("id => rpg.state.players[id].appearance",host_id)==outfit
        assert not host.evaluate("rpg.setAppearance({character:'wayfarer'})")
        host.reload()
        host.evaluate(init_rpg,endpoint)
        host.evaluate("async () => {window.rpg=await wardrobeSchool.resume()}")
        host.wait_for_function("rpg?.state?.players[rpg.id]?.appearance.kit === 'roll'")
        assert host.evaluate("rpg.id")==host_id
        assert host.evaluate("rpg.state.players[rpg.id].appearance")==outfit
        host.evaluate("rpg.leave()")
        peer.evaluate("rpg.leave()")
        assert not errors,errors
        print("PASS · Tide House solo and co-op, host reset, five classroom templates, RPG wardrobe broadcast and restored appearance after reload, explicit leave, no page errors.")

if __name__=="__main__":
    main()
