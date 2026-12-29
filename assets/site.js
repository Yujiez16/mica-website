// Reveal on scroll, number count-up, and stock filter tabs. Everything works without it.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal on scroll
  var io = 'IntersectionObserver' in window && new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  var fold = innerHeight;
  document.querySelectorAll('[data-reveal], [data-count]').forEach(function (el) {
    // Already on screen when the page opens: show it straight away, no fade.
    if (el.hasAttribute('data-reveal') && el.getBoundingClientRect().top < fold) { el.classList.add('in', 'now'); if (!el.hasAttribute('data-count')) return; }
    io ? io.observe(el) : el.classList.add('in');
  });


  // Stock tables: series tabs, search, and a "show more" limit so long lists stay short
  document.querySelectorAll('table.stock[data-limit]').forEach(function (table) {
    var all = [].slice.call(table.tBodies[0].rows);
    var rows = all.filter(function (r) { return !r.classList.contains('grp'); });
    var heads = all.filter(function (r) { return r.classList.contains('grp'); });
    var tabs = document.querySelector('[data-tabs="' + table.id + '"]');
    var search = document.querySelector('[data-search="' + table.id + '"]');
    var more = document.querySelector('[data-more="' + table.id + '"]');
    var none = document.querySelector('[data-none="' + table.id + '"]');
    var step = matchMedia('(max-width: 600px)').matches ? 20 : 40;
    var state = { group: 'all', q: '', limit: step };
    rows.forEach(function (r) { r.dataset.text = r.cells[0].textContent.toLowerCase() + ' ' + r.cells[2].textContent.toLowerCase(); });
    function apply(animate) {
      var words = state.q.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      rows.forEach(function (r) {
        var match = (state.group === 'all' || r.dataset.group === state.group) && words.every(function (w) { return r.dataset.text.indexOf(w) !== -1; });
        r.dataset.match = match ? '1' : '';
        var show = match && n < state.limit;
        if (match) n++;
        r.hidden = !show;
        r.classList.toggle('show', show && animate && !reduce);
      });
      heads.forEach(function (h) { h.hidden = !rows.some(function (r) { return !r.hidden && r.dataset.group === h.dataset.group; }); });
      var left = n - state.limit;
      if (more) { more.hidden = left <= 0; more.querySelector('b').textContent = left; }
      if (none) none.hidden = n > 0;
    }
    if (tabs) tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      tabs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
      state.group = b.value; state.limit = step; apply(true);
    });
    if (search) search.addEventListener('input', function () { state.q = search.value.trim(); state.limit = step; apply(false); });
    if (more) more.querySelector('button').addEventListener('click', function () { state.limit += step * 3; apply(true); });
    apply(false);

    // Copy the rows in view (tab + search, not only the first screen) as an English price list for WhatsApp.
    // Once the Sheet has quantities, only rows with units are listed.
    var copy = document.querySelector('[data-copylist="' + table.id + '"]');
    if (copy) copy.addEventListener('click', function () {
      var cell = function (r, c) { var td = r.querySelector('td.' + c); return td ? td.textContent.trim() : ''; };
      var units = function (r) { return parseInt(cell(r, 'qty').replace(/,/g, ''), 10) > 0; };
      var hasQty = rows.some(units);
      var picked = rows.filter(function (r) { return r.dataset.match && (!hasQty || units(r)); });
      if (!picked.length) return;
      var date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Hong_Kong' });
      var lines = [], last = null;
      picked.forEach(function (r) {
        if (last !== null && r.dataset.group !== last) lines.push('');
        last = r.dataset.group;
        var price = cell(r, 'price');
        lines.push(cell(r, 'model') + ': ' + (/^\$/.test(price) ? price : 'ask for price') + (hasQty ? ' x ' + cell(r, 'qty') + ' pcs' : ''));
      });
      var text = ['MICA Supply | Hong Kong | ' + date, 'USD per pc, unlocked unless marked Locked', ''].concat(lines,
        ['', 'MOQ ' + copy.dataset.moq + ' pcs per model. Prices subject to confirmation.', 'Reply with model, grade and quantity.', 'WhatsApp +1 778 875 8392', 'www.micasupply.ca/products.html']).join('\n');
      var label = copy.dataset.label || (copy.dataset.label = copy.textContent);
      var done = function () { copy.textContent = copy.dataset.done; setTimeout(function () { copy.textContent = label; }, 2000); };
      var legacy = function () { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); if (ok) done(); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, legacy); else legacy();
      if (window.gtag) gtag('event', 'copy_price_list', { count: picked.length });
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
    var root = document.documentElement.style;
    if (list.length && !/contact\.html/.test(location.pathname)) {
      bar.hidden = false;
      requestAnimationFrame(function () { bar.classList.add('on'); root.setProperty('--qb-h', (bar.offsetHeight + 12) + 'px'); });
    } else { bar.classList.remove('on'); bar.hidden = true; root.setProperty('--qb-h', '0px'); }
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

  // Light / dark switch: remembered on this device; otherwise follows the system
  var themeBtn = document.querySelector('.theme');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('mica_theme', dark ? 'dark' : 'light'); } catch (e) {}
  });
  try {
    if (!localStorage.getItem('mica_theme')) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) { document.documentElement.classList.toggle('dark', e.matches); });
  } catch (e) {}

  // Mobile menu
  var header = document.querySelector('header.site'), menu = header && header.querySelector('.menu');
  if (menu) {
    menu.addEventListener('click', function () {
      var open = header.classList.toggle('open');
      menu.setAttribute('aria-expanded', open);
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('open') && !header.contains(e.target)) { header.classList.remove('open'); menu.setAttribute('aria-expanded', false); }
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') { header.classList.remove('open'); menu.setAttribute('aria-expanded', false); } });
  }
})();
