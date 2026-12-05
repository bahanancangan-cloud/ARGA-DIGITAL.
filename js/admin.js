/* Ruang Admin */
window.Admin = (() => {
  const { $, $$, esc, clone, toast, store } = App;
  const DEFAULT_PASS = 'admin123';
  let root, logged = false, tab = 'beranda', dirty = false, tries = 0, lockUntil = 0, saveT;

  /* SHA-256 ringkas (jalan juga saat file dibuka langsung) */
  function sha256(str) {
    const r = (x, n) => (x >>> n) | (x << (32 - n)), K = [], H = [];
    for (let n = 2, c = 0; c < 64; n++) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) { if (c < 8) H[c] = (Math.sqrt(n) % 1 * 2 ** 32) | 0; K[c++] = (Math.cbrt(n) % 1 * 2 ** 32) | 0; } }
    const b = [...new TextEncoder().encode(str)], bits = b.length * 8; b.push(128); while (b.length % 64 !== 56) b.push(0);
    for (let i = 7; i >= 0; i--) b.push(Math.floor(bits / 2 ** (i * 8)) & 255);
    for (let o = 0; o < b.length; o += 64) {
      const w = []; for (let i = 0; i < 64; i++) w[i] = i < 16 ? (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3] : (w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
      let [a, c, d, e, f, g, h, j] = H;
      for (let i = 0; i < 64; i++) { const t1 = (j + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; j = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0; }
      [a, c, d, e, f, g, h, j].forEach((v, i) => H[i] = (H[i] + v) | 0);
    }
    return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }
  const hash = p => sha256('portofolio:' + p);
  const check = p => hash(p) === (App.data.security.hash || hash(DEFAULT_PASS));

  const get = path => path.split('.').reduce((o, k) => o?.[k], App.data);
  const set = (path, v) => { const ks = path.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], App.data)[last] = v; };
  async function save(quiet) {
    clearTimeout(saveT); App.data.updatedAt = Math.max(Date.now(), (window.SITE_DATA.updatedAt || 0) + 1);
    const ok = await store.set(clone(App.data)); dirty = false;
    status(ok ? '✔ Tersimpan di browser ini' : '⚠ Gagal menyimpan');
    if (!ok) toast('Gagal menyimpan: media terlalu besar'); else if (!quiet) toast('💾 Tersimpan!');
  }
  function changed() { dirty = true; status('… menyimpan'); clearTimeout(saveT); saveT = setTimeout(() => { save(true); App.render(); }, 600); }
  const status = s => { const e = $('#admStatus'); if (e) e.textContent = s; };

  /* definisi form: [kunci, label, jenis] */
  const T = (k, l, t = 'text') => [k, l, t];
  const sect = k => [T(k + '.judul', 'Judul bagian'), T(k + '.sub', 'Sub judul')];
  const tabs = {
    beranda: ['🏠', 'Dasbor'],
    profil: ['👤', 'Profil & Hero', [T('profil.nama', 'Nama'), T('profil.logo', 'Teks logo'), T('profil.foto', 'Foto profil', 'image'), T('profil.sapaan', 'Sapaan'), T('profil.peran', 'Peran (satu per baris)', 'lines'), T('profil.tagline', 'Tagline', 'area'), T('profil.badge', 'Label status'), T('profil.tombol1', 'Teks tombol karya'), T('profil.tombol2', 'Teks tombol WhatsApp'), T('profil.cv', 'File CV (PDF) / tautan', 'file')]],
    tentang: ['📖', 'Tentang', [...sect('tentang'), T('tentang.isi', 'Cerita', 'area'), T('tentang.foto', 'Foto', 'image'), T('tentang.video', 'Video (file / YouTube, menggantikan foto)', 'media'), T('tentang.statistik', 'Statistik', [T('angka', 'Angka', 'number'), T('akhiran', 'Akhiran'), T('label', 'Label')])]],
    keahlian: ['🎯', 'Keahlian', [...sect('keahlian'), T('keahlian.daftar', 'Daftar keahlian', [T('ikon', 'Ikon (emoji)'), T('nama', 'Nama'), T('persen', 'Persen (0-100)', 'number')])]],
    layanan: ['🛠️', 'Layanan', [...sect('layanan'), T('layanan.daftar', 'Daftar layanan', [T('ikon', 'Ikon (emoji)'), T('nama', 'Nama'), T('deskripsi', 'Deskripsi', 'area'), T('harga', 'Harga')])]],
    proyek: ['💼', 'Karya', [...sect('proyek'), T('proyek.daftar', 'Daftar karya', [T('nama', 'Nama'), T('kategori', 'Kategori'), T('deskripsi', 'Deskripsi', 'area'), T('gambar', 'Gambar sampul', 'image'), T('video', 'Video (file / YouTube)', 'media'), T('link', 'Tautan proyek')])]],
    pengalaman: ['🧭', 'Perjalanan', [...sect('pengalaman'), T('pengalaman.daftar', 'Daftar', [T('tahun', 'Tahun'), T('posisi', 'Posisi'), T('tempat', 'Tempat'), T('deskripsi', 'Deskripsi', 'area')])]],
    galeri: ['🖼️', 'Galeri Media', [...sect('galeri'), T('galeri.daftar', 'Media', [T('judul', 'Judul'), T('media', 'Foto / video / YouTube', 'media')])]],
    testimoni: ['⭐', 'Testimoni', [...sect('testimoni'), T('testimoni.daftar', 'Daftar testimoni', [T('nama', 'Nama'), T('peran', 'Peran'), T('isi', 'Isi', 'area'), T('bintang', 'Bintang (1-5)', 'number'), T('foto', 'Foto', 'image')])]],
    kontak: ['📱', 'Kontak & WA', [...sect('kontak'), T('kontak.whatsapp', 'Nomor WhatsApp (contoh 6281234567890)'), T('kontak.pesan', 'Pesan WA otomatis', 'area'), T('kontak.popup', 'Sapaan di popup WA'), T('kontak.cepat', 'Tombol pesan cepat (satu per baris)', 'lines'), T('kontak.email', 'Email'), T('kontak.lokasi', 'Lokasi'), T('kontak.jam', 'Jam kerja'), T('kontak.sosial', 'Media sosial', [T('ikon', 'Ikon (emoji)'), T('nama', 'Nama'), T('url', 'URL')])]],
    navigasi: ['🧩', 'Menu & Bagian'],
    tampilan: ['🎨', 'Warna & Tampilan'],
    animasi: ['✨', 'Animasi', [...[['loader', 'Layar pembuka'], ['partikel', 'Partikel & bintang jatuh'], ['blob', 'Gumpalan warna'], ['kursor', 'Kursor khusus'], ['jejak', 'Jejak kursor'], ['klik', 'Ledakan saat klik'], ['tilt', 'Kartu 3D'], ['magnet', 'Tombol magnet'], ['reveal', 'Animasi saat scroll'], ['kejutan', 'Kejutan & kode rahasia'], ['ufo', 'UFO saat pengunjung diam']].map(([k, l]) => T('animasi.' + k, l, 'check')), T('animasi.jumlahPartikel', 'Jumlah partikel (0-250)', 'number')]],
    umum: ['⚙️', 'Teks Lain & Musik', [T('umum.judulTab', 'Judul tab browser'), T('umum.favicon', 'Ikon tab (emoji)'), T('umum.footer', 'Teks footer'), T('umum.marquee', 'Teks berjalan (satu per baris)', 'lines'), T('umum.musik', 'Musik latar (mp3)', 'audio')]],
    keamanan: ['🔑', 'Ganti Password'],
    backup: ['📦', 'Simpan & Publikasi']
  };

  function control(path, type) {
    const v = get(path), p = `data-path="${path}"`;
    if (type === 'area') return `<textarea ${p} rows="4">${esc(v)}</textarea>`;
    if (type === 'lines') return `<textarea ${p} data-type="lines" rows="4">${esc((v || []).join('\n'))}</textarea>`;
    if (type === 'number') return `<input type="number" ${p} data-type="number" value="${esc(v)}">`;
    if (type === 'check') return `<input type="checkbox" class="switch" ${p} data-type="check" ${v ? 'checked' : ''}>`;
    if (type === 'color') return `<input type="color" ${p} value="${esc(v)}">`;
    if (['image', 'media', 'file', 'audio'].includes(type)) {
      const isData = String(v).startsWith('data:'), accept = { image: 'image/*', media: 'image/*,video/*', audio: 'audio/*', file: '.pdf,image/*' }[type];
      const prev = !v ? '' : /^data:image|\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(v) || type === 'image' ? `<img src="${esc(v)}" alt="">` : '<em>📎 file terpasang</em>';
      return `<div class="upload">${prev}<input type="text" ${p} value="${isData ? '' : esc(v)}" placeholder="${isData ? 'File sudah diunggah' : 'Tempel URL, atau unggah file →'}"><label class="abtn">⬆ Unggah<input type="file" accept="${accept}" data-upload="${path}" data-kind="${type}" hidden></label>${v ? `<button class="abtn danger" data-clear="${path}">Hapus</button>` : ''}</div>`;
    }
    return `<input type="text" ${p} value="${esc(v)}">`;
  }
  const row = (path, label, type) => {
    const tag = ['image', 'media', 'file', 'audio'].includes(type) ? 'div' : 'label';
    return `<${tag} class="frow ${type === 'check' ? 'inline' : ''}"><span>${label}</span>${control(path, type)}</${tag}>`;
  };
  function field([k, label, type]) {
    if (!Array.isArray(type)) return row(k, label, type);
    const list = get(k);
    return `<h3>${label}</h3>${list.map((_, i) => `<details class="item" data-key="${k}.${i}"><summary><b>${i + 1}. ${esc(list[i].nama || list[i].posisi || list[i].judul || list[i].label || '(kosong)')}</b><span><button class="abtn" data-move="${k}" data-i="${i}" data-d="-1" title="Naik">↑</button><button class="abtn" data-move="${k}" data-i="${i}" data-d="1" title="Turun">↓</button><button class="abtn danger" data-del="${k}" data-i="${i}">Hapus</button></span></summary>${type.map(([f, l, t]) => row(`${k}.${i}.${f}`, l, t)).join('')}</details>`).join('')}<button class="abtn primary" data-add="${k}">＋ Tambah</button>`;
  }
  const blank = key => { for (const t of Object.values(tabs)) for (const f of t[2] || []) if (f[0] === key) return Object.fromEntries(f[2].map(([k, , t]) => [k, t === 'number' ? (k === 'bintang' ? 5 : 50) : k === 'nama' || k === 'judul' || k === 'label' || k === 'posisi' ? 'Baru' : k === 'kategori' ? 'Website' : ''])); };

  const custom = {
    beranda: () => `<p>Selamat datang, Admin! Pilih menu di samping untuk mengubah isi website. Perubahan tersimpan otomatis.</p>
      <div class="dash">${[['💼', App.data.proyek.daftar.length, 'Karya'], ['🎯', App.data.keahlian.daftar.length, 'Keahlian'], ['🛠️', App.data.layanan.daftar.length, 'Layanan'], ['🖼️', App.data.galeri.daftar.length, 'Media']].map(d => `<div><b>${d[0]} ${d[1]}</b>${d[2]}</div>`).join('')}</div>
      ${App.data.security.hash ? '' : '<p class="warn">⚠ Kamu masih memakai password bawaan. Ganti di menu "Ganti Password".</p>'}
      ${/^62800/.test(App.data.kontak.whatsapp) ? '<p class="warn">⚠ Nomor WhatsApp masih contoh. Isi di menu "Kontak & WA".</p>' : ''}
      <div class="btnrow"><button class="abtn primary" data-act="inline">✏️ Edit teks langsung di halaman</button><button class="abtn" data-goto="backup">📦 Publikasikan perubahan</button></div>`,
    navigasi: () => `<p>Atur urutan, nama menu, dan tampil/sembunyikan bagian.</p>${App.data.bagian.map((b, i) => `<div class="secrow"><input type="checkbox" class="switch" data-path="bagian.${i}.tampil" data-type="check" ${b.tampil ? 'checked' : ''} aria-label="Tampilkan"><input type="text" data-path="bagian.${i}.menu" value="${esc(b.menu)}"><button class="abtn" data-move="bagian" data-i="${i}" data-d="-1">↑</button><button class="abtn" data-move="bagian" data-i="${i}" data-d="1">↓</button></div>`).join('')}`,
    tampilan: () => {
      const names = { latar: 'Latar', kartu: 'Kartu', teks: 'Teks', redup: 'Teks redup', utama: 'Warna utama', kedua: 'Warna kedua', ketiga: 'Warna ketiga' };
      const presets = Object.keys(PRESETS).map(n => `<button class="abtn preset" data-preset="${n}"><i style="background:linear-gradient(90deg,${PRESETS[n].join(',')})"></i>${n}</button>`).join('');
      return `<h3>Tema cepat</h3><div class="btnrow">${presets}</div><div class="cols">${['gelap', 'terang'].map(m => `<div><h3>${m === 'gelap' ? '🌙 Mode gelap' : '☀️ Mode terang'}</h3>${Object.keys(names).map(k => row(`tampilan.${m}.${k}`, names[k], 'color')).join('')}</div>`).join('')}</div>
      <label class="frow"><span>Mode awal pengunjung</span><select data-path="tampilan.modeAwal">${['gelap', 'terang'].map(m => `<option ${m === App.data.tampilan.modeAwal ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <label class="frow"><span>Jenis huruf</span><select data-path="tampilan.font">${['Space Grotesk', 'Poppins', 'Playfair Display', 'JetBrains Mono', 'Arial', 'Georgia', 'Comic Sans MS'].map(f => `<option ${f === App.data.tampilan.font ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
      ${row('tampilan.radius', 'Kelengkungan sudut (px)', 'number')}${row('tampilan.gambarLatar', 'Gambar latar (opsional)', 'image')}`;
    },
    keamanan: () => `<form id="passForm"><label class="frow"><span>Password lama</span><input type="password" name="old" required></label><label class="frow"><span>Password baru (min. 6 karakter)</span><input type="password" name="a" minlength="6" required></label><label class="frow"><span>Ulangi password baru</span><input type="password" name="b" required></label><button class="abtn primary">Ganti password</button></form><p class="note">Setelah diganti, unduh data.js di menu "Simpan & Publikasi" agar berlaku di website online.</p><p class="note">Password ini mengunci tampilan admin di browser. Karena website ini tanpa server, ini bukan pengaman tingkat tinggi. Jangan simpan data rahasia di website.</p>`,
    backup: () => `<h3>Agar perubahan terlihat oleh semua pengunjung</h3><ol><li>Klik <b>Unduh data.js</b>.</li><li>Timpa file <code>js/data.js</code> di folder website.</li><li>Unggah ulang folder ke hosting.</li></ol>
      <div class="btnrow"><button class="abtn primary" data-act="datajs">⬇ Unduh data.js</button><button class="abtn" data-act="json">💾 Unduh cadangan (.json)</button><label class="abtn">📂 Pulihkan cadangan<input type="file" accept=".json,.js" id="importFile" hidden></label><button class="abtn danger" data-act="reset">♻ Buang perubahan lokal</button></div>
      <p class="note">Ukuran data saat ini: ${(JSON.stringify(App.data).length / 1048576).toFixed(2)} MB. Untuk video besar, taruh file di folder <code>media/</code> lalu isi dengan <code>media/nama.mp4</code>, atau pakai tautan YouTube.</p>`
  };
  const PRESETS = { Galaksi: ['#8b5cf6', '#22d3ee', '#f472b6'], Senja: ['#f97316', '#facc15', '#ef4444'], Hutan: ['#10b981', '#a3e635', '#06b6d4'], Lautan: ['#3b82f6', '#2dd4bf', '#818cf8'], Permen: ['#ec4899', '#a855f7', '#fb923c'], Emas: ['#ca8a04', '#f59e0b', '#b45309'] };

  function panel() {
    const open = new Set($$('details[open]', root).map(d => d.dataset.key)), sc = $('.abody', root)?.scrollTop || 0, same = $('.admin-panel', root)?.dataset.tab === tab;
    const t = tabs[tab];
    root.innerHTML = `<div class="admin admin-open"><div class="admin-panel ${same ? 'still' : ''}" data-tab="${tab}"><aside><div class="atitle">🛡️ Ruang Admin</div><nav>${Object.entries(tabs).map(([k, v]) => `<button data-goto="${k}" class="${k === tab ? 'on' : ''}">${v[0]} <span>${v[1]}</span></button>`).join('')}</nav></aside>
      <div class="amain"><header><h2>${t[0]} ${t[1]}</h2><span id="admStatus">${dirty ? '… menyimpan' : ''}</span><button class="abtn" data-act="close">👁 Lihat web</button><button class="abtn danger" data-act="logout">Keluar</button></header>
      <div class="abody">${custom[tab] ? custom[tab]() : t[2].map(field).join('')}</div></div></div></div>`;
    if (same) { $$('details', root).forEach(d => d.open = open.has(d.dataset.key)); $('.abody', root).scrollTop = sc; }
    $('.abody', root).classList.toggle('fade', !same);
    document.body.classList.add('locked');
  }
  function close() { root.innerHTML = ''; document.body.classList.remove('locked'); bar(); }
  function bar() {
    $('#adminBar')?.remove(); if (!logged) return;
    const b = document.createElement('div'); b.id = 'adminBar'; b.className = 'admin';
    const ed = document.body.classList.contains('editing');
    b.innerHTML = `<span>👑 Admin</span><button data-act="panel">🎛 Panel</button><button data-act="inline" class="${ed ? 'on' : ''}">✏️ ${ed ? 'Selesai' : 'Edit teks'}</button><button data-goto="tampilan">🎨 Warna</button><button data-goto="galeri">🖼 Media</button><button data-goto="kontak">📱 WA</button><button data-goto="backup">📦 Simpan</button><button data-act="logout">🚪</button>`;
    document.body.appendChild(b);
  }
  function afterRender() {
    const ed = document.body.classList.contains('editing');
    $$('[data-edit]').forEach(el => { if (ed) { el.contentEditable = 'true'; el.classList.remove('scramble'); } });
    if (ed) $$('.rv').forEach(e => e.classList.add('in'));
  }
  function inline() {
    const on = document.body.classList.toggle('editing');
    close(); App.render(); toast(on ? '✏️ Klik teks bergaris putus-putus untuk mengubahnya' : '✅ Selesai mengedit');
  }

  function login() {
    if (logged) return panel();
    root.innerHTML = `<div class="admin admin-open gate"><form id="loginForm" class="lock"><div class="lockico">🔒</div><h2>Ruang Admin</h2><p>Masukkan password untuk masuk</p><input type="password" name="p" placeholder="Password" autocomplete="current-password" required><button class="abtn primary">Buka Pintu 🚪</button><button type="button" class="abtn" data-act="close">Batal</button></form></div>`;
    document.body.classList.add('locked'); $('input', root).focus();
  }

  const readURL = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  async function shrink(file) {
    const src = await readURL(file);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return src;
    const img = new Image(); img.src = src; await img.decode();
    const k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL('image/webp', .84); return out.length < src.length ? out : src;
  }
  function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }

  async function act(name) {
    if (name === 'close') return close();
    if (name === 'panel') return panel();
    if (name === 'inline') return inline();
    if (name === 'logout') { if (dirty) await save(true); logged = false; document.body.classList.remove('editing'); close(); App.render(); return toast('👋 Keluar dari admin'); }
    if (name === 'datajs') { await save(true); download('data.js', '/* DATA WEBSITE */\nwindow.SITE_DATA = ' + JSON.stringify(App.data, null, 2) + ';\n'); }
    if (name === 'json') download('cadangan-portofolio.json', JSON.stringify(App.data, null, 2));
    if (name === 'reset' && confirm('Buang semua perubahan di browser ini dan kembali ke isi js/data.js?')) { clearTimeout(saveT); await store.clear(); App.data = clone(window.SITE_DATA); App.render(); panel(); toast('Dikembalikan'); }
  }

  function init() {
    root = $('#adminRoot');
    $('#adminBtn').addEventListener('click', login);
    addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') { e.preventDefault(); login(); } });
    addEventListener('hashchange', () => { if (location.hash === '#admin') login(); });
    if (location.hash === '#admin') setTimeout(login, 100);
    document.addEventListener('click', e => {
      const b = e.target.closest('.admin button'); if (!b) return;
      const d = b.dataset;
      if (d.act) { e.preventDefault(); act(d.act); }
      if (!logged) return;
      if (d.goto) { tab = d.goto; panel(); }
      if (d.add) { e.preventDefault(); const l = get(d.add); l.push(blank(d.add)); changed(); panel(); const all = $$(`details[data-key^="${d.add}."]`, root); all.at(-1).open = true; all.at(-1).scrollIntoView({ block: 'nearest' }); }
      if (d.del) { e.preventDefault(); if (confirm('Hapus item ini?')) { get(d.del).splice(+d.i, 1); changed(); panel(); } }
      if (d.move) { e.preventDefault(); const l = get(d.move), i = +d.i, j = i + +d.d; if (j >= 0 && j < l.length) { [l[i], l[j]] = [l[j], l[i]]; changed(); panel(); } }
      if (d.clear) { e.preventDefault(); set(d.clear, ''); changed(); panel(); }
      if (d.preset) { const [a, c, x] = PRESETS[d.preset]; for (const m of ['gelap', 'terang']) Object.assign(App.data.tampilan[m], { utama: a, kedua: c, ketiga: x }); App.applyLook(); changed(); panel(); }
    });
    document.addEventListener('input', e => {
      const el = e.target;
      if (logged && el.dataset.path) {
        let v = el.value; const t = el.dataset.type;
        if (t === 'number') v = Number(v) || 0; if (t === 'check') v = el.checked; if (t === 'lines') v = v.split('\n').map(s => s.trim()).filter(Boolean);
        set(el.dataset.path, v);
        if (el.dataset.path.startsWith('tampilan')) { if (el.dataset.path === 'tampilan.modeAwal') { document.documentElement.dataset.theme = v; App.pref.set('mode', v); } const m = el.dataset.path.split('.')[1]; if (m === 'gelap' || m === 'terang') { document.documentElement.dataset.theme = m; App.pref.set('mode', m); } App.applyLook(); }
        changed();
      }
      if (logged && el.isContentEditable && el.dataset.edit) { set(el.dataset.edit, el.innerText.replace(/\n$/, '')); dirty = true; clearTimeout(saveT); saveT = setTimeout(() => save(true), 500); }
    });
    document.addEventListener('change', async e => {
      const el = e.target;
      if (logged && el.dataset.upload) {
        const f = el.files[0]; if (!f) return;
        if (f.size > 15 * 1048576) return toast('File lebih dari 15 MB. Pakai folder media/ atau tautan YouTube.');
        try { set(el.dataset.upload, el.dataset.kind === 'image' || f.type.startsWith('image/') ? await shrink(f) : await readURL(f)); await save(true); App.render(); panel(); toast('✅ Media terpasang'); } catch (x) { toast('Gagal membaca file'); }
      }
      if (logged && el.id === 'importFile' && el.files[0]) {
        try { const s = await el.files[0].text(); const obj = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); if (!obj.profil) throw 0; App.data = App.merge(window.SITE_DATA, obj); await save(true); App.render(); panel(); toast('✅ Cadangan dipulihkan'); } catch (x) { toast('File cadangan tidak valid'); }
      }
    });
    document.addEventListener('submit', e => {
      if (e.target.id === 'loginForm') {
        e.preventDefault(); const f = e.target;
        if (Date.now() < lockUntil) return toast(`⏳ Tunggu ${Math.ceil((lockUntil - Date.now()) / 1000)} detik`);
        if (check(f.p.value)) { tries = 0; logged = true; f.classList.add('opened'); $('.lockico', f).textContent = '🔓'; setTimeout(() => { tab = 'beranda'; panel(); bar(); Effects.burst(innerWidth / 2, innerHeight / 2, 80, 11); }, 650); }
        else { f.classList.remove('wrong'); void f.offsetWidth; f.classList.add('wrong'); f.p.value = ''; if (++tries >= 5) { lockUntil = Date.now() + 30000; tries = 0; toast('🚨 Terlalu banyak percobaan. Tunggu 30 detik.'); } else toast('❌ Password salah'); }
      }
      if (e.target.id === 'passForm') {
        e.preventDefault(); const f = new FormData(e.target);
        if (!check(f.get('old'))) return toast('Password lama salah');
        if (f.get('a') !== f.get('b')) return toast('Password baru tidak sama');
        App.data.security.hash = hash(f.get('a')); save(true); e.target.reset(); toast('🔑 Password diganti');
      }
    });
    addEventListener('beforeunload', () => { if (dirty) save(true); });
  }
  document.addEventListener('DOMContentLoaded', init);
  return { afterRender };
})();
