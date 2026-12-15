// Quiet holiday touch on the home page hero: a few seconds of particles, then it fades away.
// Off for reduced motion. Preview any of them with ?holiday=xmas | lunar | eid | diwali | midautumn.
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
    midautumn: [[2027, 9, 15, 3, 2], [2028, 10, 3, 3, 2], [2029, 9, 22, 3, 2], [2030, 9, 12, 3, 2]],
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
    xmas: { n: 90, colors: function () { return dark() ? ['255,255,255'] : ['125,145,170', '160,178,200']; }, fall: 1, size: [1.6, 4.2], sway: 0.7 },
    lunar: { n: 48, colors: function () { return ['220,38,38', '234,179,8', '239,68,68']; }, fall: 1, size: [2.6, 5.2], sway: 1, petal: true },
    eid: { n: 60, colors: function () { return ['234,179,8', dark() ? '255,255,255' : '202,138,4']; }, fall: 0, size: [1.4, 3.4], twinkle: true, star: true },
    diwali: { n: 52, colors: function () { return ['251,146,60', '250,204,21']; }, fall: -1, size: [1.8, 4], sway: 0.4, glow: true },
    midautumn: { n: 34, colors: function () { return ['251,191,36', '253,186,116']; }, fall: -0.6, size: [2, 4.4], sway: 0.5, glow: true, moon: true },
  }[kind];

  var c = document.createElement('canvas');
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;transition:opacity 2s ease';
  hero.appendChild(c);
  var ctx = c.getContext('2d'), w, h, dpr = Math.min(devicePixelRatio || 1, 2);
  function size() { w = hero.clientWidth; h = hero.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener('resize', size);

  var cols = STYLE.colors(), R = function (a, b) { return a + Math.random() * (b - a); };
  var ps = [], mobile = w < 700;
  // Phones: fewer but slightly larger particles, so it reads on a small screen without crowding.
  var count = Math.round(STYLE.n * (mobile ? 0.55 : 1)), grow = mobile ? 1.25 : 1;
  for (var i = 0; i < count; i++) ps.push({
    x: R(0, w), y: STYLE.fall ? R(-h, h) : R(0, h), r: R(STYLE.size[0], STYLE.size[1]) * grow,
    v: R(0.25, 0.8), ph: R(0, 6.28), col: cols[i % cols.length], a: R(0.5, 0.95),
  });

  // Four-point sparkle for Eid
  function star(x, y, r) {
    ctx.beginPath();
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, rr = k % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  // Full moon with a soft halo, top right, for Mid-Autumn
  function moon(age) {
    var r = mobile ? 30 : 46, x = mobile ? w - 56 : Math.min(w * 0.47, 620), y = mobile ? 70 : 150, rise = Math.min(age / 1500, 1);
    var g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 3.2);
    g.addColorStop(0, 'rgba(253,224,140,' + 0.35 * rise + ')'); g.addColorStop(1, 'rgba(253,224,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, 6.28); ctx.fill();
    var m = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    m.addColorStop(0, 'rgba(255,247,220,' + rise + ')'); m.addColorStop(1, 'rgba(251,211,120,' + rise + ')');
    ctx.fillStyle = m; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill();
  }

  var start = performance.now(), LIFE = 10000, raf;
  function frame(t) {
    var age = t - start;
    ctx.clearRect(0, 0, w, h);
    if (STYLE.moon) moon(age);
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
      if (STYLE.star) { star(p.x, p.y, p.r * 1.4); ctx.shadowBlur = 0; return; }
      if (STYLE.petal) ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, p.ph, 0, 6.28);
      else ctx.arc(p.x, p.y, p.r, 0, 6.28);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
    if (age > LIFE && !c.dataset.out) { c.dataset.out = 1; c.style.opacity = 0; setTimeout(function () { cancelAnimationFrame(raf); c.remove(); }, 2100); }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
})();
