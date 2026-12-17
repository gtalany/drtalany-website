/* Twilight harbour and lens options. Adapted from ChatGPT's Polaris-Claude package. No libraries; draws only while you scroll. */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function clamp(v) { return Math.min(1, Math.max(0, v)); }

  (function harbour() {
    var scene = document.querySelector('.tw-vista'); if (!scene) return;
    var photo = scene.querySelector('.tw-photo'), canvas = scene.querySelector('canvas'), c = canvas.getContext('2d');
    var way = document.querySelector('.tw-b .pv-track'), sky = scene.parentNode;
    var range = document.getElementById('tw-clarity'), note = document.querySelector('.tw-note'), blurred = '';
    var stars = []; for (var i = 0; i < 220; i++) stars.push([Math.random() * 6.283, Math.random(), Math.random(), Math.random()]);
    var w, h, frame = 0, now = 0, seen = false;

    function focus() {
      var b = 1 - range.value / 100;
      blurred = b ? 'blur(' + b * 11 + 'px) saturate(' + (1 - b * .57) + ') contrast(' + (1 - b * .43) + ')' : '';
      scene.style.filter = blurred; note.hidden = !b; range.setAttribute('aria-valuetext', range.value + '% clarity');
    }
    range.addEventListener('input', focus);
    document.getElementById('tw-restore').addEventListener('click', function () { range.value = 100; focus(); range.focus(); });

    function size() {
      w = sky.clientWidth; h = sky.clientHeight; var s = Math.min(1.6, window.devicePixelRatio || 1);
      canvas.width = w * s; canvas.height = h * s; c.setTransform(s, 0, 0, s, 0, 0); seen = false; paint();
    }
    function glint(x, y, r, a) {
      if (a <= 0) return;
      c.save(); c.translate(x, y); c.globalAlpha = a;
      var f = c.createRadialGradient(0, 0, 0, 0, 0, r * 2);
      f.addColorStop(0, '#fff'); f.addColorStop(.13, '#acf6ff99'); f.addColorStop(.38, '#4cbbff33'); f.addColorStop(1, '#3195ff00');
      c.fillStyle = f; c.fillRect(-r * 2, -r * 2, 4 * r, 4 * r); c.fillStyle = '#fff';
      for (var i = 0; i < 8; i++) { var l = i % 2 ? .45 * r : r; c.beginPath(); c.moveTo(0, -l); c.lineTo(l * .052, 0); c.lineTo(-l * .052, 0); c.fill(); c.rotate(Math.PI / 4); }
      c.restore();
    }
    function night(t, drop, bright) {
      c.clearRect(0, 0, w, h);
      var small = w <= 860, pH = photo.clientHeight, pW = Math.max(w, pH * 2), fH = pW / 2;
      var x0 = (w - pW) * (small ? .755 : w <= 970 ? .59 : .65), y0 = h - pH + (pH - fH) * (w <= 970 ? .5 : .53) + drop;
      var sx = x0 + pW * .739, sy = y0 + fH * .441, a = Math.sin(Math.PI * t);
      c.globalCompositeOperation = 'lighter';
      stars.forEach(function (p) {
        c.fillStyle = 'rgba(188,232,255,' + p[3] * .74 + ')'; c.beginPath(); c.arc(p[1] * w, p[2] * h * (.33 + .5 * t), .25 + .85 * p[3], 0, 7); c.fill();
        if (t > 0 && t < 1) {
          var R = Math.pow(t, 1.4) * (.14 + p[1]) * Math.max(w, h), dx = Math.cos(p[0]) * R, dy = Math.sin(p[0]) * R, k = 1 - .074 * t;
          c.strokeStyle = 'rgba(173,231,255,' + a * p[2] * .86 + ')'; c.lineWidth = .4 + p[3] * 1.5; c.beginPath(); c.moveTo(sx + dx, sy + dy); c.lineTo(sx + dx * k, sy + dy * k); c.stroke();
        }
      });
      glint(sx, sy, 10 + a * a * 68, .86); glint(x0 + pW * .652, y0 + fH * .181, 12 + 24 * a, small && !bright ? .12 : .94);      // on phones this star sits behind the opening words, so keep it faint there
      c.globalCompositeOperation = 'source-over';
    }
    function paint() {
      frame = 0;
      var r = way.getBoundingClientRect(), dist = r.height - h, near = r.top < innerHeight + 100 && r.bottom > -100;
      if (!near) { seen = false; return; }
      var at = calm.matches || dist < 1 ? 0 : clamp(-r.top / dist) * 6;    // which of the six points we are at
      var want = at < 3 ? clamp((at - .35) / .8) : 1 - clamp((at - 4.75) / .7);
      now = seen ? now + (want - now) * .14 : want; seen = true; if (Math.abs(want - now) < .002) now = want;
      var e = now * now * (3 - 2 * now), drop = e * h * .5;                // the view tilts up from the boat to the stars
      photo.style.transform = 'translateY(' + drop + 'px)'; night(now, drop, at > 3); scene.style.opacity = 1 - .3 * e;
      if (now !== want) ask();
    }
    function ask() { if (!frame) frame = requestAnimationFrame(paint); }
    addEventListener('scroll', ask, { passive: true }); addEventListener('load', size); calm.addEventListener('change', size);
    if (window.ResizeObserver) new ResizeObserver(size).observe(sky); else addEventListener('resize', size);
    focus(); size();
  })();

  (function lenses() {
    var root = document.querySelector('.lo'); if (!root) return;
    var buttons = [].slice.call(root.querySelectorAll('.lo-choices button')), answers = [].slice.call(root.querySelectorAll('.lo-answer'));
    var halo = root.querySelector('.lo-halo'), img = root.querySelector('.lo-orb img'), frame = 0;
    root.classList.add('lo-on');
    function pick(n) { buttons.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n); answers[i].classList.toggle('is-on', i === n); }); }
    buttons.forEach(function (b, n) {
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-pressed') === 'true') return; pick(n);
        if (calm.matches || !halo.animate) return;
        answers[n].animate([{ opacity: .2, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
        halo.animate([{ opacity: 1, boxShadow: '0 0 90px #a3ffff70', transform: 'scale(.53)' }, { opacity: .1, transform: 'scale(1.3)' }], { duration: 800, easing: 'ease-out' });
      });
    });
    pick(0);
    function turn() {
      frame = 0; var r = root.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
      img.style.transform = calm.matches ? 'none' : 'rotate(' + (clamp((innerHeight - r.top) / (innerHeight + r.height)) - .5) * 95 + 'deg)';
    }
    function ask() { if (!frame) frame = requestAnimationFrame(turn); }
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); calm.addEventListener('change', ask); turn();
  })();
})();
