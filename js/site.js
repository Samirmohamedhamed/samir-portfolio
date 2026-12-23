// Round trips drawing: about 140 calls gather into 7.
// Without JavaScript the page keeps the 7 lines that are already in the HTML.
(() => {
  const root = document.getElementById('trips');
  const svg = root?.querySelector('.trips-lines');
  if (!svg) return;

  const TOTAL = 140;
  const KEPT = 7;
  const DURATION = 1100;
  const buttons = [...root.querySelectorAll('.switch button')];
  const narrow = matchMedia('(max-width: 40rem)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  let spread = 0; // 0 = 7 trips, 1 = 140 trips
  let frame = 0;

  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const lines = Array.from({ length: TOTAL }, (_, i) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    group.append(path);
    const lane = Math.floor((i * KEPT) / TOTAL);
    return { path, own: i / (TOTAL - 1), shared: lane / (KEPT - 1), kept: i % (TOTAL / KEPT) === TOTAL / KEPT / 2 };
  });
  svg.replaceChildren(group);

  // Sideways on wide screens, top to bottom on phones.
  function draw() {
    const down = narrow.matches;
    svg.setAttribute('viewBox', down ? '0 0 260 1000' : '0 0 1000 260');
    for (const { path, own, shared, kept } of lines) {
      const at = shared + (own - shared) * spread;
      const y = (4 + at * 252).toFixed(1);
      path.setAttribute('d', down
        ? `M130 0C130 300 ${y} 200 ${y} 500S130 700 130 1000`
        : `M0 130C300 130 200 ${y} 500 ${y}S700 130 1000 130`);
      path.style.strokeWidth = kept ? 3 - 2 * spread : 1;
      path.style.opacity = kept ? 1 : Math.min(1, spread * 1.6);
    }
  }

  function show(state, animate = true) {
    const target = state === 'before' ? 1 : 0;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.state === state));
    cancelAnimationFrame(frame);
    if (!animate || still.matches) {
      spread = target;
      draw();
      return;
    }
    const from = spread;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION));
      spread = from + (target - from) * (1 - (1 - t) ** 4);
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  let intro = 0;
  for (const b of buttons) {
    b.addEventListener('click', () => {
      clearTimeout(intro);
      show(b.dataset.state);
    });
  }
  narrow.addEventListener('change', draw);
  root.querySelector('.switch').hidden = false;

  if (still.matches) {
    show('after', false);
  } else {
    show('before', false);
    intro = setTimeout(() => show('after'), 1400);
  }
})();

// Parts below the screen wait, then play once when the visitor reaches them.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  if (still.matches || !('IntersectionObserver' in window)) return;

  const parts = document.querySelectorAll(
    'h2, .project > header, .shots figure, .case > div, .portrait, .jobs > li, .skills dl > div, .mail'
  );
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove('wait');
      seen.unobserve(target);
    }
  }, { rootMargin: '0px 0px -10% 0px' });

  const below = [...parts].filter((part) => part.getBoundingClientRect().top > innerHeight);
  for (const part of below) {
    part.classList.add('wait');
    seen.observe(part);
  }
  document.documentElement.classList.add('motion');

  const showAll = () => {
    seen.disconnect();
    for (const part of below) part.classList.remove('wait');
    document.documentElement.classList.remove('motion');
  };
  still.addEventListener('change', showAll);
  addEventListener('beforeprint', showAll);
})();
