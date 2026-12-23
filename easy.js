/* Easy reading view: white background, dark text, larger type. The choice stays on this device only. */
(function () {
  var K = 'easy-reading', R = document.documentElement, on = false;
  try { on = localStorage.getItem(K) === '1'; } catch (e) {}
  if (on) R.classList.add('easy');
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="14" r="3.6"/><circle cx="17.5" cy="14" r="3.6"/><path d="M10.1 13.4c1.2-1 2.6-1 3.8 0M2.9 13.2 5 6.8c.3-.9 1-1.3 1.9-1.3M21.1 13.2 19 6.8c-.3-.9-1-1.3-1.9-1.3"/></svg>';
  var btns = [];
  function paint() {
    btns.forEach(function (b) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var t = b.querySelector('.easy-word'); if (t) t.textContent = on ? 'Standard view' : 'Easy reading view';
      b.title = on ? 'Back to the standard view' : 'Easy reading view: larger text on a white background';
    });
  }
  function flip() {
    on = !on; R.classList.toggle('easy', on);
    try { localStorage.setItem(K, on ? '1' : '0'); } catch (e) {}
    paint();
  }
  function make(cls, word) {
    var b = document.createElement('button'); b.type = 'button'; b.className = cls;
    b.setAttribute('aria-label', 'Easy reading view: larger text on a white background');
    b.innerHTML = ICON + (word ? '<span class="easy-word"></span>' : '');
    b.addEventListener('click', flip); btns.push(b); return b;
  }
  document.addEventListener('DOMContentLoaded', function () {
    var right = document.querySelector('.site-header .bar-right');
    if (right) right.insertBefore(make('easy-btn', false), right.firstChild);
    var fine = document.querySelector('footer .foot-fine');
    if (fine) fine.appendChild(make('easy-foot', true));
    // About page: the sliding logo strip is unreadable on white, so the same list is offered in words (taken from the logos' own descriptions)
    var set = document.querySelector('.affil .affil-set');
    if (set) {
      var ul = document.createElement('ul'); ul.className = 'easy-affil';
      [].forEach.call(set.children, function (li) {
        var im = li.querySelector('img'), t = im ? im.alt : li.textContent.trim();
        if (t) { var x = document.createElement('li'); x.textContent = t; ul.appendChild(x); }
      });
      var box = document.createElement('div'); box.className = 'wrap easy-affil-box';
      var h = document.createElement('p'); h.className = 'eyebrow'; h.textContent = 'Memberships and affiliations';
      box.appendChild(h); box.appendChild(ul);
      var sec = set.closest('.affil'); sec.parentNode.insertBefore(box, sec.nextSibling);
    }
    paint();
  });
})();
