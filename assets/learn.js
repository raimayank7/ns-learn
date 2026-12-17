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
      if (v.done[p]) a.setAttribute('title', 'Done'); else a.removeAttribute('title');
    });
    $$('[data-course-bar]').forEach(function (bar) {
      var id = bar.getAttribute('data-course-bar'), list = COURSES[id] || coursePaths(id);
      if (!list || !list.length) return;
      var n = list.filter(function (p) { return v.done[p]; }).length, pc = Math.round(n * 100 / list.length);
      var i = bar.querySelector('i'); if (i) i.style.width = pc + '%';
      bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); bar.setAttribute('aria-valuenow', String(pc));
      bar.setAttribute('aria-label', n + ' of ' + list.length + ' lessons done');
      var l = $('[data-course-l="' + id + '"]'); if (l) l.textContent = n ? n + ' of ' + list.length + ' lessons done' : '';
      var card = $('[data-course-card="' + id + '"] .lx-go'); if (card && n) card.textContent = n === list.length ? 'Course done. Read it again →' : 'Continue the course →';
      var start = $('[data-course-start="' + id + '"]');
      if (start && n && n < list.length) {
        var next = list.filter(function (p) { return !v.done[p]; })[0];
        if (next) { start.href = next; start.textContent = 'Continue the course'; }
      }
    });
    var r = $('[data-resume]');
    if (r && v.last && v.last.p && !document.body.hasAttribute('data-no-resume')) {
      $('[data-resume-t]', r).textContent = v.last.t || v.last.p; $('[data-resume-a]', r).href = v.last.p; r.hidden = false;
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
    function show() { var d = !!st().done[p]; if (btn) { btn.textContent = d ? 'Done ✓ (press to undo)' : 'Mark this lesson as done'; btn.classList.toggle('primary', !d); } if (msg) msg.hidden = !d; }
    if (btn) btn.addEventListener('click', function () { var w = st(); if (w.done[p]) delete w.done[p]; else w.done[p] = Date.now(); put(w); show(); paint(); });
    show();
    var qz = $('[data-quiz]'); if (!qz) return;
    var qs = $$('.lx-q', qz), score = $('.lx-score', qz);
    function total() {
      var asked = qs.filter(function (q) { return q.hasAttribute('data-ans'); }), right = asked.filter(function (q) { return q.getAttribute('data-ans') === q.getAttribute('data-ok'); });
      if (asked.length < qs.length) { score.textContent = asked.length ? right.length + ' right so far, ' + (qs.length - asked.length) + ' to go.' : ''; return; }
      var w = st(); w.quiz[p] = [right.length, qs.length];
      var pass = right.length * 10 >= qs.length * 6;
      score.textContent = 'You got ' + right.length + ' of ' + qs.length + ' right. ' + (pass ? (w.done[p] ? 'Well done.' : 'Well done: this lesson is marked as done.') : 'Read the parts you missed and try again.');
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
          res.textContent = i === ok ? 'Right.' : 'Not quite.'; why.classList.toggle('bad', i !== ok); why.hidden = false;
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
    var old = st().quiz[p]; if (old) score.textContent = 'Last time you got ' + old[0] + ' of ' + old[1] + ' right.';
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

  function go() { courseMap(); lesson(); glossary(); paint(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.addEventListener('storage', function (e) { if (e.key === KEY) paint(); });
})();
