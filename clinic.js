// Clinic details live in one place. Fill these in and every page updates.
var CLINIC = { phone: "604-875-8889", fax: "604-879-9154", email: "info@drtalany.com" };

(function () {
  document.querySelectorAll("[data-fill]").forEach(function (el) {
    var v = CLINIC[el.getAttribute("data-fill")];
    if (v && el.textContent.trim() !== v) el.textContent = v; // leaves tap-to-call links alone
  });
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* Header: clear over the hero, solid once you scroll */
  var header = document.querySelector(".site-header");
  function onScroll() { header.classList.toggle("scrolled", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Menu */
  var btn = document.querySelector(".menu-btn"), menu = document.getElementById("menu");
  function setMenu(open) {
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", open);
    header.classList.toggle("menu-open", open);
  }
  btn.addEventListener("click", function () { setMenu(menu.hidden); });
  window.addEventListener("resize", function () { if (!menu.hidden && !btn.offsetParent) setMenu(false); });   // full top bar showing: close the menu
  menu.addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
  // George, 22 Dec 2026: an open menu goes away as soon as the page is scrolled
  var menuY = 0;
  btn.addEventListener("click", function () { menuY = window.scrollY; });
  window.addEventListener("scroll", function () { if (!menu.hidden && Math.abs(window.scrollY - menuY) > 24) setMenu(false); }, { passive: true });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); btn.focus(); } });

  /* Tabs (home page) */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(next); next.focus();
    });
  });
  document.querySelectorAll("[data-tab]").forEach(function (a) {
    a.addEventListener("click", function () { selectTab(document.getElementById("tab-" + a.getAttribute("data-tab"))); });
  });

  /* Slide-in on scroll: anything with class "reveal" comes in once it is on screen. */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  }

  // Rotating lines
  document.querySelectorAll("[data-rotator]").forEach(function (box) {
    var lines = box.querySelectorAll(".rot-line"), n = 0, timer = null;
    function show(k) {
      lines[n].classList.remove("is-on");
      n = (k + lines.length) % lines.length;
      lines[n].classList.add("is-on");
      var by = box.querySelector(".rot-by"); if (by && lines[n].dataset.by) by.textContent = lines[n].dataset.by;
    }
    function start() { if (!reduce && !timer) timer = setInterval(function () { show(n + 1); }, 5000); }
    function stop() { clearInterval(timer); timer = null; }
    box.querySelector("[data-next]").addEventListener("click", function () { stop(); show(n + 1); start(); });
    box.querySelector("[data-prev]").addEventListener("click", function () { stop(); show(n - 1); start(); });
    box.addEventListener("mouseenter", stop); box.addEventListener("mouseleave", start);
    box.addEventListener("focusin", stop); box.addEventListener("focusout", start);
    start();
  });

  // Hero mosaic: start each tile at a different point in the clip
  document.querySelectorAll('.hero-mosaic video').forEach(function (v) {
    var o = parseFloat(v.dataset.offset || 0);
    var set = function () { try { v.currentTime = o % (v.duration || 9); } catch (e) {} v.play().catch(function () {}); };
    if (v.readyState >= 1) set(); else v.addEventListener('loadedmetadata', set, { once: true });
  });

  // Video box: plays its clips in turn, forever. The next clip starts 1 second before the current one ends and fades in on top
  // of it, so both keep moving and the box never shows black. With reduced motion, CSS shows a still instead.
  document.querySelectorAll('.vbox').forEach(function (box) {
    var vids = [].slice.call(box.querySelectorAll('video')), cur = 0, busy = false;
    if (!vids.length) return;
    if (reduce) { vids.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); }); return; }
    function tryPlay() { var v = vids[cur]; if (v.paused && !v.ended && !busy) { var p = v.play(); if (p) p.catch(function () {}); } }
    function swap() {
      if (busy || vids.length < 2) return; busy = true;
      var was = vids[cur], k = (cur + 1) % vids.length, now = vids[k];
      now.currentTime = 0;
      Promise.resolve(now.play()).then(function () {
        now.classList.add('is-in');
        setTimeout(function () { was.classList.remove('is-on'); now.classList.add('is-on'); now.classList.remove('is-in'); was.pause(); cur = k; busy = false; }, 1050);
      }).catch(function () { busy = false; });
    }
    vids.forEach(function (v, i) {
      v.muted = true;
      v.addEventListener('timeupdate', function () { if (i === cur && v.duration && v.duration - v.currentTime <= 1.15) swap(); });
      v.addEventListener('ended', function () { if (i === cur) swap(); });
    });
    ['pageshow', 'pointerdown', 'touchstart', 'scroll'].forEach(function (n) { window.addEventListener(n, tryPlay, { passive: true }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { if (vids[cur].ended) swap(); else tryPlay(); } });
  });
})();

