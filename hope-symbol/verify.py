"""Run browser regressions against the standalone viewer using Python Playwright."""

import argparse
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright


FORCE_CANVAS = """{
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, ...options) {
    return type === 'webgl2' ? null : get.call(this, type, ...options);
  };
}"""


class ViewerHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        requested = urlsplit(self.path)
        if requested.path != "/embed":
            return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        query = parse_qs(requested.query)
        lang = query.get("lang", ["en"])[0]
        if lang not in ("de", "en", "fr", "es"):
            lang = "en"
        mode = "&amp;mode=explore" if query.get("mode") == ["explore"] else ""
        hosted = query.get("host") == ["1"]
        script = '<script src="/embed.js" defer></script>' if hosted else ""
        self.wfile.write(f"""<!doctype html><meta name="viewport" content="width=device-width">
{script}<body style="margin:0;background:#16221b;height:260vh">
<iframe title="HOPE" src="/index.html?lang={lang}{mode}" {'data-hope-logo' if hosted else ''}
sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
style="display:block;border:0;width:min(100%,324px);height:220px;margin:auto"></iframe>
</body>""".encode())

    def log_message(self, *_args):
        pass


def state(view):
    return view.evaluate("""() => ({
        time:simulationMode ? simulationTime : groupMotionTime,
        playing:isSpin, scene:simulationMode, sequence, windows:targetWindowOpening,
        yaw:renderer.targetYaw, pan:renderer.targetPanX, zoom:renderer.targetDist
    })""")


def ready(view):
    view.locator("#loader").wait_for(state="hidden")
    assert view.evaluate("renderer.ready")


def choose(view, option):
    view.locator("#viewMenuToggle").click()
    view.locator(f"#{option}").click()


def assert_running(before, after):
    assert after["playing"] and after["time"] > before["time"], (before, after)


def wait_for_motion(view, before):
    view.wait_for_function(
        "time => (simulationMode ? simulationTime : groupMotionTime) > time",
        arg=before["time"], timeout=8000,
    )
    after = state(view)
    assert_running(before, after)
    return after


def seek_compact_chapter(view, kind):
    slider = view.locator("#timeline")
    point = slider.evaluate("""(el, kind) => {
        const active=[];
        for(let t=0; t<introSeconds; t+=.05) if(introEffects(t)[kind]>=.65)active.push(t);
        if(!active.length) return null;
        const time=active[Math.floor(active.length/2)], rect=el.getBoundingClientRect();
        const padding=parseFloat(getComputedStyle(el).paddingLeft)+5.5;
        return {x:padding+(rect.width-2*padding)*time/Number(el.max),y:rect.height/2};
    }""",kind)
    assert point, f"No {kind} chapter in compact playback"
    slider.click(position=point)
    assert view.evaluate("k => simulationMode === null && simulationState()[k] > .6",kind)


