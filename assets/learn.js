/* learn.niveshsahayak.in as a school (owner 17 Dec 2026): progress, quizzes, "continue where you left off" and the glossary finder.
   Everything is kept in this browser only (localStorage 'ns-learn'); nothing is sent anywhere. Pages work without this file:
   lessons, quizzes' questions and links are plain HTML; this only adds the answering, ticks and progress bars. */
(function () {
  'use strict';
  var KEY = 'ns-learn';
  function get() { try { var v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function put(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function st() { var v = get(); v.done = v.done || {}; v.quiz = v.quiz || {}; return v; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  /* words: English here; a translated page carries its own in <script id="lx-ui" type="application/json"> */
  var UI = { done: 'Done', cdone: 'Course done. Read it again →', cont_a: 'Continue the course →', cont: 'Continue the course', undo: 'Done ✓ (press to undo)',
    score: 'You got {r} of {n} right.', well: 'Well done.', welldone: 'Well done: this lesson is marked as done.', again: 'Read the parts you missed and try again.',
    right: 'Right.', wrong: 'Not quite.', last: 'Last time you got {r} of {n} right.', of: '{d} of {n} lessons done' };
  (function () { var e = document.getElementById('lx-ui'); if (!e) return; try { var o = JSON.parse(e.textContent); for (var k in o) UI[k] = o[k]; } catch (x) {} })();
  function W(k, o) { var v = UI[k]; for (var a in (o || {})) v = v.split('{' + a + '}').join(o[a]); return v; }
  /* a lesson's address in this page's language: the page's own link to it (build.py points those at translated pages), else the English one */
  function href(p) { var a = document.querySelector('a[data-lesson="' + p + '"]'); return a ? a.getAttribute('href') : p; }
  var COURSES = {};   /* course id -> [lesson paths], read from the pages' own lists */

  function courseMap() {
    $$('.lx-sbox [data-course-bar]').forEach(function (bar) {   /* a lesson's side list holds its whole course */
      var paths = $$('[data-lesson]', bar.closest('.lx-sbox')).map(function (a) { return a.getAttribute('data-lesson'); });
      if (paths.length) COURSES[bar.getAttribute('data-course-bar')] = paths;
    });
  }
  function paint() {
    var v = st();
    $$('[data-lesson]').forEach(function (a) {
      var p = a.getAttribute('data-lesson'), li = a.closest('li') || a;
      li.classList.toggle('lx-ok', !!v.done[p]);
      if (v.done[p]) a.setAttribute('title', W('done')); else a.removeAttribute('title');
    });
    $$('[data-course-bar]').forEach(function (bar) {
      var id = bar.getAttribute('data-course-bar'), list = COURSES[id] || coursePaths(id);
      if (!list || !list.length) return;
      var n = list.filter(function (p) { return v.done[p]; }).length, pc = Math.round(n * 100 / list.length);
      var i = bar.querySelector('i'); if (i) i.style.width = pc + '%';
      bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); bar.setAttribute('aria-valuenow', String(pc));
      bar.setAttribute('aria-label', W('of', { d: n, n: list.length }));
      var l = $('[data-course-l="' + id + '"]'); if (l) l.textContent = n ? W('of', { d: n, n: list.length }) : '';
      var card = $('[data-course-card="' + id + '"] .lx-go'); if (card && n) card.textContent = n === list.length ? W('cdone') : W('cont_a');
      var start = $('[data-course-start="' + id + '"]');
      if (start && n && n < list.length) {
        var next = list.filter(function (p) { return !v.done[p]; })[0];
        if (next) { start.href = href(next); start.textContent = W('cont'); }
      }
    });
    var r = $('[data-resume]');
    if (r && v.last && v.last.p && !document.body.hasAttribute('data-no-resume')) {
      $('[data-resume-t]', r).textContent = v.last.t || v.last.p; $('[data-resume-a]', r).href = href(v.last.p); r.hidden = false;
    }
  }
  /* the front page lists every course's lessons; course pages and lessons list one course */
  var CP = null;
  function coursePaths(id) {
    if (!CP) {
      CP = {};
      $$('.lx-lh').forEach(function (h) {
        var ol = h.nextElementSibling, card = null;
        $$('[data-course-card]').forEach(function (c) { if ($('b', c) && $('b', c).textContent === h.textContent) card = c; });
        if (ol && card) CP[card.getAttribute('data-course-card')] = $$('[data-lesson]', ol).map(function (a) { return a.getAttribute('data-lesson'); });
      });
      var big = $('.lx-list.lx-big'), bar = $('.lx-bigbar');
      if (big && bar) CP[bar.getAttribute('data-course-bar')] = $$('[data-lesson]', big).map(function (a) { return a.getAttribute('data-lesson'); });
    }
    return CP[id];
  }

  function lesson() {
    var page = $('[data-lesson-page]'); if (!page) return;
    var p = page.getAttribute('data-lesson-page'), h = $('h1', page), v = st();
    v.last = { p: p, t: h ? h.textContent.trim() : p, at: Date.now() }; put(v);
    var btn = $('[data-mark-done]'), msg = $('.lx-donemsg');
    function show() { var d = !!st().done[p]; if (btn) { if (!btn.dataset.mark) btn.dataset.mark = btn.textContent; btn.textContent = d ? W('undo') : btn.dataset.mark; btn.classList.toggle('primary', !d); } if (msg) msg.hidden = !d; }
    if (btn) btn.addEventListener('click', function () { var w = st(); if (w.done[p]) delete w.done[p]; else w.done[p] = Date.now(); put(w); show(); paint(); });
    show();
    var qz = $('[data-quiz]'); if (!qz) return;
    var qs = $$('.lx-q', qz), score = $('.lx-score', qz);
    function total() {
      var asked = qs.filter(function (q) { return q.hasAttribute('data-ans'); }), right = asked.filter(function (q) { return q.getAttribute('data-ans') === q.getAttribute('data-ok'); });
      if (asked.length < qs.length) { score.textContent = asked.length ? right.length + ' right so far, ' + (qs.length - asked.length) + ' to go.' : ''; return; }
      var w = st(); w.quiz[p] = [right.length, qs.length];
      var pass = right.length * 10 >= qs.length * 6;
      score.textContent = W('score', { r: right.length, n: qs.length }) + ' ' + (pass ? (w.done[p] ? W('well') : W('welldone')) : W('again'));
      if (pass && !w.done[p]) w.done[p] = Date.now();
      put(w); show(); paint();
    }
    qs.forEach(function (q) {
      $$('.lx-opt', q).forEach(function (b) {
        b.addEventListener('click', function () {
          if (q.hasAttribute('data-ans')) return;
          var ok = q.getAttribute('data-ok'), i = b.getAttribute('data-i');
          q.setAttribute('data-ans', i);
          $$('.lx-opt', q).forEach(function (o) {
            o.disabled = true;
            if (o.getAttribute('data-i') === ok) o.classList.add('lx-right');
            else if (o === b) o.classList.add('lx-wrong');
          });
          var why = $('.lx-why', q), res = $('.lx-res', q);
          res.textContent = i === ok ? W('right') : W('wrong'); why.classList.toggle('bad', i !== ok); why.hidden = false;
          total();
        });
      });
    });
    var again = $('[data-quiz-again]');
    if (again) again.addEventListener('click', function () {
      qs.forEach(function (q) {
        q.removeAttribute('data-ans'); $('.lx-why', q).hidden = true;
        $$('.lx-opt', q).forEach(function (o) { o.disabled = false; o.classList.remove('lx-right', 'lx-wrong'); });
      });
      score.textContent = ''; qs[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    var old = st().quiz[p]; if (old) score.textContent = W('last', { r: old[0], n: old[1] });
  }

  function glossary() {
    var f = $('[data-gloss-find]'); if (!f) return;
    var items = $$('[data-gloss]'), heads = $$('.lx-gl'), none = $('[data-gloss-none]');
    f.addEventListener('input', function () {
      var w = f.value.trim().toLowerCase(), shown = 0;
      items.forEach(function (it) { var ok = !w || it.getAttribute('data-gloss').indexOf(w) >= 0; it.hidden = !ok; if (ok) shown++; });
      heads.forEach(function (h) {
        var n = h.nextElementSibling, any = false;
        while (n && !n.classList.contains('lx-gl')) { if (n.matches('[data-gloss]') && !n.hidden) any = true; n = n.nextElementSibling; }
        h.hidden = !any;
      });
      if (none) none.hidden = shown > 0;
    });
  }

  /* a lesson on a computer (owner 2 Jan 2027): the lesson's own headings on the left, the course with its progress on the right */
  function columns() {
    var shell = $('.lx-shell'), side = shell && $('.lx-side', shell), main = shell && $('.lx-main', shell);
    if (!side || !main || shell.classList.contains('three')) return;
    var heads = $$('h2', main).filter(function (h) { return !h.closest('.faq, details, .pk-place, [data-sponsor]') && h.textContent.trim(); });
    var toc = document.createElement('aside'), box = document.createElement('nav'), roll = document.createElement('div'), ol = document.createElement('ol');
    var en = /^en/.test(document.documentElement.getAttribute('data-page-lang') || 'en');
    var title = !en && window.NS && NS.t ? NS.t('ab.toc') : 'In this article';
    toc.className = 'lx-toc'; box.className = 'lx-sbox'; roll.className = 'lx-roll'; box.setAttribute('aria-label', title);
    var t = document.createElement('small'); t.className = 'lx-toch'; t.textContent = title; box.appendChild(t);
    heads.forEach(function (h, i) {
      if (!h.id) h.id = 'part-' + (i + 1);
      var li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent.trim(); li.appendChild(a); ol.appendChild(li);
    });
    box.appendChild(ol); roll.appendChild(box); toc.appendChild(roll); shell.insertBefore(toc, shell.firstChild);
    var list = document.createElement('div'); list.className = 'lx-roll';
    while (side.firstChild) list.appendChild(side.firstChild);
    side.appendChild(list); shell.classList.add('three');
  }
  function go() { courseMap(); lesson(); columns(); glossary(); paint(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.addEventListener('storage', function (e) { if (e.key === KEY) paint(); });
})();
