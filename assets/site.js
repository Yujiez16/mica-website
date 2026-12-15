// Reveal on scroll, number count-up, and stock filter tabs. Everything works without it.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal on scroll
  var io = 'IntersectionObserver' in window && new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.hasAttribute('data-count')) count(e.target);
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal], [data-count]').forEach(function (el) {
    if (io && !reduce && el.hasAttribute('data-count')) el.textContent = (el.dataset.prefix || '') + '0' + (el.dataset.suffix || '');
    io ? io.observe(el) : el.classList.add('in');
  });

  // Count-up: <span data-count="200" data-suffix="+">200+</span>
  function count(el) {
    var end = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduce) return;
    var t0 = performance.now(), dur = 1600;
    (function step(t) {
      var p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + Math.round(end * eased) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  // Filter tabs over a stock table
  document.querySelectorAll('[data-tabs]').forEach(function (tabs) {
    var rows = document.querySelectorAll('#' + tabs.dataset.tabs + ' tbody tr');
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      tabs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
      rows.forEach(function (r) {
        var show = b.value === 'all' || r.dataset.group === b.value;
        r.hidden = !show;
        r.classList.toggle('show', show && !reduce);
      });
    });
  });
})();
