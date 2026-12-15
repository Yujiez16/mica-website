// Cookie notice (PIPEDA). Remembers the choice; "Essential only" turns Google Analytics off on every page.
(function () {
  var KEY = 'mica_cookie_consent', VERSION = '1.0';
  try {
    var saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.version === VERSION) return;
  } catch (e) {}

  var zh = document.documentElement.lang.indexOf('zh') === 0;
  var t = zh
    ? { text: '我们使用分析 Cookie 来了解网站访问情况。', more: '隐私政策', yes: '全部接受', no: '仅必要', href: '/zh/privacy.html' }
    : { text: 'We use analytics cookies to understand how the site is used.', more: 'Privacy policy', yes: 'Accept all', no: 'Essential only', href: '/privacy.html' };

  var css = '#mica-cookie{position:fixed;left:0;right:0;bottom:0;z-index:70;display:flex;align-items:center;justify-content:center;gap:12px 20px;flex-wrap:wrap;padding:12px 20px;border-top:1px solid var(--border);color:var(--fg);font-size:15px;line-height:1.5;transform:translateY(100%);transition:transform .5s cubic-bezier(.16,1,.3,1)}'
    + '#mica-cookie.on{transform:none}#mica-cookie p{margin:0;color:var(--muted-fg)}#mica-cookie a{color:var(--fg);text-decoration:underline;text-underline-offset:3px}'
    + '#mica-cookie div{display:flex;gap:8px}'
    + '@media(max-width:600px){#mica-cookie{padding:12px 14px;font-size:14px}#mica-cookie div{width:100%}#mica-cookie .btn{flex:1}}';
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
    document.documentElement.style.setProperty('--cookie-h', '0px');
    setTimeout(function () { box.remove(); }, 500);
  });

  function size() { if (box.isConnected) document.documentElement.style.setProperty('--cookie-h', box.offsetHeight + 'px'); }
  function mount() {
    document.body.appendChild(box);
    setTimeout(function () { box.classList.add('on'); size(); }, 800);
    addEventListener('resize', size);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mount) : mount();
})();
