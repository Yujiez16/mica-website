// Quote form: opens WhatsApp or email with the request filled in.
// To collect inquiries with Formspree instead, set data-formspree="<form id>" on the form.
(function () {
  var form = document.getElementById('quote');
  if (!form) return;
  var zh = document.documentElement.lang.indexOf('zh') === 0;
  var L = zh
    ? { buy: '询价', sell: '出售报盘', qty: '数量', from: '姓名/公司', contact: '联系方式', units: '台', bom: '型号 / BOM：' }
    : { buy: 'Quote request', sell: 'Stock offer', qty: 'Quantity', from: 'From', contact: 'Contact', units: 'units', bom: 'Part numbers / BOM: ' };
  var q = new URLSearchParams(location.search), f = form.elements, need = f.need;
  var buyPh = need.placeholder;

  var swaps = document.querySelectorAll('[data-sell]');
  swaps.forEach(function (el) { el.dataset.buy = el.textContent; });
  function setIntent(v) {
    var sell = v === 'sell';
    f.intent.value = v;
    need.placeholder = sell ? need.dataset.sellPlaceholder : buyPh;
    swaps.forEach(function (el) { el.textContent = sell ? el.dataset.sell : el.dataset.buy; });
    document.querySelectorAll('[data-mode]').forEach(function (el) { el.hidden = el.dataset.mode !== v; });
  }
  form.addEventListener('change', function (e) { if (e.target.name === 'intent') setIntent(e.target.value); });

  var cart = [];
  try { cart = JSON.parse(localStorage.getItem('mica_quote')) || []; } catch (e) {}
  if (q.get('type') === 'sell') setIntent('sell');
  else if (q.get('pn')) need.value = q.get('pn') + ' × \n';
  else if (q.get('cart') && cart.length) need.value = cart.map(function (n) { return n + ' × '; }).join('\n') + '\n';
  else if (q.get('type') === 'bom') need.value = L.bom;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var sell = f.intent.value === 'sell';
    var title = sell ? L.sell : L.buy;
    var text = title + '\n' + need.value.trim() + (f.quantity.value ? '\n' + L.qty + ': ' + f.quantity.value : '') +
      '\n\n' + L.from + ': ' + f.name.value + '\n' + L.contact + ': ' + f.contact.value;
    var via = e.submitter ? e.submitter.value : 'whatsapp';
    if (window.gtag) gtag('event', 'generate_lead', { method: via, intent: sell ? 'sell' : 'buy', models: need.value.split('\n').filter(Boolean).length });
    if (form.dataset.formspree) {
      fetch('https://formspree.io/f/' + form.dataset.formspree, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function () { document.getElementById('sent').hidden = false; form.reset(); });
      return;
    }
    // The selected models stay saved: the buyer clears them only when they choose to.
    if (via === 'email') location.href = 'mailto:sales@micasupply.ca?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text);
    else if (!window.open('https://wa.me/17788758392?text=' + encodeURIComponent(text), '_blank', 'noopener')) location.href = 'https://wa.me/17788758392?text=' + encodeURIComponent(text);
    showFallback(via, title, text);
  });

  // After sending: a way out if no mail app opened, plus copy and clear.
  var fb = document.getElementById('fallback');
  var lastText = '';
  function showFallback(via, title, text) {
    if (!fb) return;
    lastText = text;
    fb.querySelector('[data-gmail]').href = 'https://mail.google.com/mail/?view=cm&fs=1&to=sales@micasupply.ca&su=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text);
    fb.querySelectorAll('[data-via]').forEach(function (el) { el.hidden = el.dataset.via !== via; });
    fb.querySelector('[data-clear-cart]').hidden = !readCart().length;
    fb.hidden = false;
    fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function readCart() { try { return JSON.parse(localStorage.getItem('mica_quote')) || []; } catch (e) { return []; } }
  if (fb) fb.addEventListener('click', function (e) {
    var copy = e.target.closest('[data-copy]'), clear = e.target.closest('[data-clear-cart]');
    if (copy) {
      var done = function () { copy.textContent = copy.dataset.done; setTimeout(function () { copy.innerHTML = copy.dataset.label; }, 2000); };
      var legacy = function () { var ta = document.createElement('textarea'); ta.value = lastText; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); };
      if (!copy.dataset.label) copy.dataset.label = copy.innerHTML;
      if (navigator.clipboard) navigator.clipboard.writeText(lastText).then(done, legacy); else legacy();
      if (window.gtag) gtag('event', 'copy_request');
    }
    if (clear) { localStorage.removeItem('mica_quote'); clear.hidden = true; }
  });
})();