def verify_desktop(browser, url, fallback):
    page = browser.new_page(viewport={"width": 640, "height": 420})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda event: errors.append(event.text) if event.type == "error" else None)
    if fallback:
        page.add_init_script(FORCE_CANVAS)
    page.goto(f"{url}/index.html?lang=en")
    ready(page)
    assert page.evaluate("!!gl") != fallback
    assert page.evaluate("canvas.toDataURL().length") > 5000
    assert page.locator("#timeline").get_attribute("max") == str(page.evaluate("introSeconds"))
    page.mouse.move(208, 148)
    page.mouse.down()
    before = state(page)
    page.mouse.move(320, 177, steps=12)
    after = wait_for_motion(page, before)
    assert after["yaw"] != before["yaw"]
    # Put a final move and release into one event turn to avoid the headless
    # renderer consuming the 120 ms release window between automation calls.
    release = page.evaluate("""() => {
      const point = {pointerId, pointerType:'mouse', clientX:lastX+12, clientY:lastY};
      canvas.dispatchEvent(new PointerEvent('pointermove', point));
      const yaw = renderer.targetYaw;
      canvas.dispatchEvent(new PointerEvent('pointerup', point));
      // Sample the first normal integration step inside the 3.5 s coast window.
      // On software GL, another browser process can delay the next RAF past it.
      const coast=coastUntil;
      advanceMotion(1/60,performance.now()+1000/60);
      return {yaw, coast, nextYaw:renderer.targetYaw};
    }""")
    page.mouse.up()
    assert release["coast"] and release["nextYaw"] != release["yaw"], release
    wait_for_motion(page, after)
    choose(page, "tour")
    assert page.locator("#timeline").get_attribute("max") == "42"

    for scene in ("air", "sun", "energy", "rain", "people"):
        choose(page, f"sim-{scene}")
        assert page.locator("#scene-note").is_visible()
        before = state(page)
        page.keyboard.down("Shift")
        page.mouse.move(250, 156)
        page.mouse.down()
        page.mouse.move(297, 178, steps=8)
        after = wait_for_motion(page, before)
        page.mouse.up()
        page.keyboard.up("Shift")
        assert after["scene"] == scene and before["pan"] != after["pan"]
        assert_running(before, after)
        page.mouse.wheel(0, -80)
        zoomed = wait_for_motion(page, after)
        assert zoomed["zoom"] < after["zoom"]
        assert_running(after, zoomed)

    # Replay both compact weather chapters from the real timeline while dragging.
    choose(page, "intro-mode")
    for kind in ("air", "rain"):
        seek_compact_chapter(page,kind)
        page.mouse.move(247, 171)
        page.mouse.down()
        before = state(page)
        # Sample inside the browser during the held drag. On fast fallback
        # frames the chapter can end before a subsequent automation round trip.
        page.evaluate("""k => {
            const start=groupMotionTime;
            window.weatherDuringDrag=null;
            function observe() {
                if(isSpin && renderer.dragging && groupMotionTime>start){
                    window.weatherDuringDrag={effect:simulationState()[k],time:groupMotionTime};
                }else requestAnimationFrame(observe);
            }
            requestAnimationFrame(observe);
        }""", kind)
        page.locator("#playback").press("Enter")
        page.mouse.move(266, 176, steps=2)
        observed = page.wait_for_function("weatherDuringDrag", timeout=10000).json_value()
        after = wait_for_motion(page, before)
        page.mouse.up()
        assert after["scene"] is None and after["yaw"] != before["yaw"]
        assert after["sequence"] == "compact" and observed["effect"] > .1, (kind, observed)
    choose(page, "sim-people")

    # Reverse the new camera move before arrival while the selected simulation runs.
    choose(page, "enter-room-0")
    page.wait_for_function("classroomJourney.progress > .05 && classroomJourney.direction === 1")
    entering = state(page)
    page.mouse.wheel(0, 85)
    zoomed = wait_for_motion(page, entering)
    assert zoomed["zoom"] > entering["zoom"] and zoomed["scene"] == entering["scene"]
    page.locator("#room-return").click()
    page.wait_for_function("!isClassroomActive()", timeout=45000)
    assert state(page)["playing"]

    choose(page, "sim-air")
    page.locator("#windows").click()
    assert state(page)["windows"] == 0
    page.locator("#playback").click()
    paused = state(page)
    page.mouse.move(267, 164)
    page.mouse.down()
    page.mouse.move(300, 185, steps=10)
    page.mouse.up()
    page.mouse.wheel(0, 80)
    page.locator("#webgl").focus()
    page.keyboard.press("ArrowLeft")
    moved = state(page)
    assert moved["time"] == paused["time"] and moved["yaw"] != paused["yaw"]
    page.keyboard.press("r")
    page.wait_for_timeout(200)
    recentred = state(page)
    assert not recentred["playing"] and recentred["scene"] == "air"
    assert recentred["time"] == paused["time"] and recentred["windows"] == 0
    assert abs(recentred["pan"]) < 0.001

    choose(page, "assembly")
    assert page.locator("#tierFocus").is_visible()
    page.locator("#tierFocus").click()
    assert page.locator("#tierFocus").get_attribute("data-focus") == "1"
    page.locator("#timeline").press("End")
    assert state(page)["time"] == 42
    page.locator("#timeline").press("Home")
    assert state(page)["time"] == 0
    choose(page, "intro-mode")
    assert page.locator("#timeline").get_attribute("max") == str(page.evaluate("introSeconds"))
    page.evaluate("""() => {
      holdAt(duration()-.15);
      document.querySelector('#playback').click();
    }""")
    page.wait_for_function("groupMotionTime < 1 && isSpin")
    assert not errors, errors
    if not fallback:
        assert page.evaluate("gl.getError()") == 0
    page.close()
    print("PASS", "Canvas 2D" if fallback else "WebGL2", flush=True)


def verify_touch(browser, url, fallback):
    context = browser.new_context(
        viewport={"width": 390, "height": 500}, device_scale_factor=2,
        is_mobile=True, has_touch=True,
    )
    if fallback:
        context.add_init_script(FORCE_CANVAS)
    page = context.new_page()
    page.goto(f"{url}/embed?mode=explore")
    frame = page.wait_for_selector("iframe").content_frame()
    ready(frame)
    assert frame.evaluate("!!gl") != fallback
    client = context.new_cdp_session(page)
    start = state(frame)
    for kind, points in (
        ("touchStart", [{"x": 139, "y": 106, "id": 3}, {"x": 238, "y": 109, "id": 4}]),
        ("touchMove", [{"x": 115, "y": 103, "id": 3}, {"x": 257, "y": 113, "id": 4}]),
        ("touchMove", [{"x": 98, "y": 100, "id": 3}, {"x": 274, "y": 116, "id": 4}]),
        ("touchEnd", []),
    ):
        client.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
        page.wait_for_timeout(140)
    pinched = state(frame)
    assert pinched["zoom"] < start["zoom"] and pinched["pan"] != start["pan"]
    wait_for_motion(frame, start)
    for kind, y in (("touchStart", 154), ("touchMove", 122), ("touchMove", 77),
                    ("touchMove", 28), ("touchEnd", 0)):
        points = [] if kind == "touchEnd" else [{"x": 195, "y": y, "id": 5}]
        client.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
        page.wait_for_timeout(95)
    assert page.evaluate("scrollY") > 35
    page.evaluate("scrollTo(0,550)")
    page.wait_for_timeout(350)
    hidden = state(frame)
    page.wait_for_timeout(330)
    assert state(frame)["time"] == hidden["time"]
    page.evaluate("scrollTo(0,0)")
    wait_for_motion(frame, hidden)
    context.close()
    print("PASS mobile pinch, embedded scroll and offscreen pause/resume",
          "Canvas 2D" if fallback else "WebGL2", flush=True)