/* Hero video: the still shows when motion is reduced; if playback is refused or stalls, keep trying instead of giving up */
(function () {
  var v = document.querySelector('.hero-video'); if (!v) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.preload = 'none'; v.pause(); v.classList.add('is-off'); return; }
  v.muted = true; v.defaultMuted = true;
  v.addEventListener('playing', function () { v.classList.remove('is-off'); v.setAttribute('data-live', ''); });
  // phone turned sideways or window resized: switch to the version framed for that width
  var narrow = window.matchMedia('(max-width: 600px)');
  if (narrow.addEventListener) narrow.addEventListener('change', function () { v.load(); var p = v.play(); if (p) p.catch(function () {}); });
  function go() {
    if (!v.paused && !v.ended) return;
    if (v.error || v.networkState === 3) { try { v.load(); } catch (e) {} }
    var p = v.play(); if (p && p.catch) p.catch(function () { if (v.currentTime === 0) v.classList.add('is-off'); });
  }
  go();
  ['canplay', 'stalled', 'suspend'].forEach(function (n) { v.addEventListener(n, go); });
  ['pageshow', 'focus', 'pointerdown', 'touchstart', 'keydown', 'scroll'].forEach(function (n) { window.addEventListener(n, go, { passive: true }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) go(); });
  setInterval(function () { if (!document.hidden) go(); }, 4000);
})();

/* Polaris Vision: the stage sticks and each part of the logo is pointed out as you scroll */
(function () {
  var sec = document.getElementById('polaris'); if (!sec) return;
  var track = sec.querySelector('.pv-track'); if (!track || !window.CSS || !CSS.supports('position', 'sticky')) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var steps = sec.querySelectorAll('.pv-step'), dots = sec.querySelectorAll('.pv-dots i'), n = steps.length, cur = -1, tick = false;
  sec.classList.add('pv-on');
  function set(i) {
    if (i === cur) return; cur = i; sec.setAttribute('data-step', i);
    for (var k = 0; k < n; k++) { steps[k].classList.toggle('is-on', k === i); if (dots[k]) dots[k].classList.toggle('is-on', k === i); }
  }
  var want = 0, pace = 0, HOLD = 650;                 // each point stays up at least this long, so one big swipe can't skip any
  function walk() {
    pace = 0; if (want === cur) return;
    set(cur + (want > cur ? 1 : -1));
    if (want !== cur) pace = setTimeout(walk, HOLD);
  }
  function upd() {
    tick = false;
    var r = track.getBoundingClientRect(), span = r.height - window.innerHeight;
    var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    want = Math.min(n - 1, Math.floor(p * n * 0.999));
    if (cur < 0 || r.bottom < 0 || r.top > window.innerHeight) { clearTimeout(pace); pace = 0; set(want); return; }
    if (want !== cur && !pace) { set(cur + (want > cur ? 1 : -1)); pace = setTimeout(walk, HOLD); }
  }
  function req() { if (!tick) { tick = true; requestAnimationFrame(upd); } }
  window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', req); upd();
})();

