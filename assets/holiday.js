// Quiet holiday touch on the home page hero: a few seconds of particles, then it fades away.
// Off for reduced motion. Preview any of them with ?holiday=xmas | lunar | eid | diwali.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hero = document.querySelector('.hero');
  if (!hero) return;

  // [key, month (1-12), day, days before, days after]. Lunar and Islamic dates move each year: listed per year.
  var DATES = {
    xmas: [[0, 12, 15, 0, 18]],                                    // Dec 15 to Jan 2, every year
    lunar: [[2027, 2, 6, 3, 14], [2028, 1, 26, 3, 14], [2029, 2, 13, 3, 14], [2030, 2, 3, 3, 14]],
    eid: [[2027, 3, 10, 1, 3], [2027, 5, 17, 1, 3], [2028, 2, 27, 1, 3], [2028, 5, 5, 1, 3], [2029, 2, 15, 1, 3], [2029, 4, 24, 1, 3]],
    diwali: [[2027, 10, 29, 2, 3], [2028, 10, 17, 2, 3], [2029, 11, 5, 2, 3]],
  };
  function active(now) {
    var day = 864e5;
    for (var k in DATES) for (var i = 0; i < DATES[k].length; i++) {
      var d = DATES[k][i];
      for (var y = now.getFullYear() - 1; y <= now.getFullYear(); y++) {
        if (d[0] && d[0] !== y) continue;
        var t = new Date(y, d[1] - 1, d[2]).getTime();
        if (now >= t - d[3] * day && now <= t + (d[4] + 1) * day) return k;
      }
    }
    return null;
  }
  var force = new URLSearchParams(location.search).get('holiday');
  var kind = DATES[force] ? force : active(new Date());
  if (!kind) return;

  var dark = function () { return document.documentElement.classList.contains('dark'); };
  var STYLE = {
    xmas: { n: 70, colors: function () { return dark() ? ['255,255,255'] : ['148,163,184', '186,200,215']; }, fall: 1, size: [1.2, 3.2], sway: 0.6 },
    lunar: { n: 36, colors: function () { return ['220,38,38', '234,179,8', '239,68,68']; }, fall: 1, size: [2, 4], sway: 1, petal: true },
    eid: { n: 46, colors: function () { return ['234,179,8', dark() ? '255,255,255' : '202,138,4']; }, fall: 0, size: [1, 2.6], twinkle: true },
    diwali: { n: 40, colors: function () { return ['251,146,60', '250,204,21']; }, fall: -1, size: [1.4, 3.2], sway: 0.4, glow: true },
  }[kind];

  var c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;transition:opacity 2s ease';
  hero.appendChild(c);
  var ctx = c.getContext('2d'), w, h, dpr = Math.min(devicePixelRatio || 1, 2);
  function size() { w = hero.clientWidth; h = hero.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener('resize', size);

  var cols = STYLE.colors(), R = function (a, b) { return a + Math.random() * (b - a); };
  var ps = [];
  for (var i = 0; i < STYLE.n; i++) ps.push({
    x: R(0, w), y: STYLE.fall ? R(-h, h) : R(0, h), r: R(STYLE.size[0], STYLE.size[1]),
    v: R(0.25, 0.8), ph: R(0, 6.28), col: cols[i % cols.length], a: R(0.35, 0.85),
  });

  var start = performance.now(), LIFE = 9000, raf;
  function frame(t) {
    var age = t - start;
    ctx.clearRect(0, 0, w, h);
    ps.forEach(function (p) {
      p.ph += 0.02;
      if (STYLE.fall) {
        p.y += p.v * STYLE.fall; p.x += Math.sin(p.ph) * (STYLE.sway || 0) * 0.5;
        if (p.y > h + 10) p.y = -10; if (p.y < -10) p.y = h + 10;
      }
      var a = p.a * (STYLE.twinkle ? 0.5 + 0.5 * Math.sin(p.ph * 1.6) : 1);
      ctx.fillStyle = 'rgba(' + p.col + ',' + a + ')';
      if (STYLE.glow) { ctx.shadowColor = 'rgba(' + p.col + ',.8)'; ctx.shadowBlur = 8; }
      ctx.beginPath();
      if (STYLE.petal) ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, p.ph, 0, 6.28);
      else ctx.arc(p.x, p.y, p.r, 0, 6.28);
      ctx.fill();
    });
    if (age > LIFE && !c.dataset.out) { c.dataset.out = 1; c.style.opacity = 0; setTimeout(function () { cancelAnimationFrame(raf); c.remove(); }, 2100); }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
})();
