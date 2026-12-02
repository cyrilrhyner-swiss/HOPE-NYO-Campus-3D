"""Build the website edition, then check its cold load, cached simulations and rendered output."""

import argparse
from collections import Counter
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from build_web import SOURCE, build
from verify import ViewerHandler, choose_simulation


class AssetHandler(ViewerHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        self.server.requests[path] += 1
        super().do_GET()

    def end_headers(self):
        if self.path.startswith("/hope-logo/") and not self.path.endswith(".html"):
            self.send_header("Cache-Control", "public, max-age=3600")
        super().end_headers()


def transfers(requests, asset):
    return sum(count for path, count in requests.items() if path.startswith(f"/hope-logo/{asset}-"))


def expanded_reader(page, scene):
    iframe = page.locator("dialog iframe")
    iframe.wait_for(state="visible")
    reader = iframe.element_handle().content_frame()
    reader.wait_for_function("s => typeof renderer !== 'undefined' && renderer.ready && simulationMode === s", arg=scene)
    assert reader.evaluate("Boolean(gl)"), "Expected WebGL2 in the expanded reader"
    return reader


def check_header(browser, url, requests):
    context = browser.new_context(viewport={"width": 390, "height": 650}, has_touch=True, is_mobile=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(f"{url}/embed?host=1&lang=de")
    header = page.locator("iframe[data-hope-logo]").element_handle().content_frame()
    pause = header.get_by_role("button", name="Vorschau pausieren")
    pause.wait_for(state="visible")
    assert all(transfers(requests, name) == 0 for name in ("studio", "school", "campus")), dict(requests)
    pause.tap()
    header.wait_for_function("document.querySelector('video').paused")

    header.locator("#quick-air").tap()
    reader = expanded_reader(page, "air")
    assert transfers(requests, "school") == 1 and transfers(requests, "campus") == 0, dict(requests)
    choose_simulation(reader, "rain")
    reader.locator("#rain-tank-RT02").wait_for(state="visible")
    choose_simulation(reader, "energy")
    reader.wait_for_function("simulationMode === 'energy' && campusSceneVisible()")
    assert transfers(requests, "campus") == 1, dict(requests)

    page.locator("dialog > button").click()
    header.wait_for_function("document.activeElement.id === 'quick-air'")
    assert header.evaluate("document.querySelector('video').paused")
    header.get_by_role("button", name="Vorschau abspielen").tap()
    header.wait_for_function("!document.querySelector('video').paused")
    header.locator("#quick-rain").tap()
    expanded_reader(page, "rain").locator("#rain-tank-RT02").wait_for(state="visible")
    for name in ("studio", "school", "campus"):
        assert transfers(requests, name) == 1, (name, dict(requests))
    assert not errors, errors
    context.close()
    print("PASS lightweight animated header, pause/resume, focus and cached on-demand simulations")


def check_rendering(browser, url):
    context = browser.new_context(viewport={"width": 640, "height": 420}, reduced_motion="reduce")
    for scene in ("sun", "rain"):
        images = []
        for entry in ("offline.html", "hope-logo/viewer.html"):
            page = context.new_page()
            page.goto(f"{url}/{entry}?lang=de&simulation={scene}&quality=full")
            page.wait_for_function("s => typeof renderer !== 'undefined' && renderer.ready && simulationMode === s", arg=scene)
            if scene == "rain":
                page.locator("#rain-tank-RT02").wait_for(state="visible")
            # Both builds use the same camera and simulation instant in the same browser.
            image = page.evaluate("""() => {
                simulationTime = 3.8;
                queuedDraw(12000);
                gl.finish();
                if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL2 frame failed');
                return canvas.toDataURL();
            }""")
            assert len(image) > 5000, f"Empty {scene} frame in {entry}"
            images.append(image)
            page.close()
        assert images[0] == images[1], f"Packaged and standalone {scene} frames differ"
    context.close()
    print("PASS identical standalone and packaged WebGL2 daylight and campus rain frames")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to an existing Chromium executable")
    args = parser.parse_args()
    with TemporaryDirectory() as temporary, sync_playwright() as playwright:
        output = Path(temporary)
        build(output, "index.html")
        copyfile(SOURCE / "index.html", output / "offline.html")
        with ThreadingHTTPServer(("127.0.0.1", 0), partial(AssetHandler, directory=output)) as server:
            server.requests = Counter()
            Thread(target=server.serve_forever, daemon=True).start()
            url = f"http://127.0.0.1:{server.server_port}"
            browser = playwright.chromium.launch(
                executable_path=args.chromium,
                args=["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
            )
            try:
                check_header(browser, url, server.requests)
                check_rendering(browser, url)
            finally:
                browser.close()
                server.shutdown()


if __name__ == "__main__":
    main()
