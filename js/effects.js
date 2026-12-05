/* Semua animasi dan kejutan */
const Effects = (() => {
  const { $, $$, toast } = App;
  const cfg = () => App.data.animasi;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mouse = { x: -999, y: -999 };
  let bg, bx, fx, fc, W, H, dots = [], bits = [], io, roleTimer, slideTimer, slide = 0, speed = 0, lastY = 0, offs = [0, -600], matrixUntil = 0, cols = [], snowUntil = 0, idle;
  const color = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
  let pal = [];

  function resize() {
    W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 2);
    [[bg, bx], [fx, fc]].forEach(([c, x]) => { c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); });
    seed();
  }
  function seed() {
    const n = cfg().partikel ? Math.min(+cfg().jumlahPartikel || 0, 250, Math.round(W / 9)) : 0;
    dots = Array.from({ length: n }, () => ({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-.4, .4), vy: rnd(-.4, .4), r: rnd(1, 2.8), c: Math.floor(rnd(0, 3)) }));
    cols = Array.from({ length: Math.ceil(W / 18) }, () => rnd(-50, 0));
  }
  function add(o) { if (bits.length < 900) bits.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 1, fade: .015, size: 6, rot: rnd(0, 6), vr: rnd(-.2, .2), c: pal[Math.floor(rnd(0, 3))] }, o)); }
  function burst(x, y, n = 18, power = 5, shape) { for (let i = 0; i < n; i++) { const a = rnd(0, 7), s = rnd(1, power); add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: .12, size: rnd(4, 10), shape: shape || ['sq', 'dot', 'star'][i % 3] }); } }
  function star(x, y, r) { fc.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? r / 2.4 : r; fc.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } fc.fill(); }

  let tick = 0;
  function loop() {
    requestAnimationFrame(loop); tick++;
    if (tick % 20 === 1) pal = [color('utama'), color('kedua'), color('ketiga')];
    bx.clearRect(0, 0, W, H);
    for (let i = 0; i < dots.length; i++) {
      const p = dots[i]; p.x += p.vx; p.y += p.vy + speed * .02 * p.r;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 130 && d > 0) { p.x += dx / d * 2.4; p.y += dy / d * 2.4; bx.strokeStyle = pal[1]; bx.globalAlpha = (1 - d / 130) * .8; bx.beginPath(); bx.moveTo(p.x, p.y); bx.lineTo(mouse.x, mouse.y); bx.stroke(); }
      p.x = (p.x + W) % W; p.y = (p.y + H) % H;
      bx.globalAlpha = .75; bx.fillStyle = pal[p.c]; bx.beginPath(); bx.arc(p.x, p.y, p.r, 0, 7); bx.fill();
      for (let j = i + 1; j < dots.length; j++) { const q = dots[j], e = Math.hypot(p.x - q.x, p.y - q.y); if (e < 110) { bx.globalAlpha = (1 - e / 110) * .3; bx.strokeStyle = pal[p.c]; bx.beginPath(); bx.moveTo(p.x, p.y); bx.lineTo(q.x, q.y); bx.stroke(); } }
    }
    bx.globalAlpha = 1;
    if (cfg().partikel && Math.random() < .006) add({ x: rnd(0, W), y: rnd(0, H * .4), vx: 13, vy: 5, fade: .022, shape: 'comet', size: 3 });
    fc.clearRect(0, 0, W, H);
    const now = Date.now();
    if (now < matrixUntil) { fc.fillStyle = '#000b'; fc.fillRect(0, 0, W, H); fc.font = '16px monospace'; cols.forEach((y, i) => { for (let k = 0; k < 14; k++) { fc.fillStyle = k ? `rgba(34,255,120,${1 - k / 14})` : '#fff'; fc.fillText(String.fromCharCode(0x30A0 + (i * 7 + k * 13 + (tick >> 3)) % 96), i * 18, (y - k) * 18); } cols[i] = y > H / 18 + 14 ? rnd(-20, 0) : y + .6; }); }
    if (now < snowUntil && tick % 2 === 0) add({ x: rnd(0, W), y: -10, vx: rnd(-1, 1), vy: rnd(1.5, 3.5), fade: .003, size: rnd(12, 26), shape: 'snow', c: '#bae6fd' });
    bits = bits.filter(b => b.life > 0 && b.y < H + 40);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.vy += b.g; b.vx *= .99; b.life -= b.fade; b.rot += b.vr;
      fc.globalAlpha = Math.max(0, Math.min(1, b.life * 1.6)); fc.fillStyle = fc.strokeStyle = b.c;
      if (b.shape === 'sq') { fc.save(); fc.translate(b.x, b.y); fc.rotate(b.rot); fc.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2); fc.restore(); }
      else if (b.shape === 'star') star(b.x, b.y, b.size * .8);
      else if (b.shape === 'snow') { fc.font = b.size + 'px sans-serif'; fc.fillText('❄', b.x, b.y); }
      else if (b.shape === 'comet') { fc.lineWidth = 2; fc.beginPath(); fc.moveTo(b.x, b.y); fc.lineTo(b.x - b.vx * 8, b.y - b.vy * 8); fc.stroke(); }
      else if (b.shape === 'ring') { fc.lineWidth = 3; fc.beginPath(); fc.arc(b.x, b.y, Math.max(0, 1 - b.life) * 70, 0, 7); fc.stroke(); }
      else { fc.beginPath(); fc.arc(b.x, b.y, Math.max(0, b.size / 2 * b.life), 0, 7); fc.fill(); }
    }
    fc.globalAlpha = 1;
    /* kursor */
    ring.x += (mouse.x - ring.x) * .16; ring.y += (mouse.y - ring.y) * .16;
    $('#cursorRing').style.transform = `translate(${ring.x}px,${ring.y}px)`;
    $('#cursorDot').style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
    /* teks berjalan mengikuti kecepatan scroll */
    speed *= .92;
    $$('.track').forEach((t, i) => { const half = t.scrollWidth / 2 || 1; offs[i] += +t.dataset.dir * (1 + Math.min(Math.abs(speed), 60) * .35); offs[i] = ((offs[i] % half) - half) % half; t.style.transform = `translateX(${offs[i]}px) skewX(${Math.max(-15, Math.min(15, speed * .3))}deg)`; });
  }
  const ring = { x: 0, y: 0 };

  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    speed += (y - lastY) * .25;
    $('#progress').style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    $('#nav').classList.toggle('hide', y > lastY && y > 300 && !$('#menu.open'));
    $('#rocket').classList.toggle('show', y > 500);
    lastY = y;
    const tl = $('.timeline'); if (tl) { const r = tl.getBoundingClientRect(); $('.line i').style.height = Math.max(0, Math.min(1, (innerHeight * .7 - r.top) / r.height)) * 100 + '%'; }
    let cur = 'home'; $$('main section').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s.id; });
    $$('#menu a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
    const av = $('#avatarWrap'); if (av && y < innerHeight) av.style.translate = `0 ${y * .18}px`;
  }

  function count(el) {
    const to = +el.dataset.to, t0 = performance.now();
    const step = t => { const k = Math.max(0, Math.min(1, (t - t0) / 1800)); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))) + el.dataset.suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function scramble(el) {
    if (el._busy || document.body.classList.contains('editing')) return;
    el._busy = true; const text = el.textContent, set = '!<>-_\\/[]{}=+*^?#ABXZ01'; let f = 0;
    const id = setInterval(() => { f += .6; el.textContent = [...text].map((c, i) => i < f || c === ' ' ? c : set[Math.floor(rnd(0, set.length))]).join(''); if (f >= text.length) { clearInterval(id); el.textContent = text; el._busy = false; } }, 30);
  }

  function typing() {
    clearTimeout(roleTimer); const list = App.data.profil.peran; if (!list.length) return;
    let i = 0, n = 0, del = false;
    (function step() {
      const el = $('#role'); if (!el) return; const w = [...String(list[i % list.length])];
      n += del ? -1 : 1; el.textContent = w.slice(0, n).join('');
      let wait = del ? 40 : 90;
      if (!del && n >= w.length) { del = true; wait = 1700; } else if (del && n <= 0) { del = false; i++; wait = 300; }
      roleTimer = setTimeout(step, wait);
    })();
  }
  function showSlide(i) {
    const s = $$('.slide'); if (!s.length) return; slide = (i + s.length) % s.length;
    s.forEach((el, k) => { let d = k - slide; if (d > s.length / 2) d -= s.length; if (d < -s.length / 2) d += s.length; el.style.transform = `translateX(${d * 62}%) translateZ(${-Math.abs(d) * 220}px) rotateY(${-d * 32}deg)`; el.style.opacity = Math.abs(d) > 1 ? 0 : d ? .45 : 1; el.style.zIndex = 10 - Math.abs(d); });
    $$('.dots button').forEach((b, k) => b.classList.toggle('on', k === slide));
  }

  function mount() {
    const c = cfg();
    io?.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const el = e.target; el.classList.add('in'); $$('.count', el).forEach(count); $$('.scramble', el).forEach(scramble); io.unobserve(el); }), { threshold: .12 });
    $$('.rv').forEach(el => { if (!c.reveal) el.classList.remove('rv'); io.observe(el); });
    $('.blobs').querySelectorAll('i').forEach(b => b.hidden = !c.blob);
    $('#surprise').hidden = !c.kejutan;
    document.body.classList.toggle('cur', c.kursor && matchMedia('(pointer:fine)').matches);
    typing(); clearInterval(slideTimer); showSlide(0);
    slideTimer = setInterval(() => { if (!document.body.classList.contains('editing') && !$('.carousel:hover')) showSlide(slide + 1); }, 4500);
    seed(); onScroll(); resetIdle();
  }

  /* ---------- KEJUTAN ---------- */
  function party() { for (let i = 0; i < 8; i++) setTimeout(() => burst(rnd(W * .1, W * .9), rnd(H * .1, H * .6), 55, 9), i * 220); }
  function fireworks() { for (let i = 0; i < 10; i++) setTimeout(() => { const x = rnd(W * .1, W * .9), y = rnd(H * .1, H * .55); burst(x, y, 70, 7, 'dot'); add({ x, y, shape: 'ring', fade: .025 }); }, i * 300); }
  function disco() { document.body.classList.add('disco'); party(); setTimeout(() => document.body.classList.remove('disco'), 6000); }
  function gravity() {
    const els = $$('main .card, main h1, main .btn, main .head').filter(e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    els.forEach(e => { e.classList.add('fall'); e.style.transform = `translateY(${innerHeight - e.getBoundingClientRect().top - rnd(30, 90)}px) rotate(${rnd(-35, 35)}deg)`; });
    setTimeout(() => els.forEach(e => e.style.transform = ''), 3000);
    setTimeout(() => els.forEach(e => e.classList.remove('fall')), 4600);
  }
  const timed = (el, cls, ms) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
  function ufo() { if ($('.ufo')) return; const u = document.createElement('div'); u.className = 'ufo'; u.textContent = '🛸'; document.body.appendChild(u); setTimeout(() => u.remove(), 7100); }
  const surprises = [
    ['🎉 PESTA DADAKAN!', party], ['🪂 Ups, gravitasinya bocor!', gravity], ['🛸 Ada tamu dari luar angkasa!', ufo],
    ['🕶️ Masuk ke Matrix...', () => matrixUntil = Date.now() + 6000], ['❄️ Hujan salju di khatulistiwa!', () => snowUntil = Date.now() + 7000],
    ['🌀 Pegangan! Jungkir balik!', () => { const m = $('#main'); m.style.setProperty('--sy', (scrollY - m.offsetTop) + 'px'); timed(m, 'barrel', 2000); }],
    ['🎆 Kembang api!', fireworks], ['🪩 Mode disko aktif!', disco], ['🌋 GEMPA ANIMASI!', () => timed(document.body, 'quake', 1600)], ['🪞 Dunia cermin...', () => timed($('#main'), 'mirror', 3000)]
  ];
  let sIdx = 0;
  function surprise(i) { const [m, f] = surprises[(i ?? sIdx++) % surprises.length]; toast(m); f(); }
  function resetIdle() { clearTimeout(idle); idle = setTimeout(() => { if (cfg().ufo && !document.hidden && !$('.admin-open')) { ufo(); } resetIdle(); }, 25000); }

  function init() {
    bg = $('#bg'); bx = bg.getContext('2d'); fx = $('#fx'); fc = fx.getContext('2d');
    resize(); addEventListener('resize', resize); addEventListener('scroll', onScroll, { passive: true });
    let trail = 0;
    addEventListener('pointermove', e => {
      mouse.x = e.clientX; mouse.y = e.clientY; resetIdle(); const c = cfg(), t = e.target;
      if (c.jejak && ++trail % 3 === 0) add({ x: mouse.x, y: mouse.y, vx: rnd(-1, 1), vy: rnd(-.5, 1.5), size: rnd(3, 8), fade: .035, shape: trail % 9 ? 'dot' : 'star' });
      $('#cursorRing').classList.toggle('big', !!t.closest?.('a,button,.project,.shot,.avatar'));
      if (document.body.classList.contains('editing')) return;
      const card = t.closest?.('.card');
      if (card) { const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; card.style.setProperty('--mx', px * 100 + '%'); card.style.setProperty('--my', py * 100 + '%'); if (c.tilt && card.classList.contains('tilt') && e.pointerType === 'mouse') card.style.transform = `perspective(700px) rotateX(${(.5 - py) * 14}deg) rotateY(${(px - .5) * 14}deg) translateY(-6px)`; }
      const m = t.closest?.('.magnet'); if (m && c.magnet && e.pointerType === 'mouse') { const r = m.getBoundingClientRect(); m.style.translate = `${(e.clientX - r.x - r.width / 2) * .25}px ${(e.clientY - r.y - r.height / 2) * .4}px`; }
    });
    document.addEventListener('pointerout', e => { const el = e.target.closest?.('.tilt,.magnet'); if (el && !el.contains(e.relatedTarget)) { el.style.transform = ''; el.style.translate = ''; } });
    addEventListener('pointerdown', e => { resetIdle(); if (cfg().klik && !e.target.closest('.admin,input,textarea')) { burst(e.clientX, e.clientY, 12, 4); add({ x: e.clientX, y: e.clientY, shape: 'ring', fade: .04 }); } });
    let clicks = 0, ct;
    document.addEventListener('click', e => {
      if (e.target.closest('#surprise')) surprise();
      const dot = e.target.closest('.dots button'); if (dot) showSlide(+dot.dataset.i);
      const sl = e.target.closest('.slide'); if (sl) showSlide($$('.slide').indexOf(sl));
      const av = e.target.closest('#avatar');
      if (av && cfg().kejutan) { clearTimeout(ct); ct = setTimeout(() => clicks = 0, 800); burst(e.clientX, e.clientY, 20, 7, 'star'); if (++clicks >= 5) { clicks = 0; toast('🕳️ Lubang hitam! Fotonya tersedot...'); av.classList.add('vortex'); setTimeout(() => { av.classList.remove('vortex'); setTimeout(party, 800); }, 1500); } }
      if (e.target.closest('#rocket')) { const r = $('#rocket'); r.classList.add('launch'); const id = setInterval(() => burst(45, innerHeight - 90, 6, 4, 'dot'), 60); setTimeout(() => { scrollTo({ top: 0, behavior: 'smooth' }); }, 300); setTimeout(() => { clearInterval(id); r.classList.remove('launch'); }, 1300); }
    });
    document.addEventListener('mouseover', e => {
      const ch = e.target.closest('h1 .ch');
      if (ch && !ch.getAnimations().some(a => a.id === 'boing')) ch.animate([{ transform: 'none' }, { transform: 'translateY(-28px) scale(1.2,.85)' }, { transform: 'scale(.85,1.25) rotate(-9deg)' }, { transform: 'translateY(-8px) rotate(6deg)' }, { transform: 'none' }], { duration: 700, id: 'boing', composite: 'replace' });
      const s = e.target.closest('.scramble'); if (s) scramble(s);
    });
    const konami = 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a'; let keys = [], word = '';
    addEventListener('keydown', e => {
      if (!cfg().kejutan || e.target.closest('input,textarea,select,[contenteditable=true]')) return;
      keys = [...keys, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-10);
      if (keys.join() === konami) { toast('🎮 KODE RAHASIA! Kamu legenda!'); disco(); fireworks(); gravity(); }
      if (e.key.length === 1) { word = (word + e.key.toLowerCase()).slice(-8); const map = { pesta: 0, matrix: 3, salju: 4, ufo: 2 }; for (const k in map) if (word.endsWith(k)) { word = ''; surprise(map[k]); } }
    });
    addEventListener('blur', () => document.title = '👀 Hei, balik lagi dong!'); addEventListener('focus', () => document.title = App.data.umum.judulTab);
    loop();
  }
  function loader() {
    const l = $('#loader'); if (!cfg().loader) { l.remove(); return; }
    let n = 0; const id = setInterval(() => { n = Math.min(100, n + Math.round(rnd(3, 11))); $('#ldNum').textContent = n; $('#ldBar').style.width = n + '%'; if (n >= 100) { clearInterval(id); setTimeout(() => { l.classList.add('done'); burst(W / 2, H / 2, 90, 12); $$('h1 .ch').forEach(c => { c.style.animationName = 'none'; void c.offsetWidth; c.style.animationName = ''; }); setTimeout(() => l.remove(), 1100); }, 250); } }, 60);
  }
  return { init, mount, loader, surprise, burst };
})();
