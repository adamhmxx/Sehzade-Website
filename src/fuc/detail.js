/* Project detail page.
   A full-screen page for every work, reached by clicking a card (Twister, Grid) or a name (List). Its address is #/work/<name>, so it can be shared and the
   browser's Back button closes it. Desktop: the text on the left (description, client, year, services, challenge, approach, "Visit website") with the
   project's name set huge at the bottom, and the project's pictures on the right as one endless vertical scroll. Phone: the pictures on top as an endless
   horizontal scroll, everything else below, the name first.
   The content comes from the CMS: description, client, year, services, challenge, approach, link and a gallery of pictures per project. Empty fields are left out. */
(function () {
  var root = document.documentElement, ov = null, shown = false, cur = -1, strip = null, closing = 0, ownPush = false, lastFocus = null, resizeT = 0;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ID = "wk";

  function data() { var a = (window.__cmsItems && window.__cmsItems()) || window.__cmsDefaults || []; return [].filter.call(a, function (it) { return it && it.name; }); }
  function slugOf(s) { return String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "work"; }
  function slugs(list) { var seen = {}; return list.map(function (it) { var s = slugOf(it.name), n = seen[s] = (seen[s] || 0) + 1; return n > 1 ? s + "-" + n : s; }); }
  function sm(u) { return window.__sms ? window.__sms(u) : u; }
  function fname(u) { var m = /([^\/?#]+\.(?:webp|png|jpe?g|avif|gif))/i.exec(u || ""); return m ? m[1].toLowerCase() : (u || "").slice(0, 80); }
  function phone() { return innerWidth < 810; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function live() { return !root.classList.contains("intro-on") && !root.classList.contains("intro-ui"); }

  function css() {
    var s = document.createElement("style");
    s.textContent =
      /* the page sits under the navbar (the navbar stays exactly as it is) and replaces the mode menu with its own Back button */
      '#wk{position:fixed;inset:0;z-index:4;background:#0b0b0b;color:#f2f2f2;font-family:"Inter Display",Inter,-apple-system,BlinkMacSystemFont,sans-serif;visibility:hidden;display:grid;grid-template-columns:1fr 1fr;-webkit-font-smoothing:antialiased;overscroll-behavior:contain}' +
      '#wk.on{visibility:visible}' +
      'html.wk-open [role="tablist"],html.wk-air [role="tablist"]{opacity:0!important;pointer-events:none!important;transition:none!important}html.wk-nt [role="tablist"]{transition:none!important}' +
      /* while the picture travels (in or out) the page is only a transparent layer: no fade, no wipe. It becomes the page the moment the picture has landed */
      '#wk.air:not(.lv){background:transparent}#wk.air:not(.lv) .wk-in{opacity:0!important;transition:none!important}#wk.air:not(.lv) .wk-bar{visibility:hidden}' +
      /* leaving a project (Back): the text goes the way it came, block after block from the bottom up, while the dark page clears and the pictures fade; nothing is cut off at once */
      '#main div.wk-dzw{clip-path:inset(100% 0 0 0)!important;transition:none!important}#main div.wk-dzu{clip-path:inset(0 0 0 0)!important;transition:clip-path .85s cubic-bezier(.22,1,.36,1) var(--wd,0ms)!important}' +
      '#main div.wk-dzt{transition:opacity .6s cubic-bezier(.4,0,.2,1)!important}#main div.wk-dz{opacity:0!important;pointer-events:none!important}html.wk-dzn #main div.wk-dzt{transition:none!important}' +
      '#wk.lv{background-color:rgba(11,11,11,0)!important;transition:background-color .7s cubic-bezier(.4,0,.2,1)}' +
      '#wk.lv:not(.lout) .wk-in:not(.wk-r),#wk.lv.lout .wk-in:not(.wk-r):not(.wk-name){opacity:0!important;transform:translateY(10px)!important;transition:opacity .4s cubic-bezier(.4,0,.2,1),transform .4s cubic-bezier(.4,0,.2,1)!important;transition-delay:calc((var(--n,8) - 1 - var(--i,0)) * 40ms)!important}' +
      '#wk.lv .wk-bar{opacity:0;visibility:visible;transition:opacity .35s ease}#wk.lv:not(.lout) .wk-r{opacity:0!important;transition:opacity .55s cubic-bezier(.4,0,.2,1) .12s!important}' +
      /* leaving towards a gallery card: no fade on the pictures. The other pictures sink out of their frames (the way they rose in), the one that goes
         home stays put until the flight takes it */
      '#wk.lv.lsink .wk-r{opacity:1!important;transition:none!important;background:transparent!important}#wk.lsink .wk-it:not(.wk-keep){background:transparent!important}' +
      '#wk.lsink .wk-it:not(.wk-keep) img{transform:translateY(102%)!important;transition:transform .5s cubic-bezier(.65,0,.35,1)!important;transition-delay:calc(var(--j,0) * 30ms)!important}' +
      'html.wk-fadein [role="tablist"]{transition:opacity .6s cubic-bezier(.4,0,.2,1)!important}.wk-logo{transition:opacity .6s cubic-bezier(.4,0,.2,1)}.wk-hide{visibility:hidden!important}' +
      /* the text rises in, one piece after the other */
      /* the text arrives the way everything on this site does: it dissolves in out of a liquid ripple that calms down (see liquidIn), one block after the other */
      /* the names leave to the sides while a project opens or closes (lr-x outranks the mode classes g2l / t2l, which stay on in the List and used to pin the names in place) */
      'html.lr-x #ls-root{opacity:1;visibility:visible}html.lr-x #ls-root .ls-row{clip-path:none!important;translate:-46vw 0!important;opacity:0!important;pointer-events:none!important;transition:translate .85s cubic-bezier(.6,0,.85,.4),opacity .6s ease .2s!important}html.lr-x #ls-root .ls-row:nth-child(even){translate:46vw 0!important}html.lr-x #ls-pv,html.lr-x #ls-mpv{opacity:0!important}' +
      'html.lr-x.lr-snap #ls-root .ls-row{transition:none!important}' +
      'html.lr-in #ls-root{opacity:1!important;visibility:visible!important}html.lr-in #ls-root .ls-row{clip-path:none!important;translate:0 0!important;opacity:1!important;transition:translate 1.2s cubic-bezier(.22,1,.36,1),opacity .8s ease!important}html.lr-in #ls-pv,html.lr-in #ls-mpv{opacity:0!important}' +
      '#wk.lout:not(.lv) .wk-in:not(.wk-r):not(.wk-name){opacity:0!important;transition:none!important}#wk.lout:not(.lv) .wk-bar{visibility:hidden}' +
      '#wk .wk-in{opacity:0;transform:translateY(18px);transition:opacity .9s ease,transform 1.1s cubic-bezier(.22,1,.36,1)}' +
      /* ...and so are the pictures of the scroll: each one rises into its frame, in turn */
      '#wk .wk-it img{transition:transform 1.1s cubic-bezier(.22,1,.36,1);transition-delay:calc(var(--j,0) * .1s)}#wk.rv .wk-it img{transform:translateY(102%);transition:none}#wk.rv.fl .wk-first img{transform:none}' +
      '#wk .wk-in.wk-now{transition:none!important}html.wk-open #ls-root,html.wk-air #ls-root{transition:none!important}html.wk-open #hv-info,html.wk-air #hv-info{opacity:0!important;transition:none!important}' +
      '#wk.on .wk-in{opacity:1;transform:none;transition-delay:calc(var(--i,0) * .09s)}' +
      '#wk .wk-r.wk-in{transition:none!important;transform:none!important;clip-path:none!important}' +
      '#wk.sw .wk-in{opacity:0;transform:translateY(10px);transition-delay:0s;transition-duration:.18s}' +
      '#wk .wk-l{position:relative;display:flex;flex-direction:column;min-height:0;padding:104px 8px 28px var(--gm);box-sizing:border-box}' +
      '#wk button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '#wk{outline:none}#wk button:focus{outline:none}#wk button:focus-visible{outline:1px solid #fff;outline-offset:3px}' +
      /* Back (with Prev / Next beside it), exactly where the mode menu is */
      '#wk .wk-bar{position:absolute;z-index:5;display:flex;align-items:center;justify-content:center;gap:var(--g,16px);font-size:var(--f,16px);line-height:1;color:#fff;mix-blend-mode:difference;white-space:nowrap}' +
      '#wk .wk-bar button{min-height:40px;padding:0 4px;opacity:.45;transition:opacity .24s ease}' +
      '#wk .wk-bar .wk-back{opacity:1}' +
      '#wk .wk-bar button:hover{opacity:1}' +
      '#wk .wk-body{flex:1;min-height:0;overflow:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;margin:-22px -22px 0 -24px;padding:22px 22px 22px 24px}' +
      '#wk .wk-body::-webkit-scrollbar{display:none}' +
      '#wk .wk-idx{margin:0 0 18px;font-size:16px;line-height:1.3;color:#fff;font-variant-numeric:tabular-nums}' +
      '#wk .wk-lede{margin:0 0 24px;font-size:16px;line-height:1.4;font-weight:400;max-width:60ch;color:#fff}' +
      '#wk .wk-meta{margin:0 0 22px;padding:0;border:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px}' +
      '#wk .wk-meta div{padding:0}' +
      '#wk .wk-meta dt,#wk .wk-sec h3{margin:0 0 6px;font-size:16px;line-height:1.3;font-weight:400;color:rgba(255,255,255,.6)}' +
      '#wk .wk-meta dd{margin:0;font-size:16px;line-height:1.3;color:#fff}' +
      '#wk .wk-sec{margin:0 0 22px;padding:0;border:0}' +
      '#wk{--gm:24px;--gc:4}@media (min-width:1440px){#wk{--gm:32px;--gc:6}}@media (max-width:809.98px){#wk{--gm:16px;--gc:8}}' +
      '#wk .wk-grid{display:grid;grid-template-columns:repeat(var(--gc),minmax(0,1fr));column-gap:16px;align-items:start}' +
      '#wk .wk-year{grid-column:1 / span 2}#wk .wk-col{grid-column:3 / -1;min-width:0}' +
      '@media (min-width:810px) and (max-width:1439.98px){#wk .wk-year{grid-column:1 / span 1}#wk .wk-col{grid-column:2 / -1}}' +
      '#wk .wk-sec p{margin:0;font-size:16px;line-height:1.4;color:#fff;max-width:60ch;white-space:pre-line}' +
      '#wk .wk-visit{display:inline-block;align-self:flex-start;margin:0 0 14px;padding:0;border:0;background:none;color:#fff;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;font-size:16px;line-height:1.3;transition:color .25s ease}' +
      '#wk .wk-visit:hover{color:rgba(255,255,255,.6)}#wk .wk-visit i{font-style:normal}' +
      '#wk .wk-name{flex:none;margin:0;font:400 var(--nm,140px)/.92 "Anton","Inter Display",Impact,sans-serif;text-transform:uppercase;letter-spacing:0;padding-bottom:.04em;overflow-wrap:anywhere}' +
      '#wk .wk-name span{display:block;white-space:normal}' +
      '#wk .wk-long.wk-more,#wk .wk-body.wk-more{-webkit-mask-image:linear-gradient(#000 calc(100% - 64px),transparent);mask-image:linear-gradient(#000 calc(100% - 64px),transparent)}' +
      '@media (min-width:1440px){#wk{--nm:160px}}@media (min-width:810px) and (max-width:1439.98px){#wk{--nm:120px}}@media (max-width:809.98px){#wk{--nm:48px}}' +
      '#wk .wk-r{position:relative;overflow:hidden;background:#0b0b0b;touch-action:none;cursor:grab}' +
      '#wk .wk-r.drag{cursor:grabbing}' +
      '#wk .wk-rs{position:absolute;inset:-90px;pointer-events:none}#wk .wk-ro{position:absolute;left:90px;top:90px;width:0;height:0}' +
      '#wk .wk-it{position:absolute;left:0;top:0;overflow:hidden;background:#0b0b0b;will-change:transform}' +
      '#wk .wk-it img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none;user-select:none}' +
      /* phone: the pictures on top (endless horizontal), then the details, and the name set big at the bottom, above the Back button */
      /* phone, on the 8-column grid: the short facts in one row on top, the endless picture scroll in the middle, the long texts below it, then the link and the name; Back sits bottom right */
      '@media (max-width:809.98px){#wk{grid-template-columns:repeat(8,minmax(0,1fr));column-gap:16px;grid-template-rows:auto 30dvh auto minmax(0,1fr) auto;padding:var(--top,104px) 16px calc(20px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
      /* phone: Back sits top right, just under the navbar; the texts are 14px */
      '#wk .wk-sec h3,#wk .wk-sec p,#wk .wk-visit{font-size:14px}' +
      'html.wk-open .wk-logo,html.wk-air .wk-logo{opacity:0!important;pointer-events:none!important}' +
      /* the navbar sits above the project page: its empty parts let taps through to Back, only its links stay tappable */
      'html.wk-open nav,html.wk-open nav *,html.wk-open .ls-navw,html.wk-open .ls-navw *{pointer-events:none!important}html.wk-open nav a:not(.wk-logo),html.wk-open nav a:not(.wk-logo) *{pointer-events:auto!important}' +
      '#wk .wk-l,#wk .wk-body,#wk .wk-grid,#wk .wk-col{display:contents}' +
      '#wk .wk-year{grid-row:3;grid-column:1 / span 2}' +
      '#wk .wk-short{grid-row:3;grid-column:3 / -1;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);column-gap:16px;align-items:start}' +
      '#wk .wk-sec{margin-bottom:14px}' +
      '#wk .wk-r{grid-row:2;margin-bottom:18px!important;grid-column:1 / -1;margin:0 -16px;touch-action:pan-y}' +
      '#wk .wk-long{grid-row:4;grid-column:3 / -1;min-height:0;overflow:auto;scrollbar-width:none;padding:14px 16px 0;margin:0 -16px}#wk .wk-long::-webkit-scrollbar{display:none}' +
      '#wk .wk-visit{grid-row:5;grid-column:3 / -1;justify-self:start;margin:6px 0 8px}' +
      '#wk .wk-name{grid-row:1;grid-column:1 / -1;margin-bottom:18px}}' +   /* phone order: the project name first, then the pictures, the short facts, the long texts and the link */
      '@media (prefers-reduced-motion:reduce){#wk,#wk.on{transition:none}#wk .wk-in,#wk.on .wk-in{transition:none;opacity:1;transform:none}}';
    document.head.appendChild(s);
  }

  /* ---------- the endless scroll of pictures ---------- */
  function Strip(box, urls, vertical, held, onFirst) {
    var hom = false, org = null, GAP = 12, PAD = 12, slots = [], C = 0, maxS = 0, view = 0, pos = 0, tgt = 0, vel = 0, drag = null, raf = 0, last = 0, idle = 0, alive = true, metrics = [];
    var imgs = urls.map(function (u) { var im = new Image(); im.decoding = "async"; im.src = u; return im; });
    var dec = imgs.map(function (im) { return im.decode ? im.decode().catch(function () {}) : new Promise(function (r) { im.onload = im.onerror = r; }); });
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    /* the scroll is laid out once every picture is in, or soon after the first one, or after 2.5 s at the latest: one slow or stalled picture
       (a weak mobile network) used to keep the whole scroll empty. A picture that comes in later takes its own shape (see late()) */
    var ready = Promise.race([Promise.all(dec), dec[0].then(function () { return wait(700); }), wait(2500)]);
    var shapeOf = function (im) { return (im.naturalWidth && im.naturalHeight) ? im.naturalWidth / im.naturalHeight : 4 / 3; }, used = [], lateT = 0;
    function late() { if (!alive || !used.length) return; for (var q = 0; q < imgs.length; q++) if (Math.abs(shapeOf(imgs[q]) - used[q]) > .01) { clearTimeout(lateT); lateT = setTimeout(layout, 150); return; } }
    dec.forEach(function (d) { d.then(late); });
    function wrapv(v, t) { return ((v % t) + t) % t; }
    function layout() {
      if (!alive) return;
      var W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      view = vertical ? H : W;
      used = imgs.map(shapeOf);
      metrics = imgs.map(function (im) { var r = shapeOf(im); return vertical ? Math.round((W - PAD * 2) / r) : Math.round((H - PAD * 2) * r); });
      var L = 0; maxS = 0; metrics.forEach(function (s) { L += s + GAP; maxS = Math.max(maxS, s); });
      var copies = Math.max(1, Math.ceil((view + maxS * 2 + GAP) / L)); C = copies * L;
      /* the pictures live in a layer that reaches 90px beyond the pane on every side (the pane clips it): the hover's melt works on that layer, so its own edges are out of sight and nothing tears along the pane's border */
      if (!org) { var wrap = document.createElement("div"); wrap.className = "wk-rs"; org = document.createElement("div"); org.className = "wk-ro"; wrap.appendChild(org); box.appendChild(wrap); }
      org.textContent = ""; slots = [];
      for (var c = 0; c < copies; c++) { var o = c * L; for (var i = 0; i < imgs.length; i++) {
        var d = document.createElement("div"); d.className = "wk-it" + (c === 0 && i === 0 ? " wk-first" : ""); d.style.setProperty("--j", Math.min(6, c * imgs.length + i)); var im = new Image(); im.decoding = "async"; im.alt = ""; im.draggable = false; im.src = imgs[i].src; d.appendChild(im);
        if (vertical) { d.style.left = PAD + "px"; d.style.width = (W - PAD * 2) + "px"; d.style.height = metrics[i] + "px"; }
        else { d.style.top = PAD + "px"; d.style.height = (H - PAD * 2) + "px"; d.style.width = metrics[i] + "px"; }
        org.appendChild(d); slots.push({ el: d, off: o, size: metrics[i] }); o += metrics[i] + GAP; } }
      place(); kick();
      try { window.dispatchEvent(new Event("wk-render")); } catch (e) {}   /* the hover effect learns the new pictures at once */
      if (onFirst) { var of = onFirst; onFirst = null; of(); }
    }
    function place() {
      for (var s = 0; s < slots.length; s++) {
        var k = slots[s], p = wrapv(k.off - pos + maxS, C) - maxS + (vertical ? PAD : PAD);
        var vis = p < view && p + k.size > 0;
        if (vis !== k.vis) { k.vis = vis; k.el.style.visibility = vis ? "" : "hidden"; }
        if (vis) k.el.style.transform = vertical ? "translate3d(0," + p.toFixed(1) + "px,0)" : "translate3d(" + p.toFixed(1) + "px,0,0)";
      }
    }
    function tick(now) {
      raf = 0; if (!alive) return;
      var dt = Math.min(40, now - last); last = now;
      if (!drag) {
        if (Math.abs(vel) > .02) { tgt += vel * dt; vel *= Math.exp(-dt / 320); } else vel = 0;
        idle += dt; if (!held && !reduce && idle > 1400 && Math.abs(vel) < .02) tgt += (vertical ? 22 : 30) * dt / 1000;
      }
      if (hom !== 2) pos += (tgt - pos) * (1 - Math.exp(-dt / (drag ? 45 : 120)));
      place(); raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    function onWheel(e) {
      if (!vertical) return; e.preventDefault();
      var m = e.deltaMode === 1 ? 16 : 1, d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * m;
      tgt += d; idle = 0; vel = 0; kick();
    }
    function down(e) {
      if (e.button != null && e.button > 0) return;
      try { box.setPointerCapture(e.pointerId); } catch (x) {}
      drag = { id: e.pointerId, p: vertical ? e.clientY : e.clientX, s: [[e.timeStamp, vertical ? e.clientY : e.clientX]] }; vel = 0; idle = 0; box.classList.add("drag"); kick();
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var p = vertical ? e.clientY : e.clientX; tgt -= p - drag.p; drag.p = p; idle = 0;
      drag.s.push([e.timeStamp, p]); while (drag.s.length > 2 && e.timeStamp - drag.s[0][0] > 90) drag.s.shift();
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var a = drag.s[0], z = drag.s[drag.s.length - 1], dt = Math.max(16, z[0] - a[0]); vel = e.timeStamp - z[0] > 120 ? 0 : Math.max(-3.5, Math.min(3.5, -(z[1] - a[1]) / dt));
      drag = null; box.classList.remove("drag"); try { box.releasePointerCapture(e.pointerId); } catch (x) {}
    }
    box.addEventListener("wheel", onWheel, { passive: false });
    box.addEventListener("pointerdown", down); box.addEventListener("pointermove", move); box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    ready.then(layout);
    return { release: function () { held = false; idle = 0; }, stop: function () { held = true; drag = null; vel = 0; tgt = pos; },
      /* scrolls back (the short way round) until the project's first picture rests in its starting place, then calls back */
      off: function () { return C ? Math.abs(pos - Math.round(pos / C) * C) : 0; },
      /* a timed glide on a soft ease in and out (longer for a longer way, 0.55 to 0.95 s), then a short rest before the page leaves: it used to rush
         there on a fast ease and jump the last bit after 0.9 s */
      home: function (cb) { held = true; hom = 2; drag = null; vel = 0; var p0 = pos, p1 = Math.round(pos / C) * C, D = Math.min(950, 550 + 400 * Math.min(1, Math.abs(p1 - p0) / Math.max(1, C))), t0 = performance.now(); tgt = p1; kick();
        (function w() { if (!alive) return cb(); var k = Math.min(1, (performance.now() - t0) / D), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; pos = p0 + (p1 - p0) * e; place();
          if (k < 1) requestAnimationFrame(w); else { pos = tgt = p1; setTimeout(cb, 120); } })(); },
      relayout: layout, destroy: function () { alive = false; cancelAnimationFrame(raf); box.removeEventListener("wheel", onWheel); box.removeEventListener("pointerdown", down); box.removeEventListener("pointermove", move); box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", up); box.textContent = ""; } };
  }

  /* ---------- the name, as big as the column allows ---------- */
  /* the name: one fixed size per breakpoint (160px desktop, 120px laptop/tablet, 64px phone); a long name simply wraps onto more lines */
  /* the name keeps its size per breakpoint and long names wrap at spaces; a single word wider than the column (RECRUITPILOT, WEGONORTH) was split
     mid-word, so in that case only, the size is brought down just enough for the longest word to fit whole */
  function fitName(h1, name) {
    var up = String(name).toUpperCase(); h1.textContent = ""; h1.appendChild(el("span", "", up)); h1.style.fontSize = "";
    var avail = h1.clientWidth; if (!avail) return;
    var probe = el("span", "", ""); probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;display:inline-block"; h1.appendChild(probe);
    var widest = 0; up.split(/\s+/).forEach(function (w) { probe.textContent = w; widest = Math.max(widest, probe.offsetWidth); }); probe.remove();
    if (widest > avail) h1.style.fontSize = (parseFloat(getComputedStyle(h1).fontSize) * avail / widest * .98).toFixed(1) + "px";
  }
  /* a text column with more text than fits fades out at its bottom edge instead of cutting a line in half; the fade goes once the end is reached */
  function moreFade(box) {
    if (!box) return; var f = function () { box.classList.toggle("wk-more", box.scrollHeight - box.scrollTop - box.clientHeight > 4); };
    box.addEventListener("scroll", f, { passive: true }); f(); setTimeout(f, 400); return f;
  }

  /* ---------- building the page ---------- */
  function build() {
    if (ov) return; css();
    ov = el("div"); ov.id = ID; ov.tabIndex = -1; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Project");
    document.body.appendChild(ov);
    addEventListener("keydown", function (e) {
      if (!shown) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1);
    });
    addEventListener("resize", function () { if (!shown) return; clearTimeout(resizeT); resizeT = setTimeout(function () { render(cur, true); }, 160); });
  }
  /* the Back button takes the place of the mode menu (same spot, same type size, same gap) */
  function placeBar(bar) {
    var tl = document.querySelector('[role="tablist"]'), tab = tl && tl.querySelector('[role="tab"]'), r;
    /* the gallery melts with a scale and a turn: measure the menu as if it did not (it sits inside the melting layer), or Back would land lower than the menu */
    if (tl && meltEl && meltEl.contains(tl)) {
      var ps = meltEl.style.scale, pr = meltEl.style.rotate, pt = meltEl.style.transition;
      meltEl.style.transition = "none"; meltEl.style.scale = "1"; meltEl.style.rotate = "0deg";
      var sv = root.classList.contains("wk-open"); if (sv) root.classList.remove("wk-open");
      r = tl.getBoundingClientRect();
      if (sv) root.classList.add("wk-open");
      meltEl.style.scale = ps; meltEl.style.rotate = pr; meltEl.style.transition = pt;
    } else r = tl && tl.getBoundingClientRect();
    if (!r || !r.width) { bar.style.left = "50%"; bar.style.top = (innerHeight - 56) + "px"; bar.style.transform = "translate(-50%,-50%)"; return; }
    if (phone()) {   /* phone: Back takes the place of the ADAM HIMAWAN. logo (same spot, same type), the logo steps aside while the project is open */
      var nv = document.querySelector("nav"), nb = nv ? nv.getBoundingClientRect() : null, lg = logoEl(), lr = lg ? lg.getBoundingClientRect() : null;
      if (lg) lg.classList.add("wk-logo");
      var fs = lg ? parseFloat(getComputedStyle(lg).fontSize) || 16 : 16;
      bar.style.setProperty("--f", fs + "px");
      bar.style.right = "auto"; bar.style.left = (lr && lr.width ? lr.left - 4 : 12) + "px";
      bar.style.top = (lr && lr.height ? lr.top + lr.height / 2 : 35) + "px"; bar.style.transform = "translate(0,-50%)";
      if (ov) ov.style.setProperty("--top", Math.round((nb && nb.height ? nb.bottom : 64) + 16) + "px");
      return;
    }
    else { bar.style.right = ""; bar.style.left = (r.left + r.width / 2) + "px"; bar.style.top = (r.top + r.height / 2) + "px"; bar.style.transform = "translate(-50%,-50%)"; }
    var cs = tab ? getComputedStyle(tab) : null; bar.style.setProperty("--f", (cs ? parseFloat(cs.fontSize) || 16 : 16) + "px");
    var g = parseFloat(getComputedStyle(tl).columnGap || getComputedStyle(tl).gap); bar.style.setProperty("--g", (isNaN(g) ? 16 : g) + "px");
    if (ov) ov.style.setProperty("--bar", Math.max(80, innerHeight - r.top + 14) + "px");
  }
  function logoEl() {
    var best = null; [].forEach.call(document.querySelectorAll("nav a, nav p"), function (e) { if (!best && /^(sehzade|adam himawan)\.?$/i.test(e.textContent.trim())) best = e.closest("a") || e; });
    return best;
  }
  function render(i, keepScroll, hold) {
    var list = data(), it = list[i]; if (!it) return;
    ov.textContent = ""; if (strip) { strip.destroy(); strip = null; }
    var bar = el("div", "wk-bar"), back = el("button", "wk-back", "Back");
    back.type = "button"; back.setAttribute("aria-label", "Back to the works");
    back.addEventListener("click", function () { close(); });
    bar.append(back);
    var l = el("div", "wk-l"), body = el("div", "wk-body"), idx = 0;
    function put(node) { node.classList.add("wk-in"); node.style.setProperty("--i", idx++); return node; }
    var h1 = put(el("h1", "wk-name")); h1.setAttribute("aria-label", it.name);
    /* on the page grid (12 columns, 8 below 1440px, 16px gutters): Year is one horizontal row (title, value) in the first columns; right of it one
       vertical frame holds Description, Client, Challenge and Approach. Titles white 60%, texts white 100%, all 16px */
    var grid = el("div", "wk-grid");
    if (it.year) { var yr = el("section", "wk-sec wk-year"); yr.append(el("h3", "", "Year"), el("p", "", it.year)); grid.appendChild(put(yr)); }
    var col = el("div", "wk-col");
    /* two groups: the short facts and the long texts (a phone shows the short ones in a row above the pictures and the long ones below them) */
    var gShort = el("div", "wk-short"), gLong = el("div", "wk-long");
    [["Description", it.description, gShort], ["Partner", it.client, gShort], ["Challenge", it.challenge, gLong], ["Approach", it.approach, gLong]].forEach(function (x) {
      if (!x[1]) return; var sec = el("section", "wk-sec"); sec.append(el("h3", "", x[0]), el("p", "", x[1])); x[2].appendChild(put(sec));
    });
    /* "Visit website" sits right under Approach, in the same column, lined up with the texts above it */
    var visit = null;
    if (it.link) { visit = el("a", "wk-visit"); visit.href = it.link; visit.target = "_blank"; visit.rel = "noopener noreferrer"; visit.textContent = "Visit website"; }
    col.append(gShort, gLong); if (visit) col.append(visit);
    grid.appendChild(col); body.appendChild(grid);
    var r = el("div", "wk-r"); r.classList.add("wk-in"); r.style.setProperty("--i", 1);
    if (visit) put(visit);
    l.append(body); l.append(h1);
    ov.append(l, r, bar); ov.style.setProperty("--n", idx);
    placeBar(bar);
    var urls = [it.image && it.image.src].concat(it.gallery || []).filter(Boolean).map(sm);
    if (!urls.length) urls = [];
    strip = urls.length ? Strip(r, urls, !phone(), !!hold, function () { rvLay = true; rvTry(); }) : null;
    var fadeL = moreFade(gLong), fadeB = moreFade(body);
    var fit = function () { placeBar(bar); fitName(h1, it.name); fadeL && fadeL(); fadeB && fadeB(); };
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    try { window.dispatchEvent(new Event("wk-render")); } catch (e) {}
  }
  /* ---------- works <-> project: no fade and no wipe, only movement ----------
     In: the cards that were not chosen turn and leave (up or down, by where they are), the chosen picture straightens out and travels to the first
     slot of the picture scroll; the moment it lands it IS that slot, and the text comes in. Out: the same film, played backwards. */
  var origin = null, flyMode = "twist", flyCard = null, meltEl = null, inFlight = null, flTok = 0;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function seg(t, a, b) { return ease(Math.max(0, Math.min(1, (t - a) / (b - a)))); }
  /* back in the gallery: the mode menu (and the logo on a phone) fade back in instead of popping up */
  function airFade() { root.classList.add("wk-fadein"); root.classList.remove("wk-air"); clearTimeout(airFade.t); airFade.t = setTimeout(function () { root.classList.remove("wk-fadein"); }, 800); }
  /* the gallery behind a project that was opened from its address (no card to fly back to): it comes in softly from slightly closer, while the project page clears */
  function stageIn() {
    var cv = document.querySelector("#main canvas"), st = cv && cv.parentElement && cv.parentElement.parentElement;
    if (!st || !st.animate || reduce) return function () {};
    var a = st.animate([{ transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 2200, delay: 150, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    return function () { try { a.cancel(); } catch (e) {} };
  }
  function airOff() { root.classList.add("wk-nt"); root.classList.remove("wk-air"); requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove("wk-nt"); }); }); }
  /* where the first picture of the scroll rests */
  function target(src, cb) {
    var r = ov && ov.querySelector(".wk-r"); if (!r) { cb(null); return; }
    var im = new Image(), done = 0, run = function () {
      if (done) return; done = 1;
      var b = r.getBoundingClientRect(), pad = 12, ar = (im.naturalWidth && im.naturalHeight) ? im.naturalWidth / im.naturalHeight : 4 / 3, tw, th;
      if (phone()) { th = b.height - pad * 2; tw = Math.round(th * ar); } else { tw = b.width - pad * 2; th = Math.round(tw / ar); }
      cb({ left: b.left + pad, top: b.top + pad, width: tw, height: th });
    };
    im.onload = im.onerror = run; im.src = src; if (im.complete) run(); setTimeout(run, 1200);
  }
  /* the slot that shows the project's first picture right now (the scroll may have moved) */
  function slotRect(src) {
    var r = ov.querySelector(".wk-r"), hit = null, any = null, hitEl = null, anyEl = null, f = fname(src);
    [].forEach.call(r ? r.querySelectorAll(".wk-it") : [], function (n) {
      var b = n.getBoundingClientRect(); if (!(b.width > 20 && b.right > 40 && b.left < innerWidth - 40 && b.bottom > 40 && b.top < innerHeight - 40)) return;
      var im = n.querySelector("img"); if (!any) { any = b; anyEl = n; } if (!hit && im && fname(im.currentSrc || im.src) === f) { hit = b; hitEl = n; }
    });
    slotRect.el = hit ? hitEl : anyEl;
    return hit || any;
  }
  /* Twist (drawn on the GPU): the gallery itself plays the move */
  function twFlight(card, rect, back, done, wait) {
    var tok = ++flTok, t0 = 0, D = back ? 1900 : 2400;   /* (the way back is a little shorter: the page has already cleared before it starts) */   /* every way into and out of a project takes about 2.4 s: calm, never rushed */
    var X = window.__twX = { live: true, hold: !back, sel: card, a: back ? 1 : 0, f: back ? 1 : 0, m: back ? 1 : 0, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2, w: rect.width, h: rect.height };
    window.__twFreeze = false;
    requestAnimationFrame(function f(now) {
      if (tok !== flTok) return;
      if (!t0) t0 = now + (wait || 0);
      var k = Math.max(0, Math.min(1, (now - t0) / D)), t = back ? 1 - k : k;
      X.a = seg(t, 0, .55); X.f = seg(t, .12, .55); X.m = seg(t, .45, 1);
      if (k < 1) requestAnimationFrame(f); else { requestAnimationFrame(function () { requestAnimationFrame(function () { if (tok === flTok) X.live = false; }); }); done && done(); }
    });
  }
  /* Grid: one moving picture (transform + a clip that follows the card's shape, so nothing is stretched) */
  function flyBox(big, small, src, back, delay, dur, done) {
    var d = el("div"), pic = new Image(); pic.src = src; pic.decoding = "async";
    /* same layer as the project page (below the navbar) for the whole flight, so the navbar is over the picture from the start and nothing changes when it lands */
    d.style.cssText = "position:fixed;z-index:4;left:" + big.left + "px;top:" + big.top + "px;width:" + big.width + "px;height:" + big.height + "px;overflow:hidden;background:#0b0b0b;pointer-events:none;will-change:transform,clip-path;transform-origin:50% 50%;backface-visibility:hidden";
    pic.style.cssText = "width:100%;height:100%;object-fit:cover;display:block"; d.appendChild(pic); document.body.appendChild(d);
    var cx = big.left + big.width / 2, cy = big.top + big.height / 2, sc = Math.max(small.width / big.width, small.height / big.height);
    var from = { transform: "translate3d(" + (small.left + small.width / 2 - cx) + "px," + (small.top + small.height / 2 - cy) + "px,0) scale(" + sc + ")",
                 clipPath: "inset(" + ((big.height - small.height / sc) / 2) + "px " + ((big.width - small.width / sc) / 2) + "px)" },
        to = { transform: "translate3d(0,0,0) scale(1)", clipPath: "inset(0px 0px)" };
    var a = d.animate(back ? [to, from] : [from, to], { duration: dur, delay: delay || 0, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
    var fin = 0, end = function () { if (fin) return; fin = 1; done && done(); d.remove(); };
    a.onfinish = end; var tm = setTimeout(end, dur + (delay || 0) + 1500);
    return function () { fin = 1; clearTimeout(tm); try { a.cancel(); } catch (e) {} d.remove(); };
  }
  /* Grid: the cards that were not chosen (and the project caption) dissolve where they stand, softly, while the chosen picture waits; only then does
     the picture travel to its place in the project page, and the text comes last. Going back, the picture returns first and the others fade in
     around it. (They used to fly off the screen, which crossed the hover state's lifted, blurred cards and glitched) */
  var gridOut = [];
  function isCard(d) { return d.style && d.style.position === "absolute" && d.style.top === "50%" && d.style.left === "50%" && d.style.zIndex && d.querySelector("img"); }
  function gridAway(card, now) {
    gridOut.forEach(function (d) { if (d === card) d.classList.remove("wk-dz"); });
    gridOut = [];
    if (now) root.classList.add("wk-dzn");
    [].forEach.call(document.querySelectorAll("#main div"), function (d) {
      var cap = d.style && d.style.zIndex === "7000";
      if (d === card || !(cap || isCard(d))) return;
      d.__wkAway = true; d.__jl = null; d.style.translate = d.style.rotate = d.style.scale = "";
      d.classList.add("wk-dzt", "wk-dz"); gridOut.push(d);
    });
    if (now) requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove("wk-dzn"); }); });
  }
  function gridBack(now, from) {
    var g = gridOut; gridOut = [];
    /* coming back: the other cards are not faded in, they open up in their places from the bottom edge, nearest to the landed picture first */
    if (!now && !reduce) {
      var fx = from ? from.left + from.width / 2 : innerWidth / 2, fy = from ? from.top + from.height / 2 : innerHeight / 2;
      g.forEach(function (d) { var r = d.getBoundingClientRect(); d.style.setProperty("--wd", Math.min(320, Math.hypot(r.left + r.width / 2 - fx, r.top + r.height / 2 - fy) * .3).toFixed(0) + "ms"); d.classList.add("wk-dzw"); d.classList.remove("wk-dz", "wk-dzt"); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { g.forEach(function (d) { d.classList.add("wk-dzu"); d.classList.remove("wk-dzw"); }); }); });
      setTimeout(function () { g.forEach(function (d) { d.classList.remove("wk-dzu"); d.style.removeProperty("--wd"); d.__wkAway = false; }); }, 1400);
      return;
    }
    if (now) root.classList.add("wk-dzn");
    g.forEach(function (d) { d.classList.remove("wk-dz"); });
    setTimeout(function () { g.forEach(function (d) { if (!d.classList.contains("wk-dz")) d.classList.remove("wk-dzt"); d.__wkAway = false; }); root.classList.remove("wk-dzn"); }, now ? 40 : 1000);
  }
  /* where the chosen card sits in the gallery (measured with the other cards at home) */
  function homeRect(o) {
    if (o.card && o.card.isConnected) { var r0 = o.card.getBoundingClientRect(); if (r0.width > 20) return r0; }
    var saved = gridOut.map(function (d) { var v = [d.style.transition, d.style.translate, d.style.rotate]; d.style.transition = "none"; d.style.translate = ""; d.style.rotate = ""; return v; });
    var best = null, bd = 1e18, cx = o.rect.left + o.rect.width / 2, cy = o.rect.top + o.rect.height / 2;
    [].forEach.call(document.querySelectorAll("#main div"), function (d) {
      if (!isCard(d)) return; var im = d.querySelector("img"); if (fname(d.dataset.src || im.currentSrc || im.src || "") !== fname(o.src)) return;
      var r = d.getBoundingClientRect(); if (r.width < 20) return;
      var dd = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy); if (dd < bd) { bd = dd; best = r; }
    });
    gridOut.forEach(function (d, k) { d.style.translate = saved[k][1]; d.style.rotate = saved[k][2]; void d.offsetWidth; d.style.transition = saved[k][0]; });
    return best;
  }
  /* the gallery stands still from the click until the picture is back home (on a phone the Twist turns by itself, and the card must return to the very spot it left) */
  var pin = null;
  function pinOn() {
    var K = window.__galK && window.__galK.current; if (!K) return;
    var me = pin = { ox: K.ox, oy: K.oy, tx: K.tx, ty: K.ty };
    requestAnimationFrame(function f() { if (pin !== me) return; var k = window.__galK && window.__galK.current; if (k) { k.ox = me.ox; k.oy = me.oy; k.tx = me.tx; k.ty = me.ty; k.vx = k.vy = 0; } requestAnimationFrame(f); });
  }
  /* the liquid part of the text's arrival: one ripple filter over the text column, strong at first and gone after a moment */
  var liq = null, liqTok = 0;
  function liquidIn() {
    var col = ov && ov.querySelector(".wk-l"); if (!col || reduce) return;
    if (!liq) {
      var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"); svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.setAttribute("aria-hidden", "true"); svg.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
      svg.innerHTML = '<filter id="wk-liq" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.009 0.016" numOctaves="2" seed="5" result="n"/><feOffset in="n" dx="0" dy="0" result="o"/><feDisplacementMap in="SourceGraphic" in2="o" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
      document.body.appendChild(svg); var f = svg.firstChild; liq = { off: f.children[1], map: f.children[2] };
    }
    var tok = ++liqTok, t0 = 0, D = 1700, A = phone() ? 46 : 80;
    col.style.filter = "url(#wk-liq)";
    requestAnimationFrame(function fr(now) {
      if (tok !== liqTok) return; if (!t0) t0 = now;
      var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
      liq.map.setAttribute("scale", (A * (1 - e)).toFixed(2)); liq.off.setAttribute("dy", (-60 * e).toFixed(1)); liq.off.setAttribute("dx", (24 * Math.sin(k * 3)).toFixed(1));
      if (k < 1) requestAnimationFrame(fr); else col.style.filter = "";
    });
  }
  var rvLand = false, rvLay = false;
  function rvTry() { if (rvLand && rvLay && ov) requestAnimationFrame(function () { requestAnimationFrame(function () { if (ov) ov.classList.remove("rv", "fl"); }); }); }
  /* project -> List: the picture scroll slides away to the right, then the project's name flies back to its line in the list */
  /* the chosen name is hidden in the list by its index, not by its element: the list may redraw its rows meanwhile, and a hidden element
     that was replaced left the name on screen twice (the original one drifting under the flying copy) */
  function pick(i) {
    var s = document.getElementById("wk-pick"); if (!s) { s = el("style"); s.id = "wk-pick"; document.head.appendChild(s); }
    s.textContent = i == null ? "" : '#ls-root .ls-row[data-i="' + i + '"]{visibility:hidden!important}';
  }
  /* the names leave at once, unseen (while the project page still covers them), so they never show under the pictures as these go */
  function namesOut() { root.classList.add("lr-snap", "lr-x"); void document.body.offsetWidth; requestAnimationFrame(function () { root.classList.remove("lr-snap"); }); }
  /* ... and come back in from the sides once nothing else is moving over them */
  /* the line of the project that was open: once its title has flown home it simply stays there (it only changes from the title's white back to the
     list's grey); the other names come in around it */
  function stay(i, white) {
    var s = document.getElementById("wk-stay"); if (!s) { s = el("style"); s.id = "wk-stay"; document.head.appendChild(s); }
    s.textContent = i == null ? "" : ':root:root #ls-root .ls-row[data-i="' + i + '"]{translate:0 0!important;opacity:1!important;visibility:visible!important;clip-path:none!important;transition:color .7s cubic-bezier(.4,0,.2,1)!important' + (white ? ";color:#f2f2f2!important" : "") + "}";
  }
  function namesIn() { pick(null); root.classList.add("lr-in"); root.classList.remove("lr-x", "lr-out"); clearTimeout(namesIn.t); namesIn.t = setTimeout(function () { root.classList.remove("lr-in"); }, 1300); }
  function listBack(gone) {
    var h1 = ov.querySelector(".wk-name"), sp = h1 && h1.querySelector("span"), r = ov.querySelector(".wk-r"), name = sp ? sp.textContent.trim().toLowerCase() : "", dead = false, clone = null, row = null;
    ov.classList.add("lout"); if (window.__lsLock) window.__lsLock(3400); namesOut();
    inFlight = function () { dead = true; if (clone) clone.remove(); pick(null); stay(null); root.classList.remove("lr-in", "lr-out", "lr-x"); };
    /* the pictures of the scroll leave to the right one after the other, from the top down; the scroll's own dark ground goes at once, so nothing
       covers the list while they leave (the whole scroll used to slide out as one dark block that hid the list and then vanished) */
    if (r) {
      r.style.background = "transparent"; if (strip && strip.stop) strip.stop();   /* the strip stops turning by itself, or the pictures drift back into view as they go */
      var its = [].filter.call(r.querySelectorAll(".wk-it"), function (n) { var b = n.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight && b.width) return true; n.style.visibility = "hidden"; return false; })
        .sort(function (a, z) { var A = a.getBoundingClientRect(), Z = z.getBoundingClientRect(); return Math.abs(A.top - Z.top) > 4 ? A.top - Z.top : Z.left - A.left; });   /* top first; side by side (the phone's strip), the one nearest the right edge first, so none passes over another */
      /* all travel the same distance at the same pace (enough for the leftmost to leave), so one that sets off later never catches up with the one ahead */
      var far = innerWidth + 40 - Math.min.apply(Math, its.map(function (n) { return n.getBoundingClientRect().left; }).concat([innerWidth]));
      its.forEach(function (n, k) { n.animate([{ translate: "0 0" }, { translate: far + "px 0" }], { duration: 850, delay: k * 120, easing: "cubic-bezier(.55,0,.7,.35)", fill: "forwards" }); });
    }
    setTimeout(function () {
      if (dead || shown) return;
      var best = 1e18, cy = listName ? listName.r.top + listName.r.height / 2 : innerHeight / 2;
      [].forEach.call(document.querySelectorAll("#ls-root .ls-row"), function (n) {
        if (n.textContent.trim().toLowerCase() !== name) return; var b = n.getBoundingClientRect(); if (!b.height || b.bottom < 0 || b.top > innerHeight) return;
        var dd = Math.abs(b.top + b.height / 2 - cy); if (dd < best) { best = dd; row = n; }
      });
      if (!row || !sp) { gone(); namesIn(); return; }
      var sb = sp.getBoundingClientRect(), fs2 = parseFloat(getComputedStyle(h1).fontSize) || 120, rg = document.createRange(); rg.selectNodeContents(row);
      var tr0 = rg.getBoundingClientRect(), tx0 = parseFloat(getComputedStyle(row).translate) || 0, tr = { left: tr0.left - tx0, top: tr0.top, height: tr0.height };
      /* the title travels home alone; the other names come back in from the sides once it has landed, so it never passes over them */
      var k2 = (parseFloat(getComputedStyle(row).fontSize) || 40) / fs2;
      clone = el("div", "", sp.textContent);
      clone.style.cssText = "position:fixed;z-index:4;left:" + sb.left + "px;top:" + sb.top + "px;width:" + (sb.width + 1) + "px;font:400 " + fs2 + 'px/.92 "Anton","Inter Display",Impact,sans-serif;text-transform:uppercase;letter-spacing:0;color:#f2f2f2;overflow-wrap:anywhere;pointer-events:none;transform-origin:0 0;will-change:transform';
      document.body.appendChild(clone); h1.style.visibility = "hidden"; pick(row.dataset.i); ov.classList.add("air");
      var a = clone.animate([{ transform: "translate3d(0,0,0) scale(1)" }, { transform: "translate3d(" + (tr.left - sb.left) + "px," + (tr.top + tr.height / 2 - clone.offsetHeight * k2 / 2 - sb.top) + "px,0) scale(" + k2 + ")" }], { duration: 1300, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
      var fin = 0, end = function () { if (fin || dead) return; fin = 1; var ri = row.dataset.i; stay(ri, true); pick(null); clone.remove(); clone = null; gone(); namesIn();
        requestAnimationFrame(function () { requestAnimationFrame(function () { stay(ri, false); }); }); setTimeout(function () { stay(null); }, 1400); };
      a.onfinish = end; setTimeout(end, 2100);
    }, 800);
  }
  function onScreen(r) { return r && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }
  function show(i) {
    build(); var list = data(); if (i < 0 || i >= list.length) return;
    var was = shown; cur = i; shown = true; closing = 0;
    if (!was) ov.classList.remove("lv");
    if (!was) { lastFocus = document.activeElement; window.__wkOpen = true; root.classList.add("wk-open"); window.dispatchEvent(new Event("ab-toggle")); }
    var ff = flyFrom, fs = flySrc, card = flyCard, mode = flyMode; flyFrom = null;
    var flyOk = !was && ff && fs && !reduce && card && ov.animate;
    if (!was) { rvLand = rvLay = false; ov.classList.add("rv"); ov.classList.toggle("fl", !!flyOk); setTimeout(function () { if (ov) ov.classList.remove("rv", "fl"); }, 4000); }
    render(i, false, flyOk);
    if (was) { ov.classList.add("on"); return; }
    ov.classList.remove("sw");
    if (!flyOk) { origin = null; window.__twFreeze = true; ov.classList.remove("air"); ov.classList.add("on"); rvLand = true; rvTry(); liquidIn(); }
    else {
      var o = origin = { rect: ff, src: fs, mode: mode, card: card, tw: mode === "twist" && !!window.__twGLon };
      ov.classList.add("air", "on"); root.classList.add("wk-air"); window.__wkMove = true; pinOn();
      var land = function () {
        inFlight = null; window.__wkMove = false; if (!shown || origin !== o) return;
        ov.classList.remove("air"); airOff(); if (strip) strip.release(); rvLand = true; rvTry(); liquidIn();
        requestAnimationFrame(function () { requestAnimationFrame(function () { if (shown && origin === o) window.__twFreeze = true; }); });
      };
      inFlight = function () { flTok++; if (mode === "grid") gridBack(true); };
      /* Grid: the other cards start to dissolve at the click itself (they used to wait for the picture to load, half a second of nothing) */
      if (mode === "grid" && !o.tw) gridAway(card);
      target(fs, function (big) {
        if (!shown || origin !== o) return;
        if (!big) { land(); return; }
        if (o.tw) { twFlight(card, big, false, land); inFlight = function () { flTok++; window.__twX = null; }; }
        else if (mode === "list") {
          /* the name goes to its place first, then the picture rises into the scroll, then the text comes */
          /* the other names drift away to the left and the right while the chosen one travels */
          if (window.__lsLock) window.__lsLock(2600);
          if (listRow) pick(listRow.dataset.i);
          root.classList.add("lr-hold"); void document.body.offsetWidth; root.classList.add("lr-x"); root.classList.remove("lr-hold");
          setTimeout(function () { root.classList.remove("lr-x"); pick(null); }, 1500);
          /* the other names drift away first; the chosen one sets off once they are clear of its path, and the picture rises last: nothing crosses anything */
          var h1 = ov.querySelector(".wk-name"), nm = listName, rmName = nameFly(nm, h1, 1350, 600);
          var fin = function () { if (h1 && nm) { h1.classList.add("wk-now"); setTimeout(function () { h1.classList.remove("wk-now"); }, 400); } land(); rmName(); };
          var killL = fs ? flyBox(big, ff, fs, false, 1000, 1400, fin) : (setTimeout(fin, 2000), function () {});
          inFlight = function () { killL(); rmName(); };
        }
        else {
          card.classList.add("wk-hide");
          var kill = flyBox(big, ff, fs, false, 650, 1750, land);   /* the other cards are mostly out of the way before the picture starts to grow: it never spreads over them */
          inFlight = function () { kill(); card.classList.remove("wk-hide"); gridBack(true); };
        }
      });
    }
    setTimeout(function () { if (shown) ov.focus({ preventScroll: true }); }, 60);
  }
  function hide() {
    if (!shown) return; shown = false; cur = -1;
    var o = origin; origin = null;
    window.__wkOpen = false; root.classList.remove("wk-open");
    if (!reduce) { ov.classList.add("lv"); root.classList.add("wk-air"); }
    var gone = function () {
      inFlight = null; window.__wkMove = false; pin = null; if (shown) return;
      /* the Twist starts turning again from still, gently picking up speed (it used to jump straight to full speed) */
      var gk = window.__galK && window.__galK.current; if (gk) gk.factor = 0;
      ov.classList.remove("on", "air", "lout", "lv", "lsink"); root.classList.remove("lr-hold", "lr-out", "lr-x"); airFade(); if (strip) { strip.destroy(); strip = null; }
    };
    if (inFlight) { inFlight(); o = null; window.__twX = null; }   /* Back while the picture was still on its way in: everything snaps home */
    var lb = o && o.mode === "list" && !reduce && !!ov.animate;
    if (lb) listBack(gone);
    if (o && o.mode === "list") o = null;
    var slot = o ? slotRect(o.src) : null;
    /* nothing to fly back to: the page clears while the gallery comes in (about 1.8 s, like every other way back) */
    var soft = function (grid) {
      if (reduce) { if (grid) gridBack(true); gone(); return; }
      window.__wkMove = true; ov.classList.add("air");
      var lsOn = !grid && (window.__galMode === "list" || (function (n) { return n && n.classList.contains("on"); })(document.getElementById("ls-root"))), ti = 0;   /* the list is switched off under an open page, so the mode tells */
      /* back to the List: the names wait until the page has cleared, then come in from the sides (they used to show through the fading page) */
      if (lsOn) { namesOut(); ti = setTimeout(namesIn, 700); }
      var stop = grid ? (gridBack(), function () {}) : lsOn ? function () {} : stageIn(), tm = setTimeout(gone, 2400);
      inFlight = function () { clearTimeout(tm); clearTimeout(ti); stop(); if (grid) gridBack(true); if (lsOn) { root.classList.remove("lr-x", "lr-in"); pick(null); } };
    };
    if (!o || !slot) { window.__twX = null; window.__twFreeze = false; if (o && !o.tw) { o.card.classList.remove("wk-hide"); soft(true); } else if (!lb) soft(false); }
    else {
      ov.classList.add("air"); root.classList.add("wk-air"); window.__wkMove = true;
      /* first the text and the other pictures leave (about 0.55 s), the picture going home staying where it is; only then does it fly, over a clear page,
         so nothing crosses it and nothing fades under it */
      var keep = !reduce && slotRect.el, LEAVE = keep ? 550 : 0, kt = 0;
      if (keep) { keep.classList.add("wk-keep"); ov.classList.add("lsink"); kt = setTimeout(function () { keep.style.visibility = "hidden"; }, LEAVE); }
      if (o.tw && window.__twGLon && o.card.isConnected) {
        twFlight(o.card, slot, true, function () { window.__twX = null; gone(); }, LEAVE);
        inFlight = function () { clearTimeout(kt); flTok++; window.__twX = null; };
      } else {
        window.__twX = null; window.__twFreeze = false;
        var to = homeRect(o);
        if (!onScreen(to)) { o.card.classList.remove("wk-hide"); soft(o.mode === "grid"); }
        else {
          /* the picture goes home first; the other cards close in behind it and arrive only after it has landed, so they never pass over it */
          /* the picture goes home first, over an empty page; the other cards fade in around it only once it has landed (fading in under the moving
             picture, they were crossed by it, and its card showed twice for a moment) */
          var gb = 0, gt2 = 0;
          var kill = flyBox({ left: slot.left, top: slot.top, width: slot.width, height: slot.height }, to, o.src, true, LEAVE, 1500, function () { o.card.classList.remove("wk-hide"); if (o.mode === "grid") gridBack(false, to); gt2 = setTimeout(gone, o.mode === "grid" ? 650 : 0); });
          inFlight = function () { clearTimeout(kt); clearTimeout(gb); clearTimeout(gt2); kill(); o.card.classList.remove("wk-hide"); gridBack(true); };
        }
      }
    }
    window.dispatchEvent(new Event("ab-toggle"));
    if (lastFocus && lastFocus.focus && !(lastFocus.closest && lastFocus.closest('[role="tablist"]'))) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function hashFor(i) { return "#/work/" + slugs(data())[i]; }
  function step(d) {
    var list = data(); if (!shown || !list.length) return;
    var n = (cur + d + list.length) % list.length;
    ov.classList.add("sw");
    setTimeout(function () { history.replaceState(null, "", location.pathname + location.search + hashFor(n)); ov.classList.remove("sw"); retarget(list[n]); show(n); }, 190);
  }
  /* another project was chosen with the arrows: Back now takes this project's picture home to its own card in the gallery (it took the first
     project's picture to the first card). With no such card on screen, Back simply clears the page */
  function retarget(it) {
    var o = origin; if (!o || !it || !it.image || inFlight) return;
    var f = fname(it.image.src); if (fname(o.src) === f) return;
    if (o.mode === "list") { o.src = sm(it.image.src); return; }
    var best = null, bd = 1e18, cx = o.rect.left + o.rect.width / 2, cy = o.rect.top + o.rect.height / 2;
    if (o.mode === "grid") gridBack(true);
    [].forEach.call(document.querySelectorAll("#main div"), function (d) {
      if (!isCard(d)) return; var im = d.querySelector("img"); if (fname(d.dataset.src || (im && (im.currentSrc || im.src)) || "") !== f) return;
      var r = d.getBoundingClientRect(); if (!(r.width > 20) || !onScreen(r)) return;
      var dd = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy); if (dd < bd) { bd = dd; best = d; }
    });
    o.card.classList.remove("wk-hide");
    if (!best) { if (o.mode === "grid") gridOut = []; origin = null; return; }
    var im2 = best.querySelector("img");
    o.card = best; o.rect = best.getBoundingClientRect(); o.src = (im2 && (im2.currentSrc || im2.src)) || best.dataset.src || sm(it.image.src);
    if (o.mode === "grid") { best.classList.add("wk-hide"); gridAway(best, true); }
  }
  function close() {
    if (!shown) return;
    /* Back with the pictures scrolled along: the scroll first glides back until the first picture (the one that goes home) is in its place, and
       only then does the page leave, so the picture always flies home from where it arrived */
    if (strip && strip.home && strip.off() > 2 && !close.homing && !reduce) { close.homing = 1; strip.home(function () { close.homing = 0; close(); }); return; }
    if (close.homing) return;
    if (ownPush) { ownPush = false; history.back(); }
    else { history.replaceState(null, "", location.pathname + location.search); hide(); }
  }
  /* address -> page */
  function route() {
    var m = /^#\/work\/([^\/?#]+)/.exec(location.hash);
    if (!m) { hide(); return; }
    if (!live()) return;
    var i = slugs(data()).indexOf(decodeURIComponent(m[1]));
    if (i >= 0) show(i); else { hide(); history.replaceState(null, "", location.pathname + location.search); }
  }
  /* page -> address */
  var flyFrom = null, flySrc = "";
  function go(it) {
    var list = data(), i = list.findIndex(function (x) { return x.name === it.name && ((x.image && x.image.src) || "") === ((it.image && it.image.src) || ""); });
    if (i < 0) i = list.findIndex(function (x) { return x.name === it.name; }); if (i < 0) return;
    listFrom(list[i]);
    ownPush = true; location.hash = hashFor(i);
  }
  window.__wkGo = go;
  /* List: remember where the clicked name and the picture are, before the list goes away */
  var lastP = [innerWidth / 2, innerHeight / 2], listName = null, listRow = null;
  addEventListener("pointerdown", function (e) { lastP = [e.clientX, e.clientY]; }, true);
  function listFrom(it) {
    listName = null; listRow = null;
    var lr = document.getElementById("ls-root"); if (!lr || getComputedStyle(lr).visibility === "hidden" || flyFrom) return;
    var pic = null; ["ls-pv", "ls-mpv"].forEach(function (id) { var n = document.getElementById(id); if (!n || pic) return; var r = n.getBoundingClientRect(); if (r.width > 40 && r.height > 40 && +getComputedStyle(n).opacity > .2 && r.bottom > 0 && r.top < innerHeight) pic = { el: n, r: r }; });
    var row = null, bd = 1e18, nm = String(it.name).trim().toLowerCase();
    [].forEach.call(lr.querySelectorAll(".ls-row"), function (n) {
      if (n.textContent.trim().toLowerCase() !== nm) return; var r = n.getBoundingClientRect(); if (!r.height || r.bottom < 0 || r.top > innerHeight) return;
      var dd = Math.abs(r.top + r.height / 2 - lastP[1]); if (dd < bd) { bd = dd; row = n; }
    });
    listRow = row;
    if (row) { var rg = document.createRange(); rg.selectNodeContents(row); var tr = rg.getBoundingClientRect(); var rcs = getComputedStyle(row); listName = { text: row.textContent.trim(), r: tr, fs: (parseFloat(rcs.fontSize) || 40) * (parseFloat(rcs.scale) || 1) };   /* the hover swell included: the copy matches the name exactly */ }
    if (pic && it.image && it.image.src) { flyFrom = pic.r; flyCard = pic.el; flyMode = "list"; flySrc = sm(it.image.src); }
    else if (row) { var c = listName.r; flyFrom = { left: c.left + c.width / 2 - 2, top: c.top + c.height / 2 - 1.5, width: 4, height: 3 }; flyCard = row; flyMode = "list"; flySrc = sm((it.image && it.image.src) || ""); }
  }
  /* List: the clicked name travels to where the project's name stands */
  function nameFly(nm, h1, dur, delay) {
    delay = delay || 0;
    var sp = h1.querySelector("span"); if (!sp || !nm) return function () {};
    var rg = document.createRange(); rg.selectNodeContents(sp); var rs = rg.getClientRects(), t = rs[0]; if (!t) return function () {};
    var fs2 = parseFloat(getComputedStyle(h1).fontSize) || 120, k = fs2 / nm.fs, tops = {}, c = el("div", "", nm.text);
    [].forEach.call(rs, function (r) { tops[Math.round(r.top)] = 1; });
    var base = "position:fixed;z-index:4;font-family:\"Anton\",\"Inter Display\",Impact,sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:0;color:#f2f2f2;pointer-events:none;will-change:transform;";
    if (Object.keys(tops).length > 1) {
      /* a name that takes two lines on the project page first breaks into those lines where it stands, and only then travels */
      var sb = sp.getBoundingClientRect();
      c.style.cssText = base + "left:" + nm.r.left + "px;top:0;width:" + (sb.width / k + 1) + "px;font-size:" + nm.fs + "px;line-height:.92;white-space:normal;overflow-wrap:anywhere;transform-origin:0 0";
      document.body.appendChild(c);
      var top = nm.r.top + nm.r.height / 2 - c.offsetHeight / 2; c.style.top = top + "px";
      c.animate([{ transform: "translate3d(0,0,0) scale(1)" }, { transform: "translate3d(" + (sb.left - nm.r.left) + "px," + (sb.top - top) + "px,0) scale(" + k + ")" }], { duration: dur, delay: Math.max(320, delay), easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
    } else {
      c.style.cssText = base + "left:" + nm.r.left + "px;top:" + nm.r.top + "px;height:" + nm.r.height + "px;font-size:" + nm.fs + "px;line-height:" + nm.r.height + "px;white-space:nowrap;transform-origin:0 50%";
      document.body.appendChild(c);
      c.animate([{ transform: "translate3d(0,0,0) scale(1)" }, { transform: "translate3d(" + (t.left - nm.r.left) + "px," + (t.top + t.height / 2 - (nm.r.top + nm.r.height / 2)) + "px,0) scale(" + k + ")" }], { duration: dur, delay: delay, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
    }
    return function () { c.remove(); };
  }

  /* a click on a card in Twister or Grid opens the page (a drag does not); in Grid the highlighted (lifted) project opens */
  function cardOf(t) {
    for (var n = t; n && n !== document.body; n = n.parentElement) {
      if (n.tagName === "DIV" && n.style && n.style.position === "absolute" && n.style.top === "50%" && n.style.left === "50%" && n.style.zIndex && n.closest("#main")) return n;
    }
    return null;
  }
  document.addEventListener("click", function (e) {
    if (shown || !e.target || !e.target.closest) return;
    if (e.target.closest("#ls-root,[role='tablist'],nav,#wk")) return;
    /* only a click on the gallery itself opens a project: closing the About card by clicking beside it used to fall through to the highlighted Grid
       card and open it, and a click while the mode is still changing opened a project in the middle of the change */
    if (!e.target.closest("#main") || e.target.closest("#about-backdrop,#about-sheet") || window.__abOpen || window.__modeMove) return;
    var c = cardOf(e.target);
    if (!c) {   /* any card under the pointer, by its box (Grid / Twister layers can sit above the card) */
      var hit = null, hz = -1; [].forEach.call(document.querySelectorAll("#main div"), function (d) {
        if (!(d.style && d.style.position === "absolute" && d.style.top === "50%" && d.style.left === "50%" && d.style.zIndex && d.querySelector("img"))) return;
        var r = d.getBoundingClientRect(), z = parseFloat(d.style.zIndex) || 0;
        if (r.width > 20 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && z >= hz) { hit = d; hz = z; } });
      c = hit;
    }
    if (!c) {   /* Grid: the card lifted to the centre is drawn by the gallery above the others, so the click lands on its layer, not on the card box */
      var all = document.querySelectorAll("#main div");
      for (var k = 0; k < all.length && !c; k++) { var d = all[k], z = d.style && parseFloat(d.style.zIndex);
        if (z >= 8000 && z < 10000 && d.style.position === "absolute" && d.style.top === "50%" && d.querySelector("img")) c = d; }   /* the highlighted project opens, wherever on the grid the click is */
    }
    if (!c) return;
    /* a drag is not a click: measured from this press (the gallery's own drag counter can be left over from an earlier drag in another mode) */
    if (Math.hypot(e.clientX - lastP[0], e.clientY - lastP[1]) > 8) { e.preventDefault(); return; }
    var im = c.querySelector("img"), f = fname(c.dataset.src || (im && (im.currentSrc || im.src)) || ""), list = data(), it = null;
    for (var i = 0; i < list.length; i++) if (list[i].image && fname(list[i].image.src) === f) { it = list[i]; break; }
    if (!it) return;
    flyFrom = c.getBoundingClientRect(); flyCard = c; flyMode = window.__twGLon ? "twist" : "grid"; flySrc = (im && (im.currentSrc || im.src)) || c.dataset.src || "";
    e.preventDefault(); e.stopPropagation(); go(it);
  }, true);

  function start() {
    addEventListener("hashchange", route);
    addEventListener("intro-done", function () { if (!shown) route(); });   /* a project address opened directly: show it the moment the loader leaves */
    /* the site's own router must not see our Back / Forward steps: it re-renders the gallery on them, which reshuffles the Grid under the returning picture */
    addEventListener("popstate", function (e) { if (shown || /^#\/work\//.test(location.hash)) e.stopImmediatePropagation(); route(); }, true);
    addEventListener("cms-change", function () { if (shown) { var list = data(); if (cur >= list.length) hide(); else render(cur); } });
    /* a shared address opens its page as soon as the loader is gone */
    var t = setInterval(function () { if (live() && window.__cmsItems) { clearInterval(t); route(); } }, 250);
    setTimeout(function () { clearInterval(t); }, 30000);
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
})();
