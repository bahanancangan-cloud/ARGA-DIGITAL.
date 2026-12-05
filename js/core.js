/* Inti: data, penyimpanan, dan tampilan */
const App = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const url = u => { u = String(u || '').trim(); return /^\s*(javascript|vbscript):/i.test(u) ? '' : esc(u); };
  let data;

  /* penyimpanan: IndexedDB (muat banyak media), cadangan localStorage */
  const KEY = 'portofolio-data';
  const idb = (mode, fn) => new Promise((ok, no) => {
    const r = indexedDB.open('portofolio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction('kv', mode), q = fn(t.objectStore('kv'));
      t.oncomplete = () => { ok(q.result); r.result.close(); };
      t.onerror = t.onabort = () => no(t.error);
    };
  });
  const store = {
    async get() { try { const v = await idb('readonly', s => s.get(KEY)); if (v) return v; } catch (e) {} try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
    async set(v) { try { await idb('readwrite', s => s.put(v, KEY)); return true; } catch (e) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (x) { return false; } } },
    async clear() { try { await idb('readwrite', s => s.delete(KEY)); } catch (e) {} try { localStorage.removeItem(KEY); } catch (e) {} }
  };
  /* gabungkan dengan bawaan agar data lama/impor tidak merusak halaman */
  function merge(base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? over : clone(base);
    if (base && typeof base === 'object') {
      const o = {}; for (const k in base) o[k] = merge(base[k], over ? over[k] : undefined); return o;
    }
    return typeof over === typeof base ? over : base;
  }

  const pref = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const theme = () => document.documentElement.dataset.theme;
  function applyLook() {
    const t = data.tampilan, c = t[theme()], r = document.documentElement.style;
    for (const k in c) r.setProperty('--' + k, c[k]);
    r.setProperty('--r', (+t.radius || 0) + 'px');
    r.setProperty('--font', `'${String(t.font).replace(/[^\w ]/g, '')}'`);
    r.setProperty('--bgimg', t.gambarLatar ? `url("${String(t.gambarLatar).replace(/["\\\n]/g, '')}")` : 'none');
    $('#themeIcon').textContent = theme() === 'gelap' ? '🌙' : '☀️';
  }

  const waLink = msg => `https://wa.me/${String(data.kontak.whatsapp).replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(msg || data.kontak.pesan)}`;
  const openWA = msg => window.open(waLink(msg), '_blank', 'noopener');
  const initials = n => esc(String(n).split(/\s+/).map(w => w[0] || '').slice(0, 2).join('').toUpperCase());
  const isVideo = m => /^data:video|\.(mp4|webm|ogg|mov)(\?|$)/i.test(m || '');
  const ytId = m => (String(m || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  function media(src, alt, controls) {
    if (ytId(src)) return `<iframe src="https://www.youtube.com/embed/${ytId(src)}" title="${esc(alt)}" allowfullscreen></iframe>`;
    if (isVideo(src)) return `<video src="${url(src)}" ${controls ? 'controls' : 'muted autoplay loop'} playsinline></video>`;
    return `<img src="${url(src)}" alt="${esc(alt)}" loading="lazy">`;
  }
  const E = (path, val, tag = 'span', cls = '') => `<${tag} class="${cls}" data-edit="${path}">${esc(val)}</${tag}>`;
  const head = k => `<div class="head rv" data-rv="blur">${E(k + '.judul', data[k].judul, 'h2', 'grad scramble')}${E(k + '.sub', data[k].sub, 'p')}</div>`;
  const rv = (i, kind) => `data-rv="${kind}" style="--delay:${(i % 4) * 0.12}s"`;

  const views = {
    tentang: d => `${head('tentang')}<div class="about">
      <div class="photo rv" data-rv="left">${d.foto || d.video ? media(d.video || d.foto, d.judul, !!d.video) : '🧑‍💻'}</div>
      <div class="rv" data-rv="right">${E('tentang.isi', d.isi, 'div', 'about-text')}
      <div class="stats">${d.statistik.map((s, i) => `<div class="card tilt"><strong class="grad count" data-to="${+s.angka || 0}" data-suf="${esc(s.akhiran)}">0</strong>${E(`tentang.statistik.${i}.label`, s.label, 'small')}</div>`).join('')}</div></div></div>`,
    keahlian: d => `${head('keahlian')}<div class="grid">${d.daftar.map((s, i) => { const p = Math.max(0, Math.min(100, +s.persen || 0)); return `<div class="rv" ${rv(i, 'zoom')}><div class="card tilt"><div class="skill-top"><span class="ico">${esc(s.ikon)}</span>${E(`keahlian.daftar.${i}.nama`, s.nama, 'b')}<span class="count" data-to="${p}" data-suf="%">0</span></div><div class="bar"><i style="--w:${p}%"></i></div></div></div>`; }).join('')}</div>`,
    layanan: d => `${head('layanan')}<div class="grid">${d.daftar.map((s, i) => `<div class="rv" ${rv(i, 'spin')}><div class="card tilt" style="height:100%"><span class="big-ico">${esc(s.ikon)}</span>${E(`layanan.daftar.${i}.nama`, s.nama, 'h3')}${E(`layanan.daftar.${i}.deskripsi`, s.deskripsi, 'p')}${E(`layanan.daftar.${i}.harga`, s.harga, 'div', 'price grad')}<br><button class="btn magnet order" data-i="${i}" style="position:relative;z-index:1">Pesan via WA</button></div></div>`).join('')}</div>`,
    proyek: d => `${head('proyek')}<div class="filters">${['Semua', ...new Set(d.daftar.map(p => p.kategori))].map((c, i) => `<button class="${i ? '' : 'on'}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="grid">${d.daftar.map((p, i) => `<div class="rv pw" data-cat="${esc(p.kategori)}" ${rv(i, 'up')}><article class="card project tilt" data-i="${i}" tabindex="0"><div class="thumb">${p.gambar ? media(p.gambar, p.nama) : `<div class="art">${initials(p.nama)}</div>`}</div><div class="body"><span class="tag">${esc(p.kategori)}</span>${E(`proyek.daftar.${i}.nama`, p.nama, 'h3')}${E(`proyek.daftar.${i}.deskripsi`, p.deskripsi, 'p')}</div></article></div>`).join('')}</div>`,
    pengalaman: d => `${head('pengalaman')}<div class="timeline"><div class="line"><i></i></div>${d.daftar.map((p, i) => `<div class="tl rv" data-rv="${i % 2 ? 'left' : 'right'}"><div class="card">${E(`pengalaman.daftar.${i}.tahun`, p.tahun, 'small')}${E(`pengalaman.daftar.${i}.posisi`, p.posisi, 'h3')}${E(`pengalaman.daftar.${i}.tempat`, p.tempat, 'i')}${E(`pengalaman.daftar.${i}.deskripsi`, p.deskripsi, 'p')}</div></div>`).join('')}</div>`,
    galeri: d => `${head('galeri')}<div class="gallery">${d.daftar.map((g, i) => `<div class="rv" ${rv(i, 'spin')}><div class="card shot tilt" data-i="${i}" tabindex="0">${g.media && !ytId(g.media) ? media(g.media, g.judul) : `<div class="art">${ytId(g.media) ? '▶' : '📸'}</div>`}<span>${esc(g.judul)}</span></div></div>`).join('')}</div>`,
    testimoni: d => `${head('testimoni')}<div class="carousel rv" data-rv="zoom">${d.daftar.map((t, i) => `<div class="card slide">${t.foto ? `<img class="face" src="${url(t.foto)}" alt="">` : `<div class="face">${initials(t.nama)}</div>`}<div class="stars">${'★'.repeat(Math.max(0, Math.min(5, +t.bintang || 0)))}</div>${E(`testimoni.daftar.${i}.isi`, t.isi, 'p')}<div>${E(`testimoni.daftar.${i}.nama`, t.nama, 'b')} · ${E(`testimoni.daftar.${i}.peran`, t.peran, 'small')}</div></div>`).join('')}</div><div class="dots">${d.daftar.map((_, i) => `<button data-i="${i}" aria-label="Testimoni ${i + 1}"></button>`).join('')}</div>`,
    kontak: d => `${head('kontak')}<div class="contact"><div class="card info rv" data-rv="left">
      <p>📱 <span>+${esc(String(d.whatsapp).replace(/\D/g, '').replace(/^0/, '62'))}</span></p><p>✉️ <a href="mailto:${esc(d.email)}" style="position:relative;z-index:1">${esc(d.email)}</a></p><p>📍 ${E('kontak.lokasi', d.lokasi)}</p><p>🕘 ${E('kontak.jam', d.jam)}</p>
      <div class="social">${d.sosial.map(s => `<a class="magnet" href="${url(s.url)}" target="_blank" rel="noopener">${esc(s.ikon)} ${esc(s.nama)}</a>`).join('')}</div></div>
      <div class="card rv" data-rv="right"><form id="waForm"><input class="field" name="nama" placeholder="Nama kamu" required><select class="field" name="perlu" aria-label="Keperluan">${data.layanan.daftar.map(l => `<option>${esc(l.nama)}</option>`).join('')}<option>Lainnya</option></select><textarea class="field" name="pesan" rows="4" placeholder="Ceritakan idemu..." required></textarea><button class="btn wa magnet" type="submit">💬 Kirim lewat WhatsApp</button></form></div></div>`
  };

  function render() {
    const p = data.profil, u = data.umum;
    applyLook();
    document.title = u.judulTab;
    $('#favicon').href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="85">${esc(u.favicon)}</text></svg>`);
    $('#logo').innerHTML = E('profil.logo', p.logo, 'span', 'grad');
    const shown = data.bagian.filter(b => b.tampil && views[b.id]);
    $('#menu').innerHTML = `<a href="#home">Beranda</a>` + shown.map(b => `<a href="#${b.id}">${esc(b.menu)}</a>`).join('');
    let n = 0;
    const letters = String(p.nama).split(' ').map(w => `<span class="word">${[...w].map(c => `<span class="ch" style="--i:${n++}">${esc(c)}</span>`).join('')}</span>`).join(' ');
    const mq = [...u.marquee, ...u.marquee, ...u.marquee, ...u.marquee].map(m => `<span>${esc(m)}</span>`).join('');
    $('#main').innerHTML = `<section id="home">
      <div><div class="badge"><i></i>${E('profil.badge', p.badge)}</div><div class="hello">${E('profil.sapaan', p.sapaan)} <span class="wave">👋</span></div>
      <h1 aria-label="${esc(p.nama)}">${letters}</h1><div class="role grad" id="role"></div>${E('profil.tagline', p.tagline, 'p', 'lead')}
      <div class="actions"><a class="btn magnet" href="#proyek">${E('profil.tombol1', p.tombol1)} →</a><a class="btn wa magnet waGo" href="${esc(waLink())}" target="_blank" rel="noopener">${E('profil.tombol2', p.tombol2)}</a>${p.cv ? `<a class="btn ghost magnet" href="${url(p.cv)}" download="CV" target="_blank">⬇ CV</a>` : ''}</div></div>
      <div class="avatar-wrap" id="avatarWrap"><div class="ring"><span>⚡</span></div><div class="ring r2"><span>🪐</span></div><div class="avatar" id="avatar">${p.foto ? `<img src="${url(p.foto)}" alt="${esc(p.nama)}">` : initials(p.nama)}</div></div>
      </section><div class="scroll-hint"></div>
      <div class="marquee"><div class="track" data-dir="-1">${mq}</div></div><div class="marquee rev"><div class="track" data-dir="1">${mq}</div></div>`
      + shown.map(b => `<section id="${b.id}">${views[b.id](data[b.id])}</section>`).join('');
    $('#footer').innerHTML = `<div class="mega grad">${esc(p.logo)}</div>${E('umum.footer', u.footer, 'p')}<p>© ${new Date().getFullYear()} ${esc(p.nama)}</p>`;
    const k = data.kontak;
    $('#waBox').innerHTML = `<div class="wa-head">💬 ${esc(p.nama)}</div><div class="wa-body"><div class="bubble">${esc(k.popup)}</div>${k.cepat.map(q => `<button class="quick">${esc(q)}</button>`).join('')}<form class="wa-send" id="waMini"><input class="field" placeholder="Tulis pesan..." aria-label="Pesan"><button aria-label="Kirim">➤</button></form></div>`;
    const a = $('#audio'); $('#musicBtn').hidden = !u.musik;
    if (u.musik && a.getAttribute('src') !== u.musik) a.src = u.musik;
    if (!u.musik) { a.pause(); a.removeAttribute('src'); $('#musicBtn').classList.remove('playing'); }
    Effects.mount();
    if (window.Admin) Admin.afterRender();
  }

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3200); }
  function modal(html) { $('#modalBody').innerHTML = html; $('#modal').classList.add('open'); }
  function closeModal() { $('#modal').classList.remove('open'); setTimeout(() => { if (!$('#modal.open')) $('#modalBody').innerHTML = ''; }, 350); }

  function openCard(el) {
    if (document.body.classList.contains('editing')) return;
    const i = +el.dataset.i;
    if (el.classList.contains('project')) {
      const p = data.proyek.daftar[i], m = p.video || p.gambar;
      modal(`<div class="modal-media">${m ? media(m, p.nama, true) : `<div class="art">${initials(p.nama)}</div>`}</div><div class="modal-text"><span class="tag">${esc(p.kategori)}</span><h2>${esc(p.nama)}</h2><p>${esc(p.deskripsi)}</p><div class="actions">${p.link ? `<a class="btn" href="${url(p.link)}" target="_blank" rel="noopener">Kunjungi ↗</a>` : ''}<a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink('Halo, saya tertarik dengan proyek "' + p.nama + '"'))}">Tanya via WA</a></div></div>`);
    } else {
      const g = data.galeri.daftar[i];
      modal(`<div class="modal-media">${g.media ? media(g.media, g.judul, true) : '<div class="art">📸</div>'}</div><div class="modal-text"><h2>${esc(g.judul)}</h2>${g.media ? '' : '<p>Unggah foto atau video lewat Ruang Admin.</p>'}</div>`);
    }
  }

  function bind() {
    document.addEventListener('click', e => {
      const t = e.target;
      if (document.body.classList.contains('editing') && t.closest('[data-edit]')) { e.preventDefault(); return; }
      const card = t.closest('.project,.shot'); if (card) openCard(card);
      const f = t.closest('.filters button');
      if (f) { $$('.filters button').forEach(b => b.classList.toggle('on', b === f)); $$('.pw').forEach(w => { const s = f.dataset.cat === 'Semua' || w.dataset.cat === f.dataset.cat; w.hidden = !s; if (s) { w.classList.add('in'); const c = w.firstElementChild; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }); }
      const o = t.closest('.order'); if (o) openWA('Halo, saya mau pesan layanan: ' + data.layanan.daftar[+o.dataset.i].nama);
      const q = t.closest('.quick'); if (q) openWA(q.textContent);
      if (t.closest('#waBtn')) $('#waBox').classList.toggle('open'); else if (!t.closest('#wa')) $('#waBox').classList.remove('open');
      if (t.id === 'modal' || t.closest('.modal-x')) closeModal();
      if (t.closest('#burger')) $('#menu').classList.toggle('open'); else $('#menu').classList.remove('open');
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeModal(); $('#waBox').classList.remove('open'); }
      if (e.key === 'Enter' && e.target.matches('.project,.shot')) openCard(e.target);
    });
    document.addEventListener('submit', e => {
      if (e.target.id === 'waForm') { e.preventDefault(); const f = new FormData(e.target); openWA(`Halo, saya ${f.get('nama')}.\nKeperluan: ${f.get('perlu')}\n\n${f.get('pesan')}`); }
      if (e.target.id === 'waMini') { e.preventDefault(); openWA(e.target.querySelector('input').value); }
    });
    $('#themeBtn').addEventListener('click', e => {
      const next = theme() === 'gelap' ? 'terang' : 'gelap';
      const go = () => { document.documentElement.dataset.theme = next; pref.set('mode', next); applyLook(); };
      const b = e.currentTarget; b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip');
      if (!document.startViewTransition) return go();
      const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      document.startViewTransition(go).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(150vmax at ${x}px ${y}px)`] }, { duration: 900, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    });
    $('#musicBtn').addEventListener('click', () => { const a = $('#audio'), b = $('#musicBtn'); if (a.paused) a.play().then(() => b.classList.add('playing')).catch(() => toast('Musik tidak bisa diputar')); else { a.pause(); b.classList.remove('playing'); } });
  }

  async function start() {
    const file = window.SITE_DATA, saved = await store.get();
    data = saved && (saved.updatedAt || 0) >= (file.updatedAt || 0) ? merge(file, saved) : clone(file);
    document.documentElement.dataset.theme = pref.get('mode') || data.tampilan.modeAwal;
    bind(); Effects.init(); render(); Effects.loader();
  }

  return { start, render, applyLook, toast, modal, closeModal, store, merge, clone, esc, $, $$, theme, pref,
    get data() { return data; }, set data(v) { data = v; } };
})();
