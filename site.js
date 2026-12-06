/* All artwork is generated locally. No libraries or network requests. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const themeButton = document.querySelector('.theme-toggle');
  const motionButton = document.querySelector('.motion-toggle');
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.nav-links');
  const heroCanvas = document.querySelector('#hero-canvas');
  const dialog = document.querySelector('.experiment-dialog');
  const experimentCanvas = document.querySelector('#experiment-canvas');
  const intensity = document.querySelector('#intensity');
  const pauseButton = document.querySelector('#experiment-pause');
  const status = document.querySelector('#experiment-status');
  const TAU = Math.PI * 2;
  let theme = 'dark';
  try { theme = localStorage.getItem('atlas-theme') === 'light' ? 'light' : 'dark'; } catch { /* Storage may be unavailable on local files. */ }
  let paused = reducedMotion.matches;
  let experimentPaused = reducedMotion.matches;
  let activeExperiment = 'orbit';
  let intensityValue = 60;
  let heroVisible = true;
  let time = 0;
  let experimentTime = 0;
  let lastFrame = 0;
  let animationFrame = 0;
  let pointerX = 0, pointerY = 0, smoothX = 0, smoothY = 0;
  const sizes = new WeakMap();
  const previewCanvases = [...document.querySelectorAll('[data-preview]')];

  function fitCanvas(canvas) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(bounds.width * dpr), height = Math.round(bounds.height * dpr);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width;canvas.height = height; }
    const ctx = canvas.getContext('2d');if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sizes.set(canvas, { width: bounds.width, height: bounds.height, ctx });
  }
  function line(ctx, points, color, width = .7) {
    ctx.beginPath();points.forEach((point, i) => i ? ctx.lineTo(point[0], point[1]) : ctx.moveTo(point[0], point[1]));
    ctx.strokeStyle = color;ctx.lineWidth = width;ctx.stroke();
  }
  function dot(ctx, x, y, radius, color) { ctx.beginPath();ctx.arc(x, y, radius, 0, TAU);ctx.fillStyle = color;ctx.fill(); }

  function drawOrbit(canvas, t, amount = 60, hero = false) {
    const size = sizes.get(canvas);if (!size) return;
    const { ctx, width: w, height: h } = size;ctx.clearRect(0, 0, w, h);
    const light = hero && theme === 'light';
    const ink = light ? '126,92,34' : '213,178,109';
    const cx = w / 2, cy = h / 2;
    const radius = Math.min(w * .365, h * (hero ? .34 : .385));
    const angle = -.36 + (hero ? smoothX * .16 : .1), tilt = -.23 + (hero ? smoothY * .13 : 0);
    function project(x, y, z) {
      const xx = x * Math.cos(angle) - z * Math.sin(angle), zz = x * Math.sin(angle) + z * Math.cos(angle);
      const yy = y * Math.cos(tilt) - zz * Math.sin(tilt), depth = y * Math.sin(tilt) + zz * Math.cos(tilt);
      const perspective = 1 / (1 + depth * .12);
      return [cx + xx * radius * perspective, cy + yy * radius * perspective, depth];
    }
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.15);
    glow.addColorStop(0, `rgba(${ink},${light ? .05 : .085})`);glow.addColorStop(.55, `rgba(${ink},.025)`);glow.addColorStop(1, `rgba(${ink},0)`);
    ctx.fillStyle = glow;ctx.fillRect(0, 0, w, h);
    // A fine outer instrument dial frames the moving model.
    for (let ring = 0; ring < 2; ring++) {
      ctx.beginPath();ctx.arc(cx, cy, radius * (1.14 + ring * .045), 0, TAU);
      ctx.strokeStyle = `rgba(${ink},${ring ? .13 : .33})`;ctx.lineWidth = .65;ctx.stroke();
    }
    for (let i = 0; i < 120; i++) {
      const a = i / 120 * TAU, r1 = radius * 1.14, r2 = r1 - (i % 10 === 0 ? 7 : i % 5 === 0 ? 4 : 2);
      line(ctx, [[cx + Math.cos(a) * r1, cy + Math.sin(a) * r1], [cx + Math.cos(a) * r2, cy + Math.sin(a) * r2]], `rgba(${ink},${i % 10 === 0 ? .48 : .2})`);
    }
    line(ctx, [[cx - radius * 1.3, cy], [cx + radius * 1.3, cy]], `rgba(${ink},.09)`);
    line(ctx, [[cx, cy - radius * 1.3], [cx, cy + radius * 1.3]], `rgba(${ink},.09)`);
    for (let i = 0; i < 43; i++) {
      const x = ((Math.sin(i * 127.1 + 4) * 43758.5453) % 1 + 1) % 1 * w;
      const y = ((Math.sin(i * 311.7 + 8) * 18431.192) % 1 + 1) % 1 * h;
      if (Math.hypot(x - cx, y - cy) > radius * .7) dot(ctx, x, y, i % 7 === 0 ? 1 : .5, `rgba(${ink},${i % 7 === 0 ? .45 : .2})`);
    }
    // Fibonacci lattice points give the sphere a fine-grained surface.
    const sphereRadius = .55, count = hero ? 860 : 500;
    for (let i = 0; i < count; i++) {
      const y = 1 - 2 * i / (count - 1), ringRadius = Math.sqrt(1 - y * y), a = i * 2.3999632297 + t * .11;
      const p = project(Math.cos(a) * ringRadius * sphereRadius, y * sphereRadius, Math.sin(a) * ringRadius * sphereRadius);
      dot(ctx, p[0], p[1], p[2] < 0 ? .85 : .6, `rgba(${ink},${p[2] < 0 ? .56 : .17})`);
    }
    for (let lat = -2; lat <= 2; lat++) {
      const latitude = lat * .23, r = Math.sqrt(sphereRadius * sphereRadius - latitude * latitude);
      const points = [];
      for (let j = 0; j <= 120; j++) { const a = j / 120 * TAU;points.push(project(Math.cos(a) * r, latitude, Math.sin(a) * r)); }
      line(ctx, points, `rgba(${ink},.14)`, .5);
    }
    for (let k = 0; k < 5; k++) {
      const inclination = .35 + k * .55 + amount * .003, rotation = k * .65 + t * .025, orbitRadius = .78 + k * .054;
      function orbitPoint(a) {
        const x = Math.cos(a) * orbitRadius, z = Math.sin(a) * orbitRadius, y = z * Math.sin(inclination), zz = z * Math.cos(inclination);
        return project(x * Math.cos(rotation) - y * Math.sin(rotation), x * Math.sin(rotation) + y * Math.cos(rotation), zz);
      }
      for (let j = 0; j < 160; j++) {
        const p1 = orbitPoint(j / 160 * TAU), p2 = orbitPoint((j + 1) / 160 * TAU);
        line(ctx, [p1, p2], `rgba(${ink},${p1[2] < 0 ? .75 : .24})`, k === 2 ? 1.1 : .7);
      }
      const p = orbitPoint(t * (.13 + k * .017) + k * 1.9);
      ctx.shadowBlur = light ? 0 : 11;ctx.shadowColor = '#e4be70';dot(ctx, p[0], p[1], k === 2 ? 3 : 2, light ? '#9b712c' : '#e9cb8e');ctx.shadowBlur = 0;
      ctx.beginPath();ctx.arc(p[0], p[1], k === 2 ? 6 : 4.8, 0, TAU);ctx.strokeStyle = `rgba(${ink},.32)`;ctx.lineWidth = .6;ctx.stroke();
    }
    dot(ctx, cx, cy, 2, `rgba(${ink},.8)`);
    if (hero) {
      ctx.font = '10px Georgia';ctx.textAlign = 'center';ctx.fillStyle = `rgba(${ink},.55)`;
      ctx.fillText('N', cx, cy - radius * 1.24);ctx.fillText('S', cx, cy + radius * 1.27);ctx.fillText('W', cx - radius * 1.26, cy + 4);ctx.fillText('E', cx + radius * 1.26, cy + 4);
    }
  }
  function drawTerrain(canvas, t, amount = 60) {
    const size = sizes.get(canvas);if (!size) return;
    const { ctx, width: w, height: h } = size;ctx.clearRect(0, 0, w, h);
    const scale = Math.min(w / 380, h / 250);ctx.save();ctx.translate(w * .5, h * .51);ctx.scale(scale, scale);
    for (let level = 0; level < 43; level++) {
      const radius = .12 + level / 41, points = [];
      for (let j = 0; j <= 220; j++) {
        const a = j / 220 * TAU;
        const ripple = 1 + .13 * Math.cos(3 * a + radius * 2 + t * .12) + (.045 + amount / 1200) * Math.sin(5 * a - radius * 2 + t * .08) + .03 * Math.cos(8 * a);
        const x = radius * ripple * 163 * Math.cos(a), y = radius * ripple * 83 * Math.sin(a);
        points.push([x + 23 * (1 - radius), y - .27 * x - 38 * (1 - radius * radius)]);
      }
      line(ctx, points, level % 5 === 0 ? '#b5c69bb3' : '#8fa98765', level % 5 === 0 ? 1 : .65);
    }
    ctx.restore();
  }
  function drawWave(canvas, t, amount = 60) {
    const size = sizes.get(canvas);if (!size) return;
    const { ctx, width: w, height: h } = size;ctx.clearRect(0, 0, w, h);
    for (let row = 0; row < 36; row++) {
      const points = [];
      for (let col = 0; col <= 100; col++) {
        const x = col / 100, envelope = Math.sin(x * Math.PI);
        const wave = Math.sin(x * 8 + row * .12 + t * .45) * Math.cos(x * 2.4 + row * .035 + t * .12);
        points.push([x * w * 1.15 - w * .075, h * .25 + row * h * .014 + wave * envelope * h * (.14 + amount / 750)]);
      }
      line(ctx, points, `rgba(144,188,200,${.16 + Math.sin(row / 36 * Math.PI) * .5})`, row % 6 === 0 ? 1 : .6);
    }
  }
  function drawStudy(canvas, type, t, amount) {
    if (type === 'terrain') drawTerrain(canvas, t, amount);else if (type === 'wave') drawWave(canvas, t, amount);else drawOrbit(canvas, t, amount);
  }
  function drawPreviews() { previewCanvases.forEach(canvas => { fitCanvas(canvas);drawStudy(canvas, canvas.dataset.preview, 7, 60); }); }
  function renderHero() { drawOrbit(heroCanvas, time, 60, true); }
  function renderExperiment() { drawStudy(experimentCanvas, activeExperiment, experimentTime, intensityValue); }
  function shouldAnimate() { return !document.hidden && (dialog.open ? !experimentPaused : heroVisible && !paused); }
  function tick(stamp) {
    animationFrame = 0;
    const delta = lastFrame ? Math.min((stamp - lastFrame) / 1000, .05) : 0;lastFrame = stamp;
    if (dialog.open) { experimentTime += delta;renderExperiment(); }
    else { time += delta;smoothX += (pointerX - smoothX) * .04;smoothY += (pointerY - smoothY) * .04;renderHero(); }
    if (shouldAnimate()) animationFrame = requestAnimationFrame(tick);
  }
  function schedule() {
    if (shouldAnimate()) { if (!animationFrame) { lastFrame = 0;animationFrame = requestAnimationFrame(tick); } }
    else { cancelAnimationFrame(animationFrame);animationFrame = 0;lastFrame = 0; }
  }
  function applyTheme() {
    root.dataset.theme = theme;
    const label = `切换到${theme === 'dark' ? '浅' : '深'}色主题`;themeButton.setAttribute('aria-label', label);themeButton.title = label;
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#101313' : '#f4f5f0';renderHero();
  }
  themeButton.addEventListener('click', () => { theme = theme === 'dark' ? 'light' : 'dark';applyTheme();try { localStorage.setItem('atlas-theme', theme); } catch { /* Use the preference for this visit. */ } });
  function syncMotion() {
    motionButton.setAttribute('aria-pressed', String(paused));motionButton.querySelector('span').textContent = paused ? '播放动效' : '暂停动效';motionButton.querySelector('use').setAttribute('href', paused ? '#play' : '#pause');
    pauseButton.textContent = experimentPaused ? '播放' : '暂停';pauseButton.setAttribute('aria-pressed', String(experimentPaused));schedule();
  }
  motionButton.addEventListener('click', () => { paused = !paused;syncMotion(); });
  reducedMotion.addEventListener('change', e => { paused = e.matches;experimentPaused = e.matches;syncMotion(); });
  heroCanvas.addEventListener('pointermove', e => {
    if (reducedMotion.matches || paused) return;
    const r = heroCanvas.getBoundingClientRect();pointerX = (e.clientX - r.left) / r.width * 2 - 1;pointerY = (e.clientY - r.top) / r.height * 2 - 1;
  });
  heroCanvas.addEventListener('pointerleave', () => { pointerX = 0;pointerY = 0; });
  function closeMenu() { navigation.classList.remove('open');menuButton.setAttribute('aria-expanded', 'false');menuButton.setAttribute('aria-label', '打开导航菜单'); }
  menuButton.addEventListener('click', () => { const open = navigation.classList.toggle('open');menuButton.setAttribute('aria-expanded', String(open));menuButton.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单'); });
  navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && navigation.classList.contains('open')) { closeMenu();menuButton.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.nav')) closeMenu(); });
  document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    document.querySelectorAll('.filter').forEach(item => { const selected = item === button;item.classList.toggle('active', selected);item.setAttribute('aria-pressed', String(selected)); });
    document.querySelector('#experiments').hidden = filter === 'archive';document.querySelector('#archive').hidden = filter === 'experiments';document.querySelector('#archive details').open = filter === 'archive';
    document.querySelector('#filter-status').textContent = filter === 'archive' ? '3 项内容，正在整理' : '点击封面，进入实验';if (filter !== 'archive') drawPreviews();
  }));
  const studies = {
    orbit: { title: '星轨 · Orbital study', description: '交错的轨道，缓慢运行的星体。调整形态，改变轨道的倾角。' },
    terrain: { title: '山川 · Contour study', description: '一片并不存在的山川。调整形态，探索等高线从平缓到曲折的变化。' },
    wave: { title: '回响 · Wave study', description: '重叠的曲线组成流动的波场。调整形态，改变波动的幅度。' }
  };
  document.querySelectorAll('[data-experiment]').forEach(button => button.addEventListener('click', () => {
    activeExperiment = button.dataset.experiment;document.querySelector('#experiment-title').textContent = studies[activeExperiment].title;document.querySelector('#experiment-description').textContent = studies[activeExperiment].description;experimentCanvas.setAttribute('aria-label', studies[activeExperiment].description);
    intensityValue = 60;intensity.value = '60';document.querySelector('#intensity-value').value = '60';experimentTime = 7;experimentPaused = reducedMotion.matches;status.textContent = '调整参数，探索不同的形态。';
    dialog.showModal();document.body.classList.add('dialog-open');fitCanvas(experimentCanvas);renderExperiment();syncMotion();
  }));
  document.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target !== dialog) return;const r = dialog.getBoundingClientRect();if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); });
  dialog.addEventListener('close', () => { document.body.classList.remove('dialog-open');schedule(); });
  intensity.addEventListener('input', () => { intensityValue = Number(intensity.value);document.querySelector('#intensity-value').value = intensity.value;renderExperiment(); });
  pauseButton.addEventListener('click', () => { experimentPaused = !experimentPaused;syncMotion();status.textContent = experimentPaused ? '已暂停，可以调节参数或保存当前图像。' : '动效播放中。'; });
  document.querySelector('#experiment-reset').addEventListener('click', () => { intensity.value = '60';intensityValue = 60;document.querySelector('#intensity-value').value = '60';experimentTime = 7;renderExperiment();status.textContent = '形态与时间已重置。'; });
  document.querySelector('#experiment-save').addEventListener('click', () => {
    const exportCanvas = document.createElement('canvas');exportCanvas.width = experimentCanvas.width;exportCanvas.height = experimentCanvas.height;
    const ctx = exportCanvas.getContext('2d');ctx.fillStyle = '#131b19';ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);ctx.drawImage(experimentCanvas, 0, 0);
    exportCanvas.toBlob(blob => { if (!blob) { status.textContent = '图像生成失败，请重试。';return; }const url = URL.createObjectURL(blob);const link = document.createElement('a');link.href = url;link.download = `atlas-${activeExperiment}.png`;link.click();setTimeout(() => URL.revokeObjectURL(url), 1000);status.textContent = '图像已生成，请在浏览器下载中查看。'; }, 'image/png');
  });
  const heroObserver = new IntersectionObserver(entries => { heroVisible = entries[0].isIntersecting;schedule(); }, { threshold: .05 });heroObserver.observe(heroCanvas);
  const sections = [...document.querySelectorAll('main > section[id]')], navLinks = [...navigation.querySelectorAll('a')];let scrollQueued = false;
  function updateActiveSection() {
    let current = sections[0].id;for (const section of sections) if (section.getBoundingClientRect().top <= innerHeight * .38) current = section.id;
    navLinks.forEach(link => { const active = link.hash === `#${current}`;link.classList.toggle('active', active);if (active) link.setAttribute('aria-current', 'location');else link.removeAttribute('aria-current'); });scrollQueued = false;
  }
  window.addEventListener('scroll', () => { if (!scrollQueued) { scrollQueued = true;requestAnimationFrame(updateActiveSection); } }, { passive: true });
  const resizeObserver = new ResizeObserver(() => { fitCanvas(heroCanvas);renderHero();drawPreviews();if (dialog.open) { fitCanvas(experimentCanvas);renderExperiment(); } });
  resizeObserver.observe(heroCanvas);previewCanvases.forEach(canvas => resizeObserver.observe(canvas));resizeObserver.observe(experimentCanvas);document.addEventListener('visibilitychange', schedule);
  function updateClock() { const now = new Date(), clock = document.querySelector('#clock');clock.textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });clock.dateTime = now.toISOString();document.querySelector('#year').textContent = now.getFullYear(); }
  fitCanvas(heroCanvas);applyTheme();drawPreviews();syncMotion();updateActiveSection();updateClock();setInterval(updateClock, 30000);
})();
