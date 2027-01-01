import warnings, sys, re, json, base64, os, tempfile, time, random, subprocess, shutil
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
warnings.filterwarnings("ignore")

from camoufox import Camoufox

REQ_RE = re.compile(r"googleadservices\.com/pagead/(aclk|conversion|set_partitioned_cookie)|/aclk\?|doubleclick\.net/ccm/collect|pagead/conversion", re.I)

def emit_log(msg):
    print("GAB_LOG:" + str(msg), flush=True)

def emit_result(obj):
    print("GAB_RESULT:" + json.dumps(obj), flush=True)

def trim_video_blank(path):
    try:
        import av
        import numpy as np
        start = None
        container = av.open(path)
        try:
            for frame in container.decode(video=0):
                arr = frame.to_ndarray(format="rgb24")
                small = arr[::24, ::24]
                std = float(small.std())
                colors = len(np.unique(small.reshape(-1, 3), axis=0))
                if std > 4.0 or colors > 12:
                    start = float(frame.time or 0.0)
                    break
        finally:
            container.close()
        if start is None:
            return
        trim = max(0.0, start - 0.35)
        if trim < 0.5:
            return
        runtime_dir = os.environ.get("GAB_CAMOUFOX_RUNTIME") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "runtime")
        ffmpeg = os.path.join(runtime_dir, "ms-playwright", "ffmpeg-1011", "ffmpeg-win64.exe")
        if not os.path.isfile(ffmpeg):
            ffmpeg = shutil.which("ffmpeg") or ""
        if not ffmpeg:
            return
        tmp = path + ".trim.webm"
        subprocess.run([ffmpeg, "-y", "-i", path, "-ss", f"{trim:.2f}", "-c", "copy", tmp], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=180)
        if os.path.isfile(tmp) and os.path.getsize(tmp) > 1000:
            check = av.open(tmp)
            try:
                next(check.decode(video=0))
            finally:
                check.close()
            os.replace(tmp, path)
            emit_log(f"Video trimmed: removed {trim:.1f}s blank intro ({os.path.basename(path)})")
        elif os.path.isfile(tmp):
            os.remove(tmp)
    except Exception as e:
        emit_log(f"Video trim skipped: {e}")

_wmodel = None
_MODEL_PATH = os.path.join(os.environ.get("GAB_CAMOUFOX_RUNTIME") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "runtime"), "whisper-small.en")
def transcribe(path):
    global _wmodel
    if _wmodel is None:
        from faster_whisper import WhisperModel
        model_ref = _MODEL_PATH if os.path.isfile(os.path.join(_MODEL_PATH, "model.bin")) else "small.en"
        emit_log(f"Loading Whisper model: {model_ref}")
        _wmodel = WhisperModel(model_ref, device="cpu", compute_type="int8")
    segs, _ = _wmodel.transcribe(path, beam_size=5, condition_on_previous_text=False)
    return "".join(s.text for s in segs).strip()

