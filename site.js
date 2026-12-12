/* No trackers, external requests or browser-side publishing credentials. */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const themeButton = $('.theme-toggle');
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    themeButton?.setAttribute('aria-label', `切换到${theme === 'dark' ? '浅' : '深'}色主题`);
    $('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#080e19' : '#f5f7fa');
  }
  try { setTheme(localStorage.getItem('ai-notes-theme') === 'light' ? 'light' : 'dark'); } catch { setTheme('dark'); }
  themeButton?.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(theme);
    try { localStorage.setItem('ai-notes-theme', theme); } catch { /* Storage is optional. */ }
  });
  const menu = $('.menu-toggle'), navigation = $('#navigation');
  function closeMenu() { navigation?.classList.remove('open'); menu?.setAttribute('aria-expanded', 'false'); menu?.setAttribute('aria-label', '打开导航'); }
  menu?.addEventListener('click', () => {
    const open = navigation.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  });
  $$('#navigation a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
  document.addEventListener('click', event => { if (!event.target.closest('.nav')) closeMenu(); });

  $$('.article-collection').forEach(collection => {
    const cards = $$('.post-card', collection), filters = $$('.filter', collection);
    const input = $('input[type="search"]', collection), status = $('.search-count', collection);
    let category = new URLSearchParams(location.search).get('category') || 'all';
    if (!filters.some(button => button.dataset.filter === category)) category = 'all';
    function update() {
      const query = (input?.value || '').trim().toLocaleLowerCase();
      let count = 0;
      cards.forEach(card => { const show = (category === 'all' || card.dataset.category === category) && card.dataset.search.includes(query); card.hidden = !show; if (show) count++; });
      filters.forEach(button => { const active = button.dataset.filter === category; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
      const empty = $('.empty-search', collection); if (empty) empty.hidden = count > 0;
      if (status) status.textContent = `共 ${count} 篇文章${query ? ` · 搜索“${input.value.trim()}”` : ''}`;
    }
    filters.forEach(button => button.addEventListener('click', () => { category = button.dataset.filter; update(); }));
    input?.addEventListener('input', update);
    $('.clear-search', collection)?.addEventListener('click', () => { category = 'all'; if (input) input.value = ''; update(); input?.focus(); });
    update();
  });

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const field = document.createElement('textarea'); field.value = text; field.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.append(field); field.select(); let success = false;
      try { success = document.execCommand('copy'); } catch { /* Offer manual selection below. */ }
      field.remove(); return success;
    }
  }
  $('.copy-feed')?.addEventListener('click', async event => {
    const button = event.currentTarget, success = await copyText(button.dataset.copy);
    $('.copy-status').textContent = success ? '已复制，可粘贴到 RSS 阅读器或成员订阅配置。' : '浏览器未允许复制，请选中上方地址手动复制。';
    if (!success) { const range = document.createRange(); range.selectNodeContents($('.rss-address code')); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); }
  });
  $$('.article-prose pre').forEach(pre => {
    const code = $('code', pre); if (!code) return;
    const language = document.createElement('span'); language.className = 'code-language'; language.textContent = code.className.replace('language-', '') || 'text';
    const button = document.createElement('button'); button.className = 'code-copy'; button.textContent = '复制'; button.setAttribute('aria-label', '复制代码');
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer); const success = await copyText(code.textContent); button.textContent = success ? '已复制' : '请手动复制';
      if (!success) { const range = document.createRange(); range.selectNodeContents(code); window.getSelection().removeAllRanges(); window.getSelection().addRange(range); }
      timer = setTimeout(() => { button.textContent = '复制'; }, 2200);
    });
    pre.append(language, button);
  });
  $$('.article-prose table').forEach(table => { const wrapper = document.createElement('div'); wrapper.className = 'table-scroll'; wrapper.tabIndex = 0; wrapper.setAttribute('role', 'region'); wrapper.setAttribute('aria-label', '表格，可横向滚动'); table.before(wrapper); wrapper.append(table); });
  const progress = $('.reading-progress span'), prose = $('.article-prose');
  if (progress && prose) {
    const headings = $$('h2,h3', prose), tocLinks = $$('.toc nav a');
    let pending = false;
    function updateReading() {
      pending = false;
      const start = prose.getBoundingClientRect().top + window.scrollY - 120;
      const length = Math.max(1, prose.offsetHeight - window.innerHeight + 160);
      progress.style.transform = `scaleX(${Math.min(1, Math.max(0, (window.scrollY - start) / length))})`;
      let current = headings[0]?.id;
      headings.forEach(heading => { if (heading.getBoundingClientRect().top < 180) current = heading.id; });
      tocLinks.forEach(link => { const active = link.hash === `#${current}`; link.classList.toggle('active', active); if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
    }
    window.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(updateReading); } }, { passive: true });
    window.addEventListener('resize', updateReading); updateReading();
  }

  // A procedural feature-space surface, not a model performance display.
  const neural = $('#neural-canvas');
  if (neural) {
    const ctx = neural.getContext('2d'), toggle = $('#motion-toggle');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 500, height = 340, phase = 0, previous = 0, frame = 0;
    let paused = reducedMotion.matches, visible = true, pointerX = 0, pointerY = 0;
    function buttonState() { toggle.textContent = paused ? '播放动效' : '暂停动效'; toggle.setAttribute('aria-pressed', String(paused)); }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      const light = document.documentElement.dataset.theme === 'light';
      const scale = Math.min(width / 500, height / 315), cx = width * .5, cy = height * .49;
      ctx.strokeStyle = light ? '#cad8e77a' : '#273a5550'; ctx.lineWidth = .6;
      const spacing = 28 * scale;
      for (let x = cx % spacing; x < width; x += spacing) { ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, height - 18); ctx.stroke(); }
      for (let y = cy % spacing; y < height; y += spacing) { ctx.beginPath(); ctx.moveTo(15, y); ctx.lineTo(width - 15, y); ctx.stroke(); }
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, width * .48);
      glow.addColorStop(0, light ? '#46b8d910' : '#28589826'); glow.addColorStop(1, '#15507400'); ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
      const points = [], rows = 23, columns = 48;
      const angle = -.38 + pointerX * .2;
      for (let row = 0; row < rows; row++) {
        const ring = row / (rows - 1) * Math.PI * 2;
        for (let column = 0; column < columns; column++) {
          const t = column / (columns - 1), x = (t - .5) * 400;
          const radius = 32 + 66 * Math.pow(Math.sin(t * Math.PI), 1.2);
          const twist = ring + t * Math.PI * 1.45 + Math.sin(phase * .27) * .18;
          const y = Math.cos(twist) * radius * (.85 + .1 * Math.sin(t * 12 + phase * .4));
          const z = Math.sin(twist) * radius;
          const rotatedX = x * Math.cos(angle) + z * Math.sin(angle);
          const rotatedZ = -x * Math.sin(angle) + z * Math.cos(angle);
          const rotatedY = y * .83 + rotatedZ * .26 + pointerY * t * 22;
          const perspective = 620 / (620 + rotatedZ);
          points.push({ x: cx + rotatedX * scale * perspective, y: cy + rotatedY * scale * perspective, z: rotatedZ, t, row, column });
        }
      }
      points.forEach((point, index) => {
        const depth = (point.z + 180) / 360;
        const alpha = Math.max(.08, .46 - depth * .33);
        ctx.strokeStyle = light ? `rgba(31,116,151,${alpha})` : `rgba(88,161,214,${alpha})`; ctx.lineWidth = .65 * scale;
        if (point.column < columns - 1) { const next = points[index + 1]; ctx.beginPath(); ctx.moveTo(point.x, point.y); ctx.lineTo(next.x, next.y); ctx.stroke(); }
        if (point.row < rows - 1 && point.column % 2 === 0) { const next = points[index + columns]; ctx.beginPath(); ctx.moveTo(point.x, point.y); ctx.lineTo(next.x, next.y); ctx.stroke(); }
        const pulse = Math.pow(Math.max(0, Math.cos(point.t * 7 - phase * .65)), 16);
        const bright = .3 + (1 - depth) * .45 + pulse * .25;
        ctx.fillStyle = light ? `rgba(20,117,145,${bright})` : `rgba(${Math.round(90 + pulse * 65)},${Math.round(177 + pulse * 58)},${Math.round(222 + pulse * 20)},${bright})`;
        ctx.beginPath(); ctx.arc(point.x, point.y, (pulse > .7 ? 1.6 : 1) * scale, 0, Math.PI * 2); ctx.fill();
      });
      ctx.strokeStyle = light ? '#53798d' : '#64899a'; ctx.lineWidth = 1;
      [[20,30],[width-20,30],[20,height-28],[width-20,height-28]].forEach(([x,y],i) => { const dx = i%2 ? -1:1, dy = i<2 ? 1:-1; ctx.beginPath(); ctx.moveTo(x+8*dx,y);ctx.lineTo(x,y);ctx.lineTo(x,y+8*dy);ctx.stroke(); });
    }
    function tick(timestamp) { frame = 0; if (paused || !visible || document.hidden) return; if (previous) phase += Math.min(50, timestamp - previous) / 1000; previous = timestamp; draw(); frame = requestAnimationFrame(tick); }
    function resume() { cancelAnimationFrame(frame); previous = 0; draw(); if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick); }
    function resize() { const bounds = neural.getBoundingClientRect(); width = bounds.width; height = bounds.height; const dpr = Math.min(devicePixelRatio || 1, 2); neural.width = Math.round(width*dpr); neural.height = Math.round(height*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); draw(); }
    neural.addEventListener('pointermove', event => { const bounds=neural.getBoundingClientRect();pointerX=(event.clientX-bounds.left)/width-.5;pointerY=(event.clientY-bounds.top)/height-.5;if(paused)draw(); });
    neural.addEventListener('pointerleave', () => { pointerX=0;pointerY=0;if(paused)draw(); });
    toggle.addEventListener('click', () => { paused=!paused;buttonState();resume(); });
    reducedMotion.addEventListener('change', event => { paused=event.matches;buttonState();resume(); });
    new ResizeObserver(resize).observe(neural);
    new IntersectionObserver(entries => { visible=entries[0].isIntersecting;resume(); }).observe(neural);
    new MutationObserver(draw).observe(document.documentElement, { attributes:true,attributeFilter:['data-theme'] });
    document.addEventListener('visibilitychange',resume);buttonState();resize();resume();
  }

  const inputCanvas=$('#input-canvas'), outputCanvas=$('#output-canvas');
  if (inputCanvas && outputCanvas) {
    const input=inputCanvas.getContext('2d',{willReadFrequently:true}), output=outputCanvas.getContext('2d');
    const W=inputCanvas.width,H=inputCanvas.height,status=$('#lab-status'), fileInput=$('#image-upload');
    let effect='edge', uploadVersion=0;
    const names={gray:'灰度',edge:'Sobel 边缘',sharpen:'锐化'};
    function sample() {
      const sky=input.createLinearGradient(0,0,W,H);sky.addColorStop(0,'#173c5f');sky.addColorStop(.55,'#367e91');sky.addColorStop(1,'#cfad87');input.fillStyle=sky;input.fillRect(0,0,W,H);
      const sun=input.createRadialGradient(435,106,2,435,106,55);sun.addColorStop(0,'#fff4d1');sun.addColorStop(.8,'#f7d39e');sun.addColorStop(1,'#d4a57f');input.fillStyle=sun;input.beginPath();input.arc(435,106,52,0,Math.PI*2);input.fill();
      const mountain=(points,color)=>{input.fillStyle=color;input.beginPath();input.moveTo(0,H);points.forEach(([x,y])=>input.lineTo(x,y));input.lineTo(W,H);input.closePath();input.fill();};
      mountain([[0,230],[92,124],[175,232],[290,92],[420,246],[520,169],[600,237]],'#1c4765');
      mountain([[0,275],[120,206],[236,278],[350,190],[480,282],[600,214]],'#17314c');
      mountain([[0,305],[139,253],[275,325],[440,249],[600,295]],'#0c2038');
      input.strokeStyle='#5bc5c18a';input.lineWidth=1;
      for(let x=-W;x<W*2;x+=55){input.beginPath();input.moveTo(W/2+(x-W/2)*.16,278);input.lineTo(x,H);input.stroke();}
      [288,304,326,355].forEach(y=>{input.beginPath();input.moveTo(0,y);input.lineTo(W,y);input.stroke();});
      input.fillStyle='#8de2d3';input.fillRect(76,213,41,41);input.fillStyle='#458694';input.beginPath();input.moveTo(117,213);input.lineTo(136,200);input.lineTo(136,241);input.lineTo(117,254);input.fill();input.fillStyle='#b2efe1';input.beginPath();input.moveTo(76,213);input.lineTo(95,200);input.lineTo(136,200);input.lineTo(117,213);input.fill();
      $('#input-name').textContent='生成测试图';
    }
    function process() {
      const source=input.getImageData(0,0,W,H), result=output.createImageData(W,H), data=source.data, dest=result.data;
      const gray=new Float32Array(W*H);
      for(let i=0;i<gray.length;i++){const p=i*4;gray[i]=.299*data[p]+.587*data[p+1]+.114*data[p+2];}
      if(effect==='gray'){
        for(let i=0;i<gray.length;i++){const p=i*4;dest[p]=dest[p+1]=dest[p+2]=gray[i];dest[p+3]=255;}
      }else if(effect==='edge'){
        const magnitudes=new Float32Array(W*H);let max=0;
        for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
          const i=y*W+x;
          const gx=-gray[i-W-1]+gray[i-W+1]-2*gray[i-1]+2*gray[i+1]-gray[i+W-1]+gray[i+W+1];
          const gy=-gray[i-W-1]-2*gray[i-W]-gray[i-W+1]+gray[i+W-1]+2*gray[i+W]+gray[i+W+1];
          const magnitude=Math.hypot(gx,gy);magnitudes[i]=magnitude;if(magnitude>max)max=magnitude;
        }
        for(let i=0;i<gray.length;i++){const p=i*4,value=max?magnitudes[i]/max*255:0;dest[p]=dest[p+1]=dest[p+2]=value;dest[p+3]=255;}
      }else{
        dest.set(data);
        for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)for(let channel=0;channel<3;channel++){
          const p=(y*W+x)*4+channel;dest[p]=5*data[p]-data[p-4]-data[p+4]-data[p-W*4]-data[p+W*4];
        }
      }
      output.putImageData(result,0,0);$('#effect-name').textContent=names[effect];
      outputCanvas.setAttribute('aria-label',`图像处理结果：${names[effect]}`);
      $$('.lab-tabs button').forEach(button=>{const active=button.dataset.effect===effect;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
    }
    $$('.lab-tabs button').forEach(button=>button.addEventListener('click',()=>{effect=button.dataset.effect;process();}));
    $('#reset-image').addEventListener('click',()=>{uploadVersion++;fileInput.value='';sample();process();status.textContent='已恢复测试图。图像仅在浏览器内处理，不会上传。';});
    fileInput.addEventListener('change',async()=>{
      const file=fileInput.files?.[0];if(!file)return;
      const version=++uploadVersion;
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024){status.textContent='请选择不超过 10 MB 的 PNG、JPEG 或 WebP 图片。';fileInput.value='';return;}
      status.textContent='正在浏览器内读取图像…';
      const url=URL.createObjectURL(file),img=new Image();
      try{
        await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url;});
        if(version!==uploadVersion)return;
        const ratio=Math.min(W/img.naturalWidth,H/img.naturalHeight),w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;
        input.fillStyle='#101927';input.fillRect(0,0,W,H);input.drawImage(img,(W-w)/2,(H-h)/2,w,h);$('#input-name').textContent=file.name;process();status.textContent='已处理你的图片，仅保留在当前浏览器页面内。';
      }catch{if(version===uploadVersion)status.textContent='无法读取这张图片，请换一张 PNG、JPEG 或 WebP 图片。';}
      finally{URL.revokeObjectURL(url);fileInput.value='';}
    });
    sample();process();
  }
})();
