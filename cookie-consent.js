// Cookie notice (PIPEDA). Remembers the choice; "Essential only" turns Google Analytics off on every page.
(function () {
  var KEY = 'mica_cookie_consent', VERSION = '1.0';
  try {
    var saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.version === VERSION) return;
  } catch (e) {}

  var zh = document.documentElement.lang.indexOf('zh') === 0;
  var t = zh
    ? { text: '我们使用分析 Cookie 来了解网站访问情况。', more: '隐私政策', yes: '全部接受', no: '仅必要', href: '/privacy.html' }
    : { text: 'We use analytics cookies to understand how the site is used.', more: 'Privacy policy', yes: 'Accept all', no: 'Essential only', href: '/privacy.html' };

  var css = '#mica-cookie{position:fixed;left:20px;bottom:20px;z-index:60;max-width:380px;padding:18px;border:1px solid var(--border);border-radius:14px;background:var(--card);color:var(--fg);box-shadow:0 20px 40px -16px rgb(0 0 0/.3);font-size:14px;line-height:1.5;opacity:0;transform:translateY(12px);transition:opacity .5s cubic-bezier(.16,1,.3,1),transform .5s cubic-bezier(.16,1,.3,1)}'
    + '#mica-cookie.on{opacity:1;transform:none}#mica-cookie p{margin:0 0 14px;color:var(--muted-fg)}#mica-cookie a{color:var(--fg);text-decoration:underline;text-underline-offset:3px}'
    + '#mica-cookie div{display:flex;gap:8px}#mica-cookie .btn{flex:1}'
    + '@media(max-width:600px){#mica-cookie{left:12px;right:84px;bottom:12px;max-width:none}}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var box = document.createElement('div');
  box.id = 'mica-cookie';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', 'Cookie notice');
  box.innerHTML = '<p>' + t.text + ' <a href="' + t.href + '">' + t.more + '</a></p>'
    + '<div><button class="btn sm" data-a="0">' + t.no + '</button><button class="btn sm primary" data-a="1">' + t.yes + '</button></div>';

  box.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var ok = b.dataset.a === '1';
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, analytics: ok, timestamp: new Date().toISOString() }));
    if (!ok) window['ga-disable-G-95048H8LK1'] = true;
    box.classList.remove('on');
    setTimeout(function () { box.remove(); }, 500);
  });

  function mount() { document.body.appendChild(box); setTimeout(function () { box.classList.add('on'); }, 800); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mount) : mount();
})();
