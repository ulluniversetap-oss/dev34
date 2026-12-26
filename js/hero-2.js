/* Пробный первый экран: ход прокрутки → --p, мышь → --mx/--my. Значения догоняют цель плавно. */
(function () {
  var root = document.querySelector('[data-mx]');
  if (!root) return;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !calm;
  var cur = { p: 0, x: 0, y: 0 }, to = { p: 0, x: 0, y: 0 }, raf = 0, last = 0;

  /* сцена доигрывает за 0,95 высоты экрана, потом чуть стоит, и на неё наезжает следующий блок */
  function run() { return innerHeight * (innerWidth > 900 ? 0.95 : 0.75); }
  function read() { to.p = Math.max(0, Math.min(1, (scrollY - root.offsetTop) / run())); }
  function paint() {
    root.style.setProperty('--p', cur.p.toFixed(4));
    root.style.setProperty('--mx', cur.x.toFixed(3));
    root.style.setProperty('--my', cur.y.toFixed(3));
  }
  function tick(t) {
    var dt = Math.min(50, t - last || 16); last = t;
    var k = calm ? 1 : 1 - Math.exp(-dt / 90), km = 1 - Math.exp(-dt / 260), left = 0;
    cur.p += (to.p - cur.p) * k; cur.x += (to.x - cur.x) * km; cur.y += (to.y - cur.y) * km;
    left = Math.abs(to.p - cur.p) + (Math.abs(to.x - cur.x) + Math.abs(to.y - cur.y)) * 0.1;
    if (left < 0.0004) { cur.p = to.p; paint(); raf = 0; last = 0; return; }
    paint(); raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }

  addEventListener('scroll', function () { read(); wake(); }, { passive: true });
  addEventListener('resize', function () { read(); wake(); });
  if (mouse) root.addEventListener('pointermove', function (e) {
    to.x = e.clientX / innerWidth * 2 - 1; to.y = e.clientY / innerHeight * 2 - 1; wake();
  }, { passive: true });
  root.querySelector('[data-mx-down]').addEventListener('click', function () {
    var end = root.offsetTop + run();
    var y = scrollY < end - 20 ? end : root.offsetTop + root.offsetHeight - innerHeight * 1.06;
    scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
  });
  read(); cur.p = to.p; paint();
})();
