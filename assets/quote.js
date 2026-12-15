// Quote form: opens WhatsApp or email with the request filled in.
// To collect inquiries with Formspree instead, set data-formspree="<form id>" on the form.
(function () {
  var form = document.getElementById('quote');
  if (!form) return;
  var zh = document.documentElement.lang.indexOf('zh') === 0;
  var L = zh
    ? { title: '询价', qty: '数量', from: '姓名/公司', contact: '联系方式', sell: '我想出售：', bom: '型号 / BOM：' }
    : { title: 'Quote request', qty: 'Quantity', from: 'From', contact: 'Contact', sell: 'I want to sell: ', bom: 'Part numbers / BOM: ' };
  var q = new URLSearchParams(location.search), need = form.elements.need;
  if (q.get('pn')) need.value = q.get('pn') + '\n';
  else if (q.get('type') === 'sell') need.value = L.sell;
  else if (q.get('type') === 'bom') need.value = L.bom;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var text = L.title + '\n' + f.need.value.trim() + (f.quantity.value ? '\n' + L.qty + ': ' + f.quantity.value : '') +
      '\n\n' + L.from + ': ' + f.name.value + '\n' + L.contact + ': ' + f.contact.value;
    var via = e.submitter ? e.submitter.value : 'whatsapp';
    if (window.gtag) gtag('event', 'generate_lead', { method: via });
    if (form.dataset.formspree) {
      fetch('https://formspree.io/f/' + form.dataset.formspree, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function () { document.getElementById('sent').hidden = false; form.reset(); });
      return;
    }
    location.href = via === 'email'
      ? 'mailto:sales@micasupply.ca?subject=' + encodeURIComponent(L.title) + '&body=' + encodeURIComponent(text)
      : 'https://wa.me/17788758392?text=' + encodeURIComponent(text);
  });
})();
