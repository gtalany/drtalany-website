/* Trial: cataract scroll scene and lens vision simulator. No libraries. Draws only while in view. */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t * t * (3 - 2 * t); }

  (function cataract() {
    var root = document.querySelector('[data-cx]'); if (!root || calm.matches || !(window.CSS && CSS.supports('position', 'sticky'))) return;
    var track = root.querySelector('.cx-track'), steps = [].slice.call(root.querySelectorAll('.cx-step')), n = steps.length;
    var see = root.querySelector('.cx-see1'), bar = root.querySelector('.cx-bar i');
    var dots = [].slice.call(root.querySelectorAll('.cx-dots circle')).map(function (d) { return [d, +d.getAttribute('data-x'), +d.getAttribute('data-y')]; });
    var frame = 0, last = -1;
    root.classList.add('cx-on');
    function paint() {
      frame = 0;
      var r = track.getBoundingClientRect(), vh = innerHeight; if (r.bottom < -100 || r.top > vh + 100) return;
      var f = clamp(-r.top / Math.max(1, r.height - vh)), P = f * n; if (Math.abs(P - last) < .0005) return; last = P;
      var into = 1, p = P;
      var i = Math.min(n - 1, Math.floor(p * .999));
      steps.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
      var c = ease(clamp((p - .85) / 2.9)), out = ease(clamp((p - 4.25) / .6)), neu = ease(clamp((p - 5.1) / .5));
      var tool = clamp((p - 4) / .25) * (1 - clamp((p - 4.9) / .2)), sight = c * (1 - neu);
      var s = root.style;
      s.setProperty('--outs', (1 + into * into * 11).toFixed(3)); s.setProperty('--outo', (1 - clamp((into - .55) / .4)).toFixed(3)); s.setProperty('--outv', into > .97 ? 'hidden' : 'visible');
      s.setProperty('--ino', clamp((into - .6) / .4).toFixed(3)); s.setProperty('--ins', (.82 + .18 * into).toFixed(3));
      s.setProperty('--c', c.toFixed(3)); s.setProperty('--sc', (c * (1 - out)).toFixed(3)); s.setProperty('--gapv', (out * (1 - neu)).toFixed(3));
      s.setProperty('--out', out.toFixed(3)); s.setProperty('--new', neu.toFixed(3)); s.setProperty('--tool', tool.toFixed(3));
      s.setProperty('--i1', clamp(c / .42).toFixed(3)); s.setProperty('--i2', clamp((c - .38) / .5).toFixed(3)); s.setProperty('--i3', out.toFixed(3)); s.setProperty('--i4', neu.toFixed(3));
      s.setProperty('--lab', (1 - clamp((p - .7) / .3)).toFixed(3)); s.setProperty('--zoom', (clamp((p - .9) / .3) * (1 - clamp((p - 3.9) / .2))).toFixed(3));
      dots.forEach(function (d) { d[0].setAttribute('transform', 'translate(' + (d[1] * c).toFixed(1) + ' ' + (d[2] * c).toFixed(1) + ')'); d[0].style.fill = c > .5 ? '#f3d58c' : ''; });
      see.style.opacity = sight.toFixed(3); bar.style.transform = 'scaleY(' + f.toFixed(4) + ')';
    }
    function ask() { if (!frame) frame = requestAnimationFrame(paint); }
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', function () { last = -1; ask(); }); paint();
  })();

  (function simulator() {
    var root = document.querySelector('[data-sim]'); if (!root) return;
    /* blur at each distance (0 sharp to 6 very blurred), rings and rays around lights at night. A rough picture, not a measurement. */
    var LENS = [{ far: 0, mid: 2.5, near: 5.6, halo: 0, star: .05 }, { far: 0, mid: .35, near: 2.5, halo: .12, star: .5 }, { far: .3, mid: .55, near: .35, halo: .85, star: .3 }, { far: 0, mid: 2.5, near: 5.6, halo: 0, star: .05 }];
    var scene = root.querySelector('.vs-scene'), all = function (q) { return [].slice.call(root.querySelectorAll(q)); }, zones = { far: all('.vs-far'), mid: all('.vs-mid'), near: all('.vs-near') };
    var tabs = [].slice.call(root.querySelectorAll('.vs-tabs button')), rows = [].slice.call(root.querySelectorAll('.vs-meter dd'));
    var twin = [].slice.call(document.querySelectorAll('.lo-choices button')), state = { lens: 0, scene: 'home', time: 'day', glasses: 'off', astig: 'fixed' };
    function word(b, glasses) { return b < .7 ? (glasses ? 'Clear with glasses' : 'Clear') : b < 3 ? 'A little soft' : 'Blurry'; }
    function draw() {
      var L = LENS[state.lens], k = scene.clientWidth / 900, ast = state.astig === 'left';
      ['far', 'mid', 'near'].forEach(function (z, i) {
        var on = state.glasses === 'on', g = on && z !== 'far' && L[z] > .7, b = !on ? L[z] : z === 'near' ? 0 : z === 'mid' ? Math.min(L.mid, .6) : L.far + 2.4; /* reading glasses: clear up close, better at arm's length, blurry far away */
        var shown = b + (ast ? 1.1 : 0);
        /* anything the meter calls Clear is drawn fully sharp: a tiny blur made iPhones redraw the whole picture soft (George, 23 Dec 2026) */
        var f = (b >= .7 ? 'blur(' + (b * k).toFixed(2) + 'px) ' : '') + (ast ? 'url(#vs-astig)' : '') || 'none'; zones[z].forEach(function (el) { el.style.filter = f; });
        rows[i].querySelector('i').style.setProperty('--v', Math.max(.08, 1 - shown / 6.4).toFixed(2));
        rows[i].querySelector('span').textContent = word(shown, g && !ast);
      });
      scene.setAttribute('data-time', state.time); scene.setAttribute('data-scene', state.scene);
      scene.style.setProperty('--halo', L.halo); scene.style.setProperty('--star', Math.min(1, L.star + (ast ? .45 : 0)));
      tabs.forEach(function (b, i) { b.setAttribute('aria-pressed', i === state.lens); });
      [].forEach.call(root.querySelectorAll('[data-set]'), function (b) { b.setAttribute('aria-pressed', state[b.getAttribute('data-set')] === b.getAttribute('data-v')); });
    }
    tabs.forEach(function (b, i) { b.addEventListener('click', function () { state.lens = i; draw(); if (twin[i] && twin[i].getAttribute('aria-pressed') !== 'true') twin[i].click(); }); });
    twin.forEach(function (b, i) { b.addEventListener('click', function () { state.lens = i; draw(); }); });
    root.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-set]'); if (!b) return; state[b.getAttribute('data-set')] = b.getAttribute('data-v'); draw(); });
    addEventListener('resize', draw); draw();
  })();
})();