def solve_captcha(page):
    page.wait_for_timeout(1200)
    for _ in range(40):
        anchor = next((f for f in page.frames if re.search(r"recaptcha/(enterprise|api2)/anchor", f.url)), None)
        if anchor:
            try:
                cb = anchor.locator("#recaptcha-anchor")
                if cb.count() > 0:
                    cb.first.click(timeout=3000)
                    break
            except Exception:
                pass
        page.wait_for_timeout(500)
    page.wait_for_timeout(2500)
    for attempt in range(3):
        bframe = next((f for f in page.frames if re.search(r"recaptcha/(enterprise|api2)/bframe", f.url)), None)
        if not bframe:
            return False
        if bframe.locator("#audio-source").count() == 0:
            try:
                ab = bframe.locator("#recaptcha-audio-button")
                if ab.count() > 0:
                    ab.first.click(timeout=3000)
                    page.wait_for_timeout(2500)
                    bframe = next((f for f in page.frames if re.search(r"recaptcha/(enterprise|api2)/bframe", f.url)), None)
            except Exception:
                pass
        if not bframe:
            return False
        try:
            b64 = bframe.evaluate("""async () => { const a=document.getElementById('audio-source'); if(!a) return null; const r=await fetch(a.src); const buf=await r.arrayBuffer(); const bytes=new Uint8Array(buf); let bin=''; for(let i=0;i<bytes.length;i++) bin+=String.fromCharCode(bytes[i]); return btoa(bin); }""")
        except Exception:
            b64 = None
        if not b64:
            page.wait_for_timeout(1200)
            continue
        path = os.path.join(tempfile.gettempdir(), f"gab_camo_audio_{attempt}.mp3")
        with open(path, "wb") as fh:
            fh.write(base64.b64decode(b64))
        try:
            text = transcribe(path)
        except Exception as e:
            emit_log(f"Whisper failed: {e}")
            text = ""
        emit_log(f"Whisper captcha attempt {attempt + 1}: {text!r}")
        if not text:
            continue
        try:
            bframe.locator("#audio-response").fill(text)
            bframe.locator("#recaptcha-verify-button").click(timeout=3000)
        except Exception:
            pass
        for _ in range(20):
            page.wait_for_timeout(500)
            if "/sorry" not in page.url:
                return True
        bframe = next((f for f in page.frames if re.search(r"recaptcha/(enterprise|api2)/bframe", f.url)), None)
        if not bframe:
            break
    return False