def assert_mobile_controls(frame):
    metrics = frame.evaluate("""() => {
        const rect = id => document.getElementById(id).getBoundingClientRect();
        const views = rect('views'), range = rect('timeline'), play = rect('playback');
        return {
            left: views.left, right: play.right, viewport: innerWidth,
            rangeWidth: range.width, rangeHeight: range.height,
            clearanceLeft: range.left - views.right, clearanceRight: play.left - range.right,
            alignment: Math.abs(play.top - range.top), bottom: innerHeight - range.bottom,
        };
    }""")
    assert metrics["left"] >= 0 and metrics["right"] <= metrics["viewport"], metrics
    assert metrics["clearanceLeft"] >= 0 and metrics["clearanceRight"] >= 0, metrics
    assert metrics["rangeWidth"] >= 60 and metrics["rangeHeight"] >= 44, metrics
    assert metrics["alignment"] <= 1 and 0 <= metrics["bottom"] <= 8, metrics


def verify_mobile_layout(browser, url):
    for width in (280, 324):
        for lang in ("de", "en", "fr", "es"):
            page = browser.new_page(viewport={"width": width, "height": 220},
                                    is_mobile=True, has_touch=True, reduced_motion="reduce")
            page.goto(f"{url}/embed?mode=explore&lang={lang}")
            frame = page.wait_for_selector("iframe").content_frame()
            ready(frame)
            assert frame.locator("html").get_attribute("lang") == lang
            assert not state(frame)["playing"]
            assert_mobile_controls(frame)
            frame.locator("#viewMenuToggle").press("ArrowDown")
            assert frame.locator("#atlas").evaluate("(el) => el === document.activeElement")
            assert frame.locator("#viewMenu").evaluate(
                "(el) => el.scrollWidth <= el.clientWidth + 1"
            ), (width, lang)
            frame.locator("#atlas").press("Escape")
            assert not frame.locator("#viewMenu").is_visible()
            choose(frame, "sim-air")
            assert not state(frame)["playing"]
            for selector in ("#windows", "#timeline", "#playback", "#viewMenuToggle"):
                assert frame.locator(selector).is_visible(), (width, lang, selector)
            assert_mobile_controls(frame)
            frame.locator("#windows").click()
            assert_mobile_controls(frame)
            assert frame.locator("#viewMenuToggle").get_attribute("aria-label")
            choose(frame, "assembly")
            assert frame.locator("#tierFocus").is_visible()
            assert_mobile_controls(frame)
            frame.locator("#playback").click()
            now = state(frame)
            wait_for_motion(frame, now)
            if width == 324:
                choose(frame, "enter-room-1")
                back = frame.locator("#room-return")
                assert back.inner_text() == {
                    "de": "Zurück zum Buch", "en": "Back to book",
                    "fr": "Retour au livre", "es": "Volver al libro",
                }[lang]
                link = frame.locator("#classroom-campus-link")
                assert link.is_visible() and link.evaluate(
                    "a => new URL(a.href).searchParams.get('lang')"
                ) == lang
                back.press("Enter")
            page.close()
    print("PASS four languages at both mobile embed sizes", flush=True)


def tap_projected(page, selector):
    hotspot = page.locator(selector)
    hotspot.wait_for(state="visible")
    bounds = hotspot.bounding_box()
    assert bounds and bounds["width"] > 0 and bounds["height"] > 0, selector
    page.mouse.click(bounds["x"] + bounds["width"] / 2,
                     bounds["y"] + bounds["height"] / 2)


def frame_sample(page, width=32, height=24):
    # Read actual composited geometry. DOM overlays and camera metadata alone
    # cannot detect a blank fallback or an incorrectly clipped classroom.
    return page.evaluate("""async ([width, height]) => {
        // A control's DOM state changes before the next scheduled draw.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const thumb = document.createElement('canvas');
        thumb.width = width; thumb.height = height;
        const ctx = thumb.getContext('2d');
        ctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
        return Array.from(ctx.getImageData(0, 0, thumb.width, thumb.height).data);
    }""", [width, height])


def check_room_pixels(exterior, interior):
    pixels = len(exterior) // 4
    changed = visible = 0
    for i in range(0, len(exterior), 4):
        visible += interior[i + 3] > 120
        changed += sum(abs(exterior[i + j] - interior[i + j]) for j in range(4)) > 65
    assert visible > pixels * .30 and changed > pixels * .20, (changed, visible)