/* Training timeline: the line fills and each point lights as the row scrolls up the screen */
(function () {
  var tl = document.querySelector('[data-timeline]'); if (!tl) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var list = tl.querySelector('.tl-list'), items = [].slice.call(tl.querySelectorAll('.tl-item')), tick = false;
  var now = 0, want = 0, last = 0, going = false, FULL = 1500;      // ms: the line never fills faster than this, however fast you scroll
  tl.classList.add('tl-live');
  function draw() {
    var n = items.length;
    list.style.setProperty('--tl', (now * 100).toFixed(1) + '%');
    items.forEach(function (it, i) { it.classList.toggle('on', now >= i / (n - 1) - 0.02 && now > 0.02); });
  }
  function glide(t) {
    var step = Math.min(200, t - last) / FULL; last = t;
    now = Math.abs(want - now) <= step ? want : now + (want > now ? step : -step);
    draw(); going = now !== want; if (going) requestAnimationFrame(glide);
  }
  function run() {
    tick = false;
    var r = list.getBoundingClientRect(), from = innerHeight * 0.9, left = document.documentElement.scrollHeight - innerHeight - scrollY;
    var to = Math.max(innerHeight * 0.42, Math.min(r.top - left, from - 80));       // always finishes, even near the end of the page
    want = Math.max(0, Math.min(1, (from - r.top) / (from - to)));
    if (!going && want !== now) { going = true; last = performance.now(); requestAnimationFrame(glide); }
  }
  function ask() { if (!tick) { tick = true; requestAnimationFrame(run); } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); run();
})();

/* Patient reviews video: fetched only as the section comes near the screen, so it never slows the page. Runs on its own,
   separate from the rotating reviews. With reduced motion it is never fetched and the still shows. */
(function () {
  var v = document.querySelector(".rot-media video[data-wide]"); if (!v) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.removeAttribute("autoplay"); return; }
  var small = window.matchMedia("(max-width: 600px)"), on = false;
  function play() { if (on && v.paused) { var p = v.play(); if (p) p.catch(function () {}); } }
  function load() { on = true; v.muted = true; v.src = small.matches ? v.dataset.phone : v.dataset.wide; play(); }
  function near() { if (!on) load(); }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); near(); } }, { rootMargin: "900px 0px" });
    io.observe(v.parentNode);
  } else window.addEventListener("load", near);
  if (small.addEventListener) small.addEventListener("change", function () { if (on) load(); });
  v.addEventListener("canplay", play);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) play(); });
  document.addEventListener("touchstart", play, { passive: true }); // phones in low-power mode refuse autoplay until a touch
})();

/* Values carousel (about page): native sideways scrolling, so swipe works; the arrows move one card and grey out at each end. */
(function () {
  document.querySelectorAll("[data-slider]").forEach(function (box) {
    var track = box.querySelector(".values-track"), prev = box.querySelector("[data-prev]"), next = box.querySelector("[data-next]");
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function step() { var c = track.children; return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : track.clientWidth; }
    function go(d) { track.scrollTo({ left: (Math.round(track.scrollLeft / step()) + d) * step(), behavior: calm ? "auto" : "smooth" }); }
    function mark() {
      prev.setAttribute("aria-disabled", track.scrollLeft < 8);
      next.setAttribute("aria-disabled", track.scrollLeft > track.scrollWidth - track.clientWidth - 8);
    }
    prev.addEventListener("click", function () { go(-1); }); next.addEventListener("click", function () { go(1); });
    track.addEventListener("scroll", mark, { passive: true }); window.addEventListener("resize", mark); mark();
  });
})();

/* Scroll effects: cataract scene, numbered steps, home steps, Polaris star, reading line. One scroll listener for all.
   Skipped when the device asks for less motion; the pages read normally without them. */
