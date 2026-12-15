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

  // Multi-model quote list, kept across pages
  var KEY = 'mica_quote', bar = document.getElementById('quotebar');
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(list) { localStorage.setItem(KEY, JSON.stringify(list)); render(list); }
  function render(list) {
    document.querySelectorAll('[data-add]').forEach(function (b) {
      var on = list.indexOf(b.dataset.add) !== -1;
      b.setAttribute('aria-pressed', on);
      b.closest('tr').classList.toggle('picked', on);
    });
    if (!bar) return;
    bar.querySelector('b').textContent = list.length;
    bar.querySelector('.qb-count span').textContent = list.length === 1 ? bar.dataset.one : bar.dataset.many;
    if (list.length && !/contact\.html/.test(location.pathname)) { bar.hidden = false; requestAnimationFrame(function () { bar.classList.add('on'); }); }
    else { bar.classList.remove('on'); bar.hidden = true; }
  }
  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      var list = load(), name = add.dataset.add, i = list.indexOf(name);
      i === -1 ? list.push(name) : list.splice(i, 1);
      if (window.gtag) gtag('event', i === -1 ? 'add_to_quote' : 'remove_from_quote', { item_name: name });
      save(list);
    }
    if (e.target.closest('[data-clear]')) save([]);

    // Analytics: quote clicks, CSV, WhatsApp, cart submit
    var a = e.target.closest('a');
    if (!a || !window.gtag) return;
    if (a.dataset.track) gtag('event', a.dataset.track, { item_name: a.textContent.trim(), count: load().length });
    else if (/wa\.me\//.test(a.href)) gtag('event', 'whatsapp_click', { placement: a.classList.contains('mica-wa') ? 'floating' : 'page' });
  });
  render(load());
})();