def verify_classrooms(browser, url, fallback):
    page = browser.new_page(viewport={"width": 640, "height": 420}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    if fallback:
        page.add_init_script(FORCE_CANVAS)
    page.goto(f"{url}/index.html?lang=en")
    ready(page)
    assert page.evaluate("!!gl") != fallback
    assert not state(page)["playing"]
    for room in range(3):
        page.locator("#room-portal-0").wait_for(state="visible")
        outside = frame_sample(page)
        tap_projected(page, f"#room-portal-{room}")
        page.wait_for_function(
            "room => classroomJourney.room === room && classroomJourney.progress === 1",
            arg=room,
        )
        page.locator("#room-board-0").wait_for(state="visible")
        check_room_pixels(outside, frame_sample(page))
        assert not state(page)["playing"], "Reduced-motion entry started playback"
        link = page.locator("#classroom-campus-link")
        assert link.is_visible()
        assert link.evaluate("""a => {
            const u = new URL(a.href);
            return u.protocol === 'https:' && u.hostname === 'hope-nyo-campus-3d.cyrilrhyner.chatgpt.site'
                && u.searchParams.get('lang') === 'en' && u.searchParams.get('view') === 'extension';
        }""")
        tap_projected(page, "#room-board-0")
        page.wait_for_function("classroomJourney.room === -1 && !isClassroomActive()")

    choose(page, "sim-rain")
    page.locator("#viewMenuToggle").press("Enter")
    page.locator("#enter-room-1").press("Enter")
    page.wait_for_function("classroomJourney.room === 1 && classroomJourney.progress === 1")
    page.locator("#playback").click()
    before = state(page)
    optics = page.evaluate("Array.from(renderer.view)")
    page.mouse.move(248, 183)
    page.mouse.down()
    page.mouse.move(294, 179, steps=5)
    after = wait_for_motion(page, before)
    assert after["yaw"] != before["yaw"]
    page.mouse.up()
    page.wait_for_function(
        "view => renderer.view.some((n, i) => Math.abs(n - view[i]) > .0001)", arg=optics,
    )
    page.keyboard.down("Shift")
    page.mouse.down()
    page.mouse.move(320, 198, steps=5)
    after_pan = wait_for_motion(page, after)
    page.mouse.up()
    page.keyboard.up("Shift")
    assert after_pan["pan"] != after["pan"]
    page.mouse.wheel(0, -110)
    after_zoom = wait_for_motion(page, after_pan)
    assert after_zoom["zoom"] < after_pan["zoom"]
    assert after_zoom["scene"] == "rain" and page.evaluate("classroomJourney.room === 1")
    page.locator("#room-return").press("Enter")
    page.wait_for_function("!isClassroomActive()")
    assert state(page)["scene"] == "rain" and state(page)["playing"]
    assert not errors, errors
    page.close()
    print("PASS real classroom entry, board return, campus view and live gestures",
          "Canvas 2D" if fallback else "WebGL2", flush=True)


def choose_simulation(view, name):
    view.locator("#simulation-toggle").click()
    assert view.locator("#simulation-list").is_visible()
    for option in ("sun", "air", "rain", "energy", "people"):
        assert view.locator(f"#select-{option}").is_visible()
    view.locator(f"#select-{name}").click()


def verify_rooflight(page):
    # Subtract matched frames at each instant. Ordinary sun/shadow changes
    # cannot satisfy the test because only transmission through the panes varies.
    samples = page.evaluate("""() => {
        const thumb = document.createElement('canvas');
        thumb.width = 144; thumb.height = 96;
        const ctx = thumb.getContext('2d', {willReadFrequently:true});
        function frame() {
            queuedDraw(performance.now());
            ctx.clearRect(0, 0, thumb.width, thumb.height);
            ctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
            return ctx.getImageData(0, 0, thumb.width, thumb.height).data;
        }
        const original = rooflightDaylight;
        return [2.1, 3.35].map(t => {
            simulationTime = t;
            let base;
            try {
                rooflightDaylight = (...args) => [...original(...args).slice(0,3), 0];
                base = frame();
            } finally { rooflightDaylight = original; }
            const lit = frame();
            let desk=0, floor=0, count=0, sumX=0;
            for (let y=44; y<94; y++) for (let x=3; x<142; x++) {
                const i=4*(y*144+x), r=base[i], g=base[i+1], b=base[i+2];
                if (base[i+3]<245 || lit[i]-r<5 || lit[i]-r+lit[i+1]-g<12) continue;
                // The lower image contains warm timber desks and the pale floor.
                if (r>1.20*g && g>1.25*b) desk++;
                else if (r>65 && g>65 && b>45 && r<=1.22*g && g>.97*b) floor++;
                count++; sumX+=x;
            }
            return {desk, floor, x:sumX/Math.max(count,1)};
        });
    }""")
    assert all(sample["desk"] >= 40 and sample["floor"] >= 10 for sample in samples), samples
    assert samples[0]["x"] - samples[1]["x"] > 10, samples


def effect_pixels(view, effect):
    """Compare composited pixels with and without a single effect at equal time."""
    return view.evaluate("""effect => {
        const thumb = document.createElement('canvas');
        thumb.width=168; thumb.height=112;
        const ctx=thumb.getContext('2d', {willReadFrequently:true});
        function frame() {
            queuedDraw(performance.now());
            ctx.clearRect(0,0,168,112);
            ctx.drawImage(canvas,0,0,168,112);
            return ctx.getImageData(0,0,168,112).data;
        }
        const original=window[effect];
        if(typeof original!=='function') throw Error(effect);
        let base;
        try {
            window[effect]=()=>{};
            base=frame();
        } finally {window[effect]=original;}
        const active=frame(); let count=0;
        for(let i=0; i<active.length; i+=4){
            const delta=Math.abs(active[i]-base[i])+Math.abs(active[i+1]-base[i+1])
                +Math.abs(active[i+2]-base[i+2]);
            if(delta>18)count++;
        }
        return count;
    }""", effect)


def verify_compact_weather(view):
    # Seek the real compact playhead at the midpoint of each weather chapter.
    assert view.evaluate("""() => sequence === 'compact' && simulationMode === null &&
        !campusSceneVisible() && (!renderer.parts || renderer.parts.every(p=>
            !/^Rainwater (ribbed tank|sight window|pad|roof gutters)$/i.test(p.name)))""")
    for kind,effect in (("air","appendAirflow"),("rain","appendRain")):
        seek_compact_chapter(view,kind)
        changed = effect_pixels(view,effect)
        assert changed >= 12, (kind, changed)


def verify_simulations_link(page, view, touch=False):
    # Intercept only the destination response. Chromium still has to open an
    # actual new tab using the keyboard or touch in the sandboxed iframe.
    origin = "https://hope-nyo-campus-3d.cyrilrhyner.chatgpt.site/"
    ctx = page.context
    lang = view.locator("html").get_attribute("lang")
    pattern = origin+"**"
    def accepted(route):
        route.fulfill(status=200, content_type="text/html", body="Campus navigation test")
    ctx.route(pattern, accepted)
    try:
        toggle = view.locator("#simulation-toggle")
        link = view.locator("#simulation-campus-link")
        if touch:
            toggle.tap()
        else:
            toggle.press("ArrowDown")
            view.locator("#select-rain").press("End")
            assert link.evaluate("a=>a===document.activeElement")
        with ctx.expect_page() as new_tab:
            if touch:
                link.tap()
            else:
                link.press("Enter")
        tab = new_tab.value
        tab.wait_for_url(origin+"**")
        query = parse_qs(urlsplit(tab.url).query)
        assert query.get("lang")==[lang] and query.get("view")==["extension"]
        assert query.get("simulations")==["1"]
        tab.close()
    finally:
        ctx.unroute(pattern, accepted)


def verify_campus_pv(page):
    # The campus mesh IDs and plan bounds are registered on existing Block B.
    # No PV geometry belongs to the proposed three-classroom school's GLB.
    assert page.evaluate("""() => readStudioParts(MODEL_BLOCK).every(part =>
        !/solar|photovoltaic|(?:^|-)PV(?:-|$)/i.test(part.name))""")
    assert page.evaluate("""() => {
        for(let t=0; t<introSeconds; t+=.25) if(introEffects(t).energy > .001) return false;
        for(let t=0; t<tourSeconds; t+=.25) if(simulationTour(t).energy > .001) return false;
        const marks=[];
        appendCampusSolar({line:(...p)=>marks.push(p),dot:(...p)=>marks.push(p)}, {energy:1,energyTime:1.3});
        return marks.length===0;
    }""")
    choose_simulation(page, "energy")
    frame_sample(page)
    assert effect_pixels(page,"appendCampusSolar") >= 4
    assert page.evaluate("""() => {
        const lines=[], groups=[];
        appendCampusSolar({line:(a,b,c,alpha,w,g)=>{lines.push([a,b]);groups.push(g);},
                           dot:(p,c,a,r,g)=>groups.push(g)}, {...simulationState(),energyTime:1.3});
        if (!groups.length || groups.some(g=>g!=='campus')) return false;
        for(let row=0;row<2;row++) for(let col=0;col<4;col++){
            const x=16.10+2.36*row, z=20+1.19*col+(col>=2?.17:0);
            // Each visible sweep traverses a pane in the verified two-by-four array.
            const near=campusPoint(x,4.3,z), far=campusPoint(x+2.24,4.3,z+1.12);
            const mesh=campusParts().find(p=>p.name===`EX-B-SOLAR-PV-${row+1}-${col+1}-MODULE`);
            if(!mesh || [0,2].some(i=>Math.abs(mesh.center[i]-(near[i]+far[i])/2)>.005))return false;
            const inPane=p=>[0,2].every(i=>
                p[i]>=Math.min(near[i],far[i])-.001 && p[i]<=Math.max(near[i],far[i])+.001);
            if(!lines.some(pair=>pair.every(inPane)))return false;
        }
        return true;
    }""")


def verify_campus_rain(page):
    assert page.evaluate("campusRainVisible()")
    expected_tanks = {
        "RT01": [18.141396, 4.77],   # Block B office and entrance
        "RT02": [50.783709, 3.70],   # former kitchen and storage
        "RT03": [55.733709, 39.90],  # Block A office at the garden end
    }
    tanks = page.evaluate("""() => Object.fromEntries(
        campusWaterData.tanks.map(t=>[t.id,[t.x,t.z]]))""")
    assert set(tanks) == set(expected_tanks), tanks
    assert page.evaluate("""sites => {
        const shells=campusParts().filter(part=>part.name.includes('FAST-MOULDED-TANK'));
        if(shells.length!==Object.keys(sites).length)return false;
        return Object.entries(sites).every(([id,[x,z]])=>{
            const mesh=shells.find(p=>p.name===`HOPE-PHOTO-${id}-FAST-MOULDED-TANK`);
            const center=campusPoint(x,0,z);
            return mesh && [0,2].every(i=>Math.abs(mesh.center[i]-center[i])<.005);
        });
    }""",expected_tanks)
    for tank, site in expected_tanks.items():
        assert all(abs(v-e)<.002 for v,e in zip(tanks[tank],site)), (tank,tanks[tank])
    routes = page.evaluate("""() => campusWaterData.routes.map(r=>({
        id:r.id, tank:r.tank, kind:r.kind, end:r.points.at(-1)
    }))""")
    proposed = {r["id"]:r for r in routes if r["kind"]=="proposal"}
    assert {k:v["tank"] for k,v in proposed.items()} == {
        "A-main-candidate":"RT02", "A-veranda-candidate":"RT01",
    }, proposed
    for route in proposed.values():
        end = route["end"]
        x,z = expected_tanks[route["tank"]]
        assert (end[0]-x)**2 + (end[2]-z)**2 < 1.21, route
    sources = {r["id"]:r["tank"] for r in routes if r["kind"]=="existing"}
    assert sources["EX-B-RAIN-GUTTERS"] == "RT01"
    assert sources["V17-RT02-ANNEX-ROOF-COLLECTOR"] == "RT02"
    assert sources["V50-RT03-ROOF-TO-TANK-COLLECTOR"] == "RT03"
    labels = [page.locator(f"#rain-tank-{tank}") for tank in expected_tanks]
    for label in labels:
        label.wait_for(state="visible")
    overview = frame_sample(page)
    assert effect_pixels(page,"appendCampusRain") >= 25
    for i,tank in enumerate(expected_tanks):
        # Use keyboard on the office tank and a pointer on the other two.
        if i==0:
            labels[i].press("Enter")
        else:
            labels[i].click()
        page.wait_for_function("id => campusFocus === id",arg=tank)
        detail = page.locator("#rain-detail")
        detail.wait_for(state="visible")
        assert tank in detail.inner_text().replace("-","").replace("‑","")
        focused = frame_sample(page)
        assert sum(abs(a-b) for a,b in zip(overview,focused)) > 2000, tank
        readings = []
        for clock in (.4, 8):
            expected = page.evaluate("""([id,t])=>{
                simulationTime=t;queuedDraw(performance.now());
                return 100*campusTankFill(campusWaterData.tanks.find(s=>s.id===id),t);
            }""",[tank,clock])
            shown = detail.locator(".water-bar i").evaluate("i=>parseFloat(i.style.width)")
            assert abs(shown-expected)<.02 and 0<=shown<=100, (tank,shown,expected)
            readings.append(shown)
        assert readings[1] > readings[0], (tank, readings)
        page.locator("#rain-overview").click()
        page.wait_for_function("!campusFocus")


def verify_science(browser, url, fallback):
    page = browser.new_page(viewport={"width": 600, "height": 400}, reduced_motion="reduce")
    if fallback:
        page.add_init_script(FORCE_CANVAS)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(f"{url}/index.html?lang=en&quality=full")
    ready(page)
    assert page.evaluate("!!gl") != fallback
    assert page.locator("#quick-air").is_visible() and page.locator("#quick-rain").is_visible()
    verify_compact_weather(page)
    page.locator("#quick-air").press("Enter")
    page.wait_for_function("simulationMode === 'air'")
    choose(page, "intro-mode")
    page.locator("#quick-rain").click()
    page.wait_for_function("campusRainVisible()")
    choose(page, "intro-mode")
    verify_simulations_link(page, page)
    verify_campus_pv(page)
    choose_simulation(page, "sun")
    cutaway = page.locator("#sun-roof-view")
    assert cutaway.get_attribute("aria-pressed") == "true"
    section = frame_sample(page)
    cutaway.click()
    page.wait_for_function("sunSectionAmount() === 0")
    assert sum(abs(a-b) for a, b in zip(section, frame_sample(page))) > 800
    cutaway.click()
    for room in range(3):
        choose(page, f"enter-room-{room}")
        page.wait_for_function("classroomJourney.progress === 1")
        cutaway.wait_for(state="visible")
        if page.evaluate("sunRoomView"):
            cutaway.click()
        verify_rooflight(page)
        desk_view = frame_sample(page)
        cutaway.click()
        page.wait_for_function("sunRoomView")
        assert sum(abs(a-b) for a, b in zip(desk_view, frame_sample(page))) > 800
        page.locator("#room-return").click()

    choose(page, "enter-room-1")
    choose_simulation(page, "air")
    assert page.evaluate("classroomJourney.room === 1 && simulationMode === 'air'")
    def flow_lines():
        return page.evaluate("""() => {
            let count=0;
            appendAirflow({dot:()=>{},line:(a,b,c,strength)=>{if(strength>.01) count++;}},
                          {...simulationState(),time:1.2,airTime:1.2});
            return count;
        }""")

    opened = frame_sample(page)
    flows = {(1, 1): flow_lines()}
    for selector, window, door in (
        ("#windows", 0, 1), ("#air-doors", 0, 0), ("#windows", 1, 0),
    ):
        page.locator(selector).click()
        page.wait_for_function(
            "v => simulationState().windows === v[0] && simulationState().doors === v[1]",
            arg=[window, door],
        )
        assert page.evaluate("classroomJourney.room === 1")
        flows[window, door] = flow_lines()
        if window == door == 0:
            # Record actual emitted strokes, including the remaining permanent
            # ventilation paths, at two phases of the same paused close-up.
            moving_vents = page.evaluate("""() => {
                function flow(t) {
                    const dots=[], lines=[];
                    appendAirflow({dot:(p,c,a)=>{if(a>.05)dots.push(p)},
                                   line:(a,b,c,alpha)=>{if(alpha>.05)lines.push(b)}},
                                  {...simulationState(), time:t, airTime:t});
                    return {dots,lines};
                }
                const a=flow(1.2), b=flow(2.9);
                return a.lines.length > 0 && b.lines.length > 0 &&
                    JSON.stringify(a)!==JSON.stringify(b);
            }""")
            assert moving_vents
        closed = frame_sample(page)
        assert sum(abs(a-b) for a, b in zip(opened, closed)) > 80, selector
        opened = closed
    for state_pair in ((1, 0), (0, 1)):
        assert flows[1, 1] > flows[state_pair] > flows[0, 0] > 0, flows
    choose_simulation(page, "rain")
    page.wait_for_function("simulationMode === 'rain' && !isClassroomActive()")
    verify_campus_rain(page)
    assert not errors, errors
    page.close()
    print("PASS projected rooflight, classroom ventilation and roof drainage",
          "Canvas 2D" if fallback else "WebGL2", flush=True)


def verify_small_header(browser, url):
    # The header fits a 324×220 slot; registered hosts open a larger reader.
    ctx = browser.new_context(viewport={"width": 390, "height": 680}, device_scale_factor=1,
                              is_mobile=True, has_touch=True, reduced_motion="reduce")
    page = ctx.new_page()
    page.goto(f"{url}/embed?host=1")
    frame = page.locator("iframe[data-hope-logo]").element_handle().content_frame()
    ready(frame)
    poster = frame.locator("#open-classroom-film")
    assert poster.is_visible()
    assert frame.evaluate("!isClassroomActive() && document.documentElement.classList.contains('phone-logo-poster')")
    assert sum(a > 120 for a in frame_sample(frame)[3::4]) > 70
    poster.tap()
    dialog = page.locator("dialog[data-hope-logo-dialog]")
    dialog.wait_for(state="visible")
    expanded = page.locator("#hope-logo-expanded").element_handle().content_frame()
    ready(expanded)
    expanded.wait_for_function("classroomJourney.room === 0 && classroomJourney.progress === 1")
    assert expanded.evaluate("innerWidth > 324 && innerHeight > 220")
    assert not state(expanded)["playing"]
    check_room_pixels(frame_sample(frame), frame_sample(expanded))
    expanded.locator("#playback").tap()
    before = state(expanded)
    canvas_bounds = expanded.locator("#webgl").bounding_box()
    x = canvas_bounds["x"] + canvas_bounds["width"] / 2
    y = canvas_bounds["y"] + canvas_bounds["height"] / 2
    client = ctx.new_cdp_session(page)
    for kind, dx in (("touchStart", 34), ("touchMove", 51), ("touchMove", 67), ("touchEnd", 0)):
        points = [] if not dx else [
            {"x": x-dx, "y": y, "id": 2}, {"x": x+dx+7, "y": y+3, "id": 3},
        ]
        client.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
    after = wait_for_motion(expanded, before)
    assert after["zoom"] < before["zoom"] and expanded.evaluate("classroomJourney.room === 0")
    page.keyboard.press("Escape")
    dialog.wait_for(state="hidden")
    assert poster.is_visible()
    frame.locator("#simulation-toggle").tap()
    choices = frame.locator("#simulation-list")
    assert choices.is_visible()
    for option in ("sun", "air", "rain", "energy", "people"):
        assert choices.locator(f"#select-{option}").is_visible()
    frame.locator("#simulation-toggle").tap()
    frame.locator("#quick-air").tap()
    dialog.wait_for(state="visible")
    air = page.locator("#hope-logo-expanded").element_handle().content_frame()
    ready(air)
    air.wait_for_function("simulationMode === 'air'")
    verify_simulations_link(page, air, touch=True)
    air.locator("#windows").tap()
    air.locator("#air-doors").tap()
    air.wait_for_function("simulationState().windows === 0 && simulationState().doors === 0")
    air.locator("#playback").tap()
    wait_for_motion(air, state(air))
    page.keyboard.press("Escape")
    dialog.wait_for(state="hidden")
    frame.locator("#quick-rain").tap()
    dialog.wait_for(state="visible")
    rain = page.locator("#hope-logo-expanded").element_handle().content_frame()
    ready(rain)
    rain.wait_for_function("campusRainVisible()")
    for tank in ("RT01", "RT02", "RT03"):
        pin = rain.locator(f"#rain-tank-{tank}")
        pin.wait_for(state="visible")
        pin.tap()
        rain.wait_for_function("tank=>campusFocus===tank",arg=tank)
        rain.locator("#rain-overview").tap()
    ctx.close()

    # A restrictive third-party sandbox has no host listener. Its poster still
    # starts the same journey inside its own frame, including the animated exit.
    page = browser.new_page(viewport={"width": 390, "height": 680}, is_mobile=True, has_touch=True)
    page.goto(f"{url}/embed")
    frame = page.locator("iframe").element_handle().content_frame()
    ready(frame)
    frame.locator("#open-classroom-film").tap()
    frame.wait_for_function("isClassroomActive() && classroomJourney.progress > .1")
    frame.wait_for_function("classroomJourney.room === -1 && !isClassroomActive()", timeout=45000)
    verify_compact_weather(frame)
    page.close()
    print("PASS full-book phone header, expanded reader, in-room pinch and sandbox fallback", flush=True)


def verify_portrait_zoom(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            is_mobile=True, has_touch=True, reduced_motion="reduce")
    page.goto(f"{url}/index.html?mode=explore")
    ready(page)
    opaque_pixels = page.evaluate("""async () => {
      jumpChapter(7.75);
      renderer.dist = renderer.targetDist = zoomLimit(Infinity);
      wakeScene();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const pixels = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let opaque = 0;
      for (let i=3; i<pixels.length; i+=4) if (pixels[i] === 255) opaque++;
      return opaque;
    }""")
    assert opaque_pixels > 2000, opaque_pixels
    page.close()
    print("PASS portrait assembly at maximum zoom-out", flush=True)


def verify_visibility(browser, url):
    page = browser.new_page(viewport={"width": 324, "height": 220})
    page.goto(f"{url}/index.html?lang=en&mode=explore")
    ready(page)
    assert page.locator("#timeline").get_attribute("max") == "42"
    page.evaluate("""() => {
      window.testHidden = true;
      Object.defineProperty(document,'hidden',{get:() => window.testHidden});
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    time = state(page)["time"]
    page.wait_for_timeout(400)
    assert state(page)["time"] == time
    first_frame = page.evaluate("""() => {
      window.testHidden=false;
      document.dispatchEvent(new Event('visibilitychange'));
      return new Promise(resolve => requestAnimationFrame(() => resolve(groupMotionTime)));
    }""")
    assert first_frame == time, (time, first_frame)
    page.wait_for_function("before => groupMotionTime > before", arg=time)
    for mode in ("compact", "explore"):
        page.evaluate("""mode => {
          playSequence(mode);
          holdAt(duration()-.15);
          document.querySelector('#playback').click();
        }""", mode)
        page.wait_for_function("groupMotionTime < 1 && isSpin")
    page.close()
    print("PASS visibility event and both loop seams", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Optional path to a Chromium executable")
    args = parser.parse_args()
    handler = partial(ViewerHandler, directory=Path(__file__).resolve().parent)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}"
        browser = playwright.chromium.launch(executable_path=args.chromium, args=[
            "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"
        ])
        try:
            verify_desktop(browser, url, fallback=False)
            verify_desktop(browser, url, fallback=True)
            verify_classrooms(browser, url, fallback=False)
            verify_classrooms(browser, url, fallback=True)
            verify_science(browser, url, fallback=False)
            verify_science(browser, url, fallback=True)
            verify_touch(browser, url, fallback=False)
            verify_touch(browser, url, fallback=True)
            verify_mobile_layout(browser, url)
            verify_small_header(browser, url)
            verify_portrait_zoom(browser, url)
            verify_visibility(browser, url)
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