(function () {
  if (!window.requestAnimationFrame || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var jobs = [], tick = false, all = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  var lens = document.querySelector('[data-lens]');
  if (lens && window.CSS && CSS.supports('position', 'sticky')) {
    var track = lens.querySelector('.lv-track'), ls = all('.lv-step', lens), n = ls.length; lens.classList.add('lv-on');
    jobs.push(function (vh) {
      var r = track.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - vh)) * n, i = Math.min(n - 1, Math.floor(p * 0.999));
      ls.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
      lens.style.setProperty('--fog', clamp((p - 0.75) / 0.9).toFixed(3));
      lens.style.setProperty('--blur', (clamp((p - 0.75) / 0.9) * (1 - clamp((p - 3.2) / 0.35))).toFixed(3)); /* light stays unfocused until the new lens is in */
      lens.style.setProperty('--out', clamp((p - 2.05) / 0.6).toFixed(3));
      lens.style.setProperty('--new', clamp((p - 2.95) / 0.55).toFixed(3));
    });
  }
  all('ol.steps').forEach(function (ol) {
    var li = all('li', ol); ol.classList.add('st-on');
    function size() { li.forEach(function (el, i) { if (i) el.style.setProperty('--up', Math.max(0, li[i - 1].offsetHeight - 26 - li[i - 1].querySelector('.n').offsetHeight) + 'px'); }); }
    size(); addEventListener('resize', size); addEventListener('load', size);
    jobs.push(function (vh) {
      var y = vh * 0.68;
      li.forEach(function (el, i) {
        var t = el.offsetParent ? el.getBoundingClientRect().top + 26 : 1e5, up = i ? li[i - 1].offsetHeight : 1;
        if (i) el.style.setProperty('--f', clamp((y - (t - up)) / up).toFixed(3));
        el.classList.toggle('on', t < y);
      });
    });
  });
  var s3 = document.querySelector('.steps3-grid');
  if (s3) {
    var c = all('li', s3); s3.classList.add('s3-on');
    jobs.push(function (vh) {
      var stacked = c[1].offsetTop > c[0].offsetTop + 10, p = (vh * 0.86 - s3.getBoundingClientRect().top) / (vh * 0.5) * c.length;
      c.forEach(function (el, i) { el.style.setProperty('--f', clamp(stacked ? (vh * 0.8 - el.getBoundingClientRect().top) / (vh * 0.3) : p - i).toFixed(3)); });
    });
  }
  var pt = document.querySelector('.pteaser');
  if (pt) {
    var line = pt.querySelector('.pt-line'), words = [];
    [].slice.call(line.childNodes).forEach(function (nd) {
      if (nd.nodeType !== 3) return;
      var f = document.createDocumentFragment();
      nd.textContent.split(/( +)/).forEach(function (w) { if (!w.trim()) { f.appendChild(document.createTextNode(w)); return; } var sp = document.createElement('span'); sp.className = 'w'; sp.textContent = w; f.appendChild(sp); words.push(sp); });
      line.replaceChild(f, nd);
    });
    pt.classList.add('nth-on'); var mark = pt.querySelector('.pteaser-mark');
    jobs.push(function (vh) {
      var a = clamp((vh - mark.getBoundingClientRect().top) / (vh * 0.62)), e = 1 - a;
      pt.style.setProperty('--turn', (-150 * e * e * Math.cos(a * 5)).toFixed(1) + 'deg');
      var q = clamp((vh * 0.92 - line.getBoundingClientRect().top) / (vh * 0.3));
      words.forEach(function (w, i) { w.classList.toggle('on', q * words.length > i + 0.2); });
    });
  }
  if (document.querySelector('ol.steps')) {
    var bar = document.createElement('span'), head = document.querySelector('.site-header'); bar.className = 'read-bar'; bar.setAttribute('aria-hidden', 'true'); head.appendChild(bar);
    jobs.push(function (vh) { bar.style.transform = 'scaleX(' + clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - vh)).toFixed(4) + ')'; });
  }
  if (!jobs.length) return;
  function run() { tick = false; var vh = innerHeight; jobs.forEach(function (j) { j(vh); }); }
  function ask() { if (!tick) { tick = true; requestAnimationFrame(run); } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask); run();
})();