def main(cfg_path):
    with open(cfg_path, "r", encoding="utf-8-sig") as fh:
        cfg = json.load(fh)
    proxy_cfg = cfg.get("proxy")
    proxy = None
    if proxy_cfg and proxy_cfg.get("host"):
        proxy = {
            "server": f"{proxy_cfg.get('type', 'http')}://{proxy_cfg['host']}:{proxy_cfg['port']}",
            "username": proxy_cfg.get("username") or "",
            "password": proxy_cfg.get("password") or "",
        }
    locale = cfg.get("locale") or "en-GB"
    keyword = cfg.get("keyword") or "cheap flights"
    search_engine = cfg.get("searchEngine") or "google.com.au"
    websites = [w.lower() for w in (cfg.get("websites") or [])]
    target_all = bool(cfg.get("targetAllWebsites"))
    browser_scan_check = bool(cfg.get("browserScanCheck"))
    solve_captcha_enabled = bool(cfg.get("solveCaptchaWithWhisper"))
    mark_ad = True
    serp_scrolling = bool(cfg.get("serpScrolling", True))
    min_delay = float(cfg.get("minDelay") or 5)
    max_delay = float(cfg.get("maxDelay") or 10)
    if max_delay < min_delay:
        max_delay = min_delay
    video_dir = cfg.get("videoDir") or ""
    result = {
        "status": "error", "website": "N/A", "landingUrl": "", "hasGclid": False,
        "aclkRequests": 0, "conversionRequests": 0, "totalTracked": 0,
        "visibleAds": [], "browserScanVerdict": "", "captchaSolved": False,
        "userAgent": "", "screenResolution": "N/A", "timezone": "", "locale": locale, "error": "",
    }
    browser = None
    try:
        runtime_dir = os.environ.get("GAB_CAMOUFOX_RUNTIME") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "runtime")
        bundled_browser = os.path.join(runtime_dir, "camoufox", "camoucat.exe")
        launch_opts = dict(headless=False, os=["windows"], locale=[locale], humanize=True, exclude_addons=["UBO"])
        if os.path.isfile(bundled_browser):
            launch_opts["executable_path"] = bundled_browser
            emit_log(f"Using bundled Camoufox browser: {bundled_browser}")
        if proxy:
            launch_opts.update(proxy=proxy, geoip=True)
        with Camoufox(**launch_opts) as browser:
            page_kwargs = {}
            if video_dir:
                os.makedirs(video_dir, exist_ok=True)
                vw, vh = 1280, 720
                try:
                    probe = browser.new_page()
                    vp = probe.evaluate("({w: window.innerWidth, h: window.innerHeight})")
                    vw = int(vp.get("w") or vw)
                    vh = int(vp.get("h") or vh)
                    try:
                        probe.context.close()
                    except Exception:
                        pass
                except Exception:
                    pass
                page_kwargs["record_video_dir"] = video_dir
                page_kwargs["record_video_size"] = {"width": vw, "height": vh}
                emit_log(f"Recording video to: {video_dir} ({vw}x{vh})")
            page = browser.new_page(**page_kwargs) if page_kwargs else browser.new_page()
            ctx = page.context
            page.on("console", lambda msg: emit_log(msg.text) if "GAB_CLICK" in msg.text else None)
            reqs = []
            ctx.on("request", lambda r: reqs.append(r.url) if REQ_RE.search(r.url) else None)
            try:
                result["userAgent"] = page.evaluate("navigator.userAgent")
            except Exception:
                pass
            try:
                result["screenResolution"] = page.evaluate("`${screen.width}x${screen.height}`")
            except Exception:
                pass

            if browser_scan_check:
                try:
                    page.goto("https://www.browserscan.net/bot-detection", wait_until="domcontentloaded", timeout=60000)
                    verdict = "UNKNOWN"
                    for _ in range(30):
                        page.wait_for_timeout(1000)
                        v = page.evaluate("""() => { const t = document.body ? document.body.innerText : ''; const m = t.match(/Test Results:\\s*(Normal|Robot)/i); return m ? m[1] : ''; }""")
                        if v:
                            verdict = v
                            break
                    result["browserScanVerdict"] = verdict
                    emit_log(f"BrowserScan verdict: {verdict}")
                except Exception as e:
                    emit_log(f"BrowserScan check failed: {e}")

            page.goto(f"https://{search_engine}", wait_until="domcontentloaded", timeout=60000)
            page.wait_for_timeout(2000)
            if "Before you continue to Google" in page.inner_text("body"):
                try:
                    b = page.locator("button:has-text('Accept all'), button:has-text('Reject all')").first
                    if b.count() > 0:
                        b.click(timeout=5000)
                        page.wait_for_timeout(2000)
                except Exception:
                    pass
            try:
                result["timezone"] = page.evaluate("Intl.DateTimeFormat().resolvedOptions().timeZone")
                result["locale"] = page.evaluate("navigator.language")
            except Exception:
                pass
            emit_log(f"Reaching: {search_engine} | tz={result['timezone']} lang={result['locale']}")

            page.wait_for_timeout(random.randint(1200, 2600))
            inp = page.wait_for_selector('textarea[name="q"], input[name="q"]', timeout=25000)
            try:
                ibox = inp.bounding_box()
                if ibox:
                    page.mouse.move(ibox["x"] + ibox["width"] * random.uniform(0.35, 0.65), ibox["y"] + ibox["height"] * 0.5, steps=random.randint(12, 22))
                    page.wait_for_timeout(random.randint(400, 900))
            except Exception:
                pass
            inp.click()
            for ch in keyword:
                page.keyboard.type(ch)
                page.wait_for_timeout(random.randint(70, 170))
                if random.random() < 0.12:
                    page.wait_for_timeout(random.randint(200, 450))
            page.wait_for_timeout(random.randint(700, 1600))
            page.keyboard.press("Enter")
            try:
                page.wait_for_url(re.compile(r"/search|/sorry"), timeout=30000)
            except Exception:
                pass
            page.wait_for_timeout(random.randint(2200, 3800))
            emit_log(f"Searching For: {keyword} | url={page.url[:110]}")

            if "/sorry" in page.url:
                emit_log("Google /sorry block page detected.")
                if solve_captcha_enabled:
                    ok = solve_captcha(page)
                    result["captchaSolved"] = ok
                    emit_log(f"Whisper captcha solve: {ok}")
                if "/sorry" in page.url:
                    result["status"] = "blocked"
                    result["error"] = "Google /sorry captcha not solved"
                    emit_result(result)
                    return
                page.wait_for_timeout(2000)

            body_text = page.inner_text("body")
            if re.search(r"sign in to continue|verify you.?re a human|see more results", body_text, re.I):
                result["status"] = "signin_wall"
                result["error"] = "Google sign-in wall"
                emit_result(result)
                return

            if serp_scrolling:
                try:
                    emit_log("Browsing Google SERP before clicking...")
                    page.wait_for_timeout(random.randint(1800, 3200))
                    for _ in range(random.randint(2, 3)):
                        try:
                            vp = page.evaluate("({w: window.innerWidth, h: window.innerHeight})")
                            page.mouse.move(vp.get("w", 1000) * random.uniform(0.35, 0.65), vp.get("h", 700) * random.uniform(0.35, 0.65), steps=random.randint(10, 20))
                            page.mouse.wheel(0, random.randint(450, 900))
                        except Exception:
                            pass
                        page.wait_for_timeout(random.randint(1600, 3000))
                    try:
                        page.mouse.wheel(0, -random.randint(250, 500))
                    except Exception:
                        pass
                    page.wait_for_timeout(random.randint(1400, 2600))
                    emit_log("Finished browsing Google SERP.")
                except Exception as e:
                    emit_log(f"SERP browsing skipped: {e}")

            try:
                page.wait_for_function("() => [...document.querySelectorAll('div[data-text-ad]')].some(d => { const r=d.getBoundingClientRect(); const s=getComputedStyle(d); return r.width>0 && r.height>0 && s.display!=='none' && s.visibility!=='hidden' && s.opacity!=='0'; })", timeout=20000)
            except Exception:
                pass
            ads = page.evaluate("""() => [...document.querySelectorAll('div[data-text-ad]')].map((d, idx) => {
                const r = d.getBoundingClientRect(); const s = getComputedStyle(d);
                if (!(r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0')) return null;
                const pcu = (d.innerHTML.match(/data-pcu=\\"([^,\\"]+)/) || [])[1] || '';
                return { index: idx, pcu: pcu.replace(/^https?:\\/\\/(www\\.)?/,'').replace(/\\/$/,''), text: (d.innerText || '').replace(/\\s+/g,' ').slice(0, 120), html: d.innerHTML };
            }).filter(Boolean)""")
            result["visibleAds"] = [a["pcu"] for a in ads]
            emit_log(f"Total Visible Ads Found: {len(ads)}")
            if not ads:
                result["status"] = "no_ads"
                result["error"] = "0 Page ADs"
                emit_result(result)
                return

            target = None
            if target_all:
                target = ads[0]
                result["website"] = target["pcu"] or "N/A"
            else:
                for ad in ads:
                    matched = next((w for w in websites if w and w.lower() in ad["html"].lower()), None)
                    if matched:
                        target = ad
                        result["website"] = matched
                        break
                if not target:
                    result["status"] = "no_target_ad"
                    result["website"] = websites[0] if websites else "N/A"
                    result["error"] = "0 ADs Found For This Website."
                    emit_result(result)
                    return

            emit_log(f"Targeting Ad: {result['website']} at index: {target['index']}")
            ad = page.locator("div[data-text-ad]").nth(target["index"])
            try:
                ad.evaluate("""(e) => { e.scrollIntoView({block:'center'}); e.style.outline='6px solid #00e676'; e.style.outlineOffset='4px'; e.style.background='rgba(0,230,118,0.18)'; const d=document.createElement('div'); d.textContent='SELECTED TARGET AD'; d.style.cssText='position:absolute;top:-28px;left:0;background:#00e676;color:#000;font-weight:bold;padding:4px 10px;z-index:99999;border-radius:4px;font-size:13px;'; if(getComputedStyle(e).position==='static') e.style.position='relative'; e.appendChild(d); }""")
                page.wait_for_timeout(1800)
            except Exception as e:
                emit_log(f"Ad highlight failed (continuing): {e}")

            def pick_main_heading(ad_locator):
                candidates = [
                    ad_locator.locator("a[href*='aclk'] h3:visible").first,
                    ad_locator.locator("h3:visible").first,
                    ad_locator.locator("a[href*='aclk'] [role='heading']:visible").first,
                    ad_locator.locator("[role='heading']:visible").first,
                ]
                for cand in candidates:
                    try:
                        if cand.count() > 0:
                            return cand
                    except Exception:
                        continue
                return None

            heading = pick_main_heading(ad)
            if heading is None:
                result["status"] = "error"
                result["error"] = "No clickable ad headline found"
                emit_result(result)
                return
            try:
                href = heading.evaluate("e => { const a = e.closest('a[href]'); return a ? (a.getAttribute('href') || '') : ''; }") or ""
            except Exception:
                href = ""
            try:
                headline = heading.inner_text().replace("\n", " ").strip()[:100]
            except Exception:
                headline = ""
            emit_log(f"Main Ad Headline: {headline!r} | href={href[:180]}")
            try:
                heading.evaluate("""(e) => { e.scrollIntoView({block:'center'}); e.style.outline='5px dashed #ff1744'; e.style.outlineOffset='3px'; e.style.background='rgba(255,235,59,0.45)'; const l=document.createElement('div'); l.className='gab-click-label'; l.textContent='CLICKING THIS LINK'; l.style.cssText='position:absolute;top:-26px;left:0;background:#ff1744;color:#fff;font-weight:bold;padding:3px 8px;z-index:100000;border-radius:4px;font-size:12px;'; if(getComputedStyle(e).position==='static') e.style.position='relative'; e.appendChild(l); }""")
                page.wait_for_timeout(1500)
                page.wait_for_timeout(random.randint(900, 2000))
            except Exception as e:
                emit_log(f"Headline highlight failed (continuing): {e}")

            ad_page = None
            for attempt in range(2):
                before_pages = len(ctx.pages)
                before_url = page.url
                box = None
                cx = None
                cy = None
                try:
                    heading.evaluate("e => e.scrollIntoView({block: 'center', inline: 'nearest'})")
                    page.wait_for_timeout(700)
                    box = heading.evaluate("""e => { const r = document.createRange(); let picked = null; const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = walker.nextNode())) { if (n.parentElement && n.parentElement.classList && n.parentElement.classList.contains('gab-click-label')) continue; if (n.textContent && n.textContent.trim()) { r.selectNodeContents(n); const rects = Array.from(r.getClientRects()).filter(x => x.width > 2 && x.height > 2); if (rects.length) { picked = rects[0]; break; } } } const b = picked || e.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; }""")
                except Exception as e:
                    emit_log(f"Could not measure ad headline text on attempt {attempt + 1}: {e}")
                try:
                    if box:
                        cx = box["x"] + box["width"] * 0.5
                        cy = box["y"] + box["height"] * 0.5
                        emit_log(f"Headline box: x={box['x']:.0f} y={box['y']:.0f} w={box['width']:.0f} h={box['height']:.0f} -> click center {cx:.0f},{cy:.0f}")
                        hit = page.evaluate("""([x, y]) => { const el = document.elementFromPoint(x, y); const a = el && el.closest ? el.closest('a[href]') : null; return { tag: el ? el.tagName : '', text: el ? (el.innerText || '').replace(/\\s+/g, ' ').slice(0, 90) : '', anchorText: a ? (a.innerText || '').replace(/\\s+/g, ' ').slice(0, 110) : '', href: a ? (a.getAttribute('href') || '').slice(0, 140) : '' }; }""", [cx, cy])
                        emit_log("Hit test: " + json.dumps(hit))
                        page.evaluate("""() => { if (window.__gabClickHooked) return; window.__gabClickHooked = true; document.addEventListener('click', (ev) => { const t = ev.target; const a = t && t.closest ? t.closest('a[href]') : null; const data = { targetTag: t ? t.tagName : '', targetText: t ? (t.innerText || '').replace(/\\s+/g, ' ').slice(0, 90) : '', anchorText: a ? (a.innerText || '').replace(/\\s+/g, ' ').slice(0, 110) : '', href: a ? (a.getAttribute('href') || '').slice(0, 140) : '' }; console.log('GAB_CLICK ' + JSON.stringify(data)); }, true); }""")
                        page.mouse.move(cx, cy, steps=25)
                        page.wait_for_timeout(450)
                        page.mouse.click(cx, cy)
                    else:
                        heading.click(timeout=8000)
                    emit_log(f"Clicked main ad headline (attempt {attempt + 1})")
                except Exception as e:
                    emit_log(f"Click attempt {attempt + 1} error: {e}")
                try:
                    for _ in range(30):
                        page.wait_for_timeout(500)
                        if len(ctx.pages) > before_pages:
                            ad_page = ctx.pages[-1]
                            emit_log("Popup/landing tab detected after ad click.")
                            break
                        cur = page.url
                        if "/search" not in cur and ("google.com/aclk" in before_url or "google.com" not in cur or "/url?" in before_url):
                            ad_page = page
                            emit_log("Same-tab navigation detected after ad click.")
                            break
                        if "/search" not in cur and "google.com" not in cur:
                            ad_page = page
                            emit_log("Same-tab navigation detected after ad click.")
                            break
                    if ad_page:
                        break
                except Exception:
                    pass
                if attempt == 0:
                    emit_log("Click did not navigate; retrying main ad headline click...")
                    try:
                        ad = page.locator("div[data-text-ad]").nth(target["index"])
                        heading = pick_main_heading(ad)
                        if heading is None:
                            break
                    except Exception as e:
                        emit_log(f"Could not re-locate ad headline for retry: {e}")
                        break

            if not ad_page:
                result["status"] = "error"
                result["error"] = "Click did not navigate"
                emit_result(result)
                return
            try:
                ad_page.wait_for_load_state("domcontentloaded", timeout=30000)
            except Exception:
                pass
            ad_page.wait_for_timeout(3500)
            landing = ad_page.url
            result["landingUrl"] = landing
            result["hasGclid"] = bool(re.search(r"[?&](gclid|gbraid|wbraid)=", landing))
            result["aclkRequests"] = sum(1 for u in reqs if "/aclk?" in u)
            result["conversionRequests"] = sum(1 for u in reqs if "pagead/conversion" in u)
            result["totalTracked"] = len(reqs)
            result["status"] = "clicked"
            emit_log("CLICK_TRACKING " + json.dumps({
                "website": result["website"], "landingUrl": landing[:220], "hasGclid": result["hasGclid"],
                "aclkRequests": result["aclkRequests"], "conversionRequests": result["conversionRequests"],
                "totalTracked": result["totalTracked"], "sample": reqs[:4],
            }))
            try:
                emit_log("Waiting on landing page...")
                ad_page.wait_for_timeout(int(random.uniform(3500, 6000)))

                def wheel_scroll(total_px, steps):
                    try:
                        vp = ad_page.evaluate("({w: window.innerWidth, h: window.innerHeight})")
                        ad_page.mouse.move(vp.get("w", 1000) * 0.5, vp.get("h", 700) * 0.55, steps=15)
                    except Exception:
                        pass
                    remaining = int(total_px)
                    for _ in range(max(1, steps)):
                        if remaining <= 0:
                            break
                        step = max(120, min(remaining, int(random.uniform(180, 420))))
                        try:
                            ad_page.mouse.wheel(0, step)
                        except Exception:
                            try:
                                ad_page.evaluate("(y) => window.scrollBy(0, y)", step)
                            except Exception:
                                pass
                        remaining -= step
                        ad_page.wait_for_timeout(int(random.uniform(350, 850)))

                emit_log("Landing browse: scrolling...")
                wheel_scroll(random.uniform(900, 1700), 4)
                ad_page.wait_for_timeout(int(random.uniform(min_delay, max_delay) * 1000))
                emit_log("Landing browse: slower scrolling...")
                wheel_scroll(random.uniform(300, 700), 3)
                ad_page.wait_for_timeout(int(random.uniform(min_delay, max_delay) * 1000))

                emit_log("Landing browse: attempting navigation...")
                navigated = False
                try:
                    candidates = ad_page.evaluate("""() => {
                        const cur = location.href.split('#')[0];
                        const out = [];
                        for (const a of document.querySelectorAll('a[href]')) {
                            const href = a.href || '';
                            if (!href.startsWith(location.origin)) continue;
                            if (href.split('#')[0] === cur) continue;
                            const combined = href + ' ' + (a.innerText || '');
                            if (/logout|sign.?out|login|sign.?in|signup|register|cart|checkout|download|mailto:|tel:|skip to|toggle|close|accept|cookie|consent|privacy settings/i.test(combined)) continue;
                            if (/\\.(pdf|zip|jpg|jpeg|png|gif|svg|mp4|mp3|exe|dmg)(\\?|$)/i.test(href)) continue;
                            const r = a.getBoundingClientRect(); const s = getComputedStyle(a);
                            if (!(r.width > 8 && r.height > 8 && s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0')) continue;
                            const text = (a.innerText || '').replace(/\\s+/g, ' ').trim();
                            if (!text || text.length > 80) continue;
                            out.push({ href, text });
                            if (out.length >= 10) break;
                        }
                        return out;
                    }""")
                    if candidates:
                        chosen = candidates[0]
                        info = ad_page.evaluate("""({href, text}) => {
                            const norm = (v) => (v || '').replace(/\\s+/g, ' ').trim();
                            const a = [...document.querySelectorAll('a[href]')].find(x => x.href === href && norm(x.innerText).slice(0, 60) === text)
                                || [...document.querySelectorAll('a[href]')].find(x => x.href === href);
                            if (!a) return null;
                            a.scrollIntoView({ block: 'center', inline: 'nearest' });
                            const r = a.getBoundingClientRect();
                            return { x: r.x + r.width * 0.5, y: r.y + r.height * 0.5, text: norm(a.innerText).slice(0, 60), href: a.href };
                        }""", {"href": chosen["href"], "text": chosen["text"]})
                        if info:
                            ad_page.wait_for_timeout(800)
                            before_pages = len(ctx.pages)
                            ad_page.mouse.move(info["x"], info["y"], steps=20)
                            ad_page.wait_for_timeout(400)
                            ad_page.mouse.click(info["x"], info["y"])
                            emit_log(f"Landing navigation: clicked {info.get('text')!r} -> {info.get('href', '')[:120]}")
                            ad_page.wait_for_timeout(3000)
                            if len(ctx.pages) > before_pages:
                                target_page = ctx.pages[-1]
                                try:
                                    target_page.wait_for_load_state("domcontentloaded", timeout=15000)
                                except Exception:
                                    pass
                                target_page.wait_for_timeout(3000)
                            else:
                                try:
                                    ad_page.wait_for_load_state("domcontentloaded", timeout=15000)
                                except Exception:
                                    pass
                                ad_page.wait_for_timeout(2500)
                            try:
                                wheel_scroll(random.uniform(400, 900), 2)
                            except Exception:
                                pass
                            navigated = True
                except Exception as nav_err:
                    emit_log(f"Landing navigation skipped: {nav_err}")
                if not navigated:
                    try:
                        if ad_page is not page:
                            emit_log("Landing browse: closing ad tab.")
                            ad_page.close()
                        elif "google.com/search" not in ad_page.url:
                            emit_log("Landing browse: going back to Google...")
                            ad_page.go_back(timeout=15000)
                            ad_page.wait_for_timeout(1500)
                    except Exception as back_err:
                        emit_log(f"Landing go-back skipped: {back_err}")
                emit_log("Landing browse finished.")
            except Exception as browse_err:
                emit_log(f"Post-click browsing error (continuing): {browse_err}")
            emit_result(result)
    except Exception as e:
        result["status"] = "error"
        result["error"] = str(e)[:300]
        emit_result(result)
    finally:
        try:
            if browser is not None:
                pass
        except Exception:
            pass
        try:
            if video_dir and os.path.isdir(video_dir):
                for fn in sorted(os.listdir(video_dir)):
                    if fn.lower().endswith(".webm"):
                        p = os.path.join(video_dir, fn)
                        if os.path.getsize(p) > 0:
                            trim_video_blank(p)
        except Exception as e:
            emit_log(f"Video finalization skipped: {e}")

if __name__ == "__main__":
    try:
        main(sys.argv[1])
    except SystemExit:
        raise
    except Exception as e:
        emit_result({"status": "error", "error": str(e)[:300]})
