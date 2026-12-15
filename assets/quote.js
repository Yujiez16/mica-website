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
    localStorage.removeItem('mica_quote');
    if (form.dataset.formspree) {
      fetch('https://formspree.io/f/' + form.dataset.formspree, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function () { document.getElementById('sent').hidden = false; form.reset(); });
      return;
    }
    location.href = via === 'email'
      ? 'mailto:sales@micasupply.ca?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text)
      : 'https://wa.me/17788758392?text=' + encodeURIComponent(text);
  });
})();
