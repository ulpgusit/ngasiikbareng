/* Inspeksi Asiik Gabungan: halaman depan */
(() => {
  'use strict';
  const A = window.Asiik, { $, esc, norm, icon, STATUS, TYPES, store } = A;
  const params = new URLSearchParams(location.search);
  const preview = params.has('pratinjau');
  const db = preview ? '' : A.cleanDb((window.ASIIK_CONFIG || {}).databaseURL);
  A.hydrateIcons();

  /* ---------- Data ---------- */
  let data = A.normalize(window.ASIIK_DATA);
  if (preview) { const d = store.get('asiikDraft'); if (d) data = A.normalize(d.data || d); $('previewBanner').hidden = false; }
  else if (db) { const c = store.get('asiikCacheData'); if (c && c.updated > data.updated) data = A.normalize(c); }
  let units, teams, people, status = {}, mixed = false, noun = 'titik', hasMap = true;
  const baseUpdated = data.updated;
  function index() {
    mixed = A.isMixed(data); noun = data.points.length && data.points.every(p => p.type === 'section') ? 'section' : 'titik'; hasMap = !data.points.length || data.points.some(p => p.coords.length);
    units = new Map(data.units.map(u => [u.id, u])); teams = new Map(data.teams.map(t => [t.id, t])); people = A.buildPeople(data); }
  index();
  const unitOf = p => units.get(p.unitId) || { name: '', code: '', color: A.feederColor(data, p.feeder), coordinator: {} };
  const stOf = p => (status[p.id] && STATUS[status[p.id].s]) ? status[p.id] : { s: 'belum' };
  const nowMs = () => Date.now() + offset;
  let offset = 0; // ?waktu=2026-12-23T10:00 untuk mengecek tampilan pada jam tertentu
  if (params.get('waktu')) { const t = new Date(params.get('waktu').slice(0, 16) + ':00+07:00'); if (!isNaN(t)) offset = t - Date.now(); }

  let meKey = store.get('asiikSaya', '');
  const me = () => people.find(p => p.key === meKey) || null;
  const mayEdit = p => { const m = me(); return !!m && m.points.some(x => x.id === p.id); };

  const plate = p => `<span class="plate" style="--c:${unitOf(p).color}">${esc(p.code || '?')}</span>`;
  const badge = s => `<span class="st ${s}">${STATUS[s].label}</span>`;
  const place = p => [p.feeder, p.section].filter(Boolean).join(', ');
  const teamName = t => t ? `${t.name} ${(units.get(t.unitId) || {}).name || ''}`.trim() : '';
  const teamLabel = p => p.teamId ? teamName(teams.get(p.teamId)) : `Semua regu ${unitOf(p).name}`.trim();
  const teamIdx = p => data.teams.findIndex(t => t.id === p.teamId);
  const crewNames = p => { const t = teams.get(p.teamId); return mixed && t ? t.members.map(m => m.name).join(', ') : ''; };
  const origin = m => (units.get(m.unitId) || {}).name || '';
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const waLink = (phone, name, text) => { const u = A.waUrl(phone, text); return u ? `<a class="wa" href="${esc(u)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(name)}">${icon('wa')}</a>` : ''; };
  const hello = () => `Halo, saya menghubungi terkait ${data.event.title}.`;
  const routeBtn = (p, cls = 'btn') => p.coords.length ? `<a class="${cls}" href="${A.mapsUrl(p.coords[0])}" target="_blank" rel="noopener">${icon('route')}Rute</a>` : '';

  /* ---------- Hero ---------- */
  function renderHero() {
    const e = data.event;
    document.title = `${e.title} ${e.organizer}`;
    $('heroTitle').textContent = e.title; $('brandOrg').textContent = e.organizer;
    $('heroDate').textContent = A.fmtDate(e.date); $('heroTime').textContent = `${A.hm(e.start)} sampai ${A.hm(e.end)} WIB`;
    const ulps = data.units.filter(u => mixed ? data.teams.some(t => t.members.some(m => m.unitId === u.id)) : u.kind === 'ulp').map(u => u.name);
    const facts = [['Penyelenggara', e.organizer], ['Tuan rumah dan area kerja', e.host], ...data.leaders.filter(l => l.name).map(l => [l.role, l.name, l.phone])];
    $('heroFacts').innerHTML = facts.map(([k, v, ph]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b>${ph ? waLink(ph, v, hello()) : ''}</div>`).join('');
    $('footText').textContent = `${e.title}, ${e.organizer}. ${A.fmtDate(e.date)}.`;
    $('teamSub').textContent = mixed ? `${data.teams.length} regu campuran dari ${ulps.join(', ')}.` : `Pelaksana: ${ulps.join(', ')}.`;
    $('sampleBanner').hidden = !A.isSample(data);
    const left = [data.agenda.some(x => x.ex) && 'susunan acara', data.prep.some(x => x.ex) && 'daftar bawaan'].filter(Boolean);
    if (left.length && !A.isSample({ ...data, agenda: [], prep: [] })) $('sampleBanner').innerHTML = `<b>Belum final.</b> ${cap(left.join(' dan '))} masih bisa berubah.`;
    $('workTitle').textContent = hasMap ? `Peta dan ${noun} inspeksi` : `${cap(noun)} inspeksi`;
    document.querySelector('.main-nav [data-nav=titik]').textContent = hasMap ? `Peta dan ${noun}` : cap(noun);
    document.querySelector('.bottom-nav [data-nav=titik] span').textContent = cap(noun);
    document.querySelector('.board').classList.toggle('no-map', !hasMap); $('nearBtn').hidden = !hasMap;
    $('unitChips').setAttribute('aria-label', 'Saring asal petugas');
    renderState();
  }
  function renderState() {
    const e = data.event, s = Date.parse(`${e.date}T${e.start}:00+07:00`), f = Date.parse(`${e.date}T${e.end}:00+07:00`), n = nowMs();
    const dur = ms => { const m = Math.max(1, Math.round(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60; return [d && `${d} hari`, h && `${h} jam`, !d && mm && `${mm} menit`].filter(Boolean).join(' '); };
    const el = $('heroState');
    el.className = 'hero-state ' + (n < s ? 'before' : n < f ? 'live' : 'after');
    el.textContent = n < s ? `Dimulai ${dur(s - n)} lagi` : n < f ? `Sedang berlangsung, sisa ${dur(f - n)}` : 'Kegiatan sudah selesai';
  }

  /* ---------- Cari nama ---------- */
  const who = $('who'), whoList = $('whoList');
  const personSub = p => p.team ? [p.role, teamName(p.team), !p.team.unitId && p.unit && p.unit.name].filter(Boolean).join(', ') : p.role;
  function renderWho() {
    const q = norm(who.value);
    if (!q) { whoList.hidden = true; who.setAttribute('aria-expanded', 'false'); return; }
    const ppl = people.filter(p => norm(p.name).includes(q)).slice(0, 7);
    whoList.innerHTML = ppl.map(p => `<button type="button" role="option" data-person="${esc(p.key)}"><b>${esc(p.name)}</b><small>${esc(personSub(p))}</small></button>`).join('') ||
      `<div class="none">Nama tidak ditemukan. Coba sebagian nama, atau hubungi koordinator ULP Anda.</div>`;
    whoList.hidden = false; who.setAttribute('aria-expanded', 'true');
  }
  who.addEventListener('input', renderWho); who.addEventListener('focus', renderWho);
  who.addEventListener('keydown', e => {
    if (e.key === 'Escape') { whoList.hidden = true; }
    if (e.key === 'Enter' || e.key === 'ArrowDown') { const b = whoList.querySelector('button'); if (b && !whoList.hidden) { e.preventDefault(); e.key === 'Enter' ? b.click() : b.focus(); } }
  });
  whoList.addEventListener('keydown', e => {
    const d = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (!d) return;
    e.preventDefault(); (document.activeElement[d] || who).focus();
  });
  document.addEventListener('click', e => { if (!e.target.closest('.finder')) whoList.hidden = true; });
  function choose(key, scroll = true) {
    meKey = key; key ? store.set('asiikSaya', key) : store.del('asiikSaya');
    who.value = ''; whoList.hidden = true; renderMine(); renderPoints();
    if (scroll) $('tugas').scrollIntoView();
  }

  /* ---------- Tugas saya ---------- */
  function renderMine() {
    const m = me(), box = $('mine');
    if (!m) { box.innerHTML = `<div class="mine-empty"><span>${icon('user')}</span><div><h2>Tugas saya</h2><p>Cari nama Anda di atas. Titik, tugas, dan kontak koordinator akan muncul di sini dan tersimpan di HP ini.</p></div><button class="btn dark" type="button" data-act="find">Cari nama saya</button></div>`; return; }
    const pts = sortPts(m.points), done = pts.filter(p => stOf(p).s === 'selesai').length;
    const co = !(m.team && !m.team.unitId) && m.unit && m.unit.coordinator.name && m.unit.coordinator.name !== m.name ? m.unit.coordinator : data.leaders.find(l => /koordinir|koordinator/i.test(l.role)) || null;
    const mates = m.team ? m.team.members.filter(x => norm(x.name) !== norm(m.name)) : [];
    box.innerHTML = `
      <div class="mine-head" style="--c:${m.unit ? m.unit.color : '#102e37'}">
        <div><h2>${esc(m.name)}</h2><p>${esc(personSub(m))}</p>${m.team && m.team.duty ? `<p>${esc(m.team.duty)}</p>` : ''}</div>
        <div class="mine-tools"><button class="btn" type="button" data-act="recap">${icon('wa')}Kirim rekap</button><button class="link" type="button" data-act="forget">Ganti nama</button></div>
      </div>
      <dl class="mine-facts">
        <div><dt>${cap(noun)} selesai</dt><dd>${done} dari ${pts.length}</dd></div>
        ${m.team && m.team.vehicle ? `<div><dt>Kendaraan</dt><dd>${esc(m.team.vehicle)}</dd></div>` : ''}
        ${co && co.name && co.name !== m.name ? `<div><dt>Lapor ke</dt><dd>${esc(co.name)} ${waLink(co.phone, co.name, hello())}</dd></div>` : ''}
        ${mates.length ? `<div><dt>Rekan regu</dt><dd>${mates.map(x => esc(x.name) + (origin(x) ? ` (${esc(origin(x))})` : '')).join(', ')}</dd></div>` : ''}
      </dl>
      <div class="my-points">${pts.map(p => {
        const s = stOf(p);
        return `<article class="my-point ${s.s}"><header>${plate(p)}<div><h3>${esc(p.name)}</h3><p>${esc(place(p) || TYPES[p.type])}</p></div>${badge(s.s)}</header>
          ${m.team && A.isHelping(m.team, p) ? `<p class="help">Membantu ${esc(teamLabel(p))}</p>` : ''}
          ${p.tasks.length ? `<ul>${p.tasks.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
          <footer>${s.s === 'belum' || s.s === 'kendala' ? `<button class="btn dark" type="button" data-quick="proses" data-id="${p.id}">${icon('play')}${s.s === 'kendala' ? 'Lanjutkan' : 'Mulai'}</button>` : s.s === 'proses' ? `<button class="btn dark" type="button" data-open="${p.id}" data-pre="selesai">${icon('check')}Selesaikan</button>` : ''}${routeBtn(p)}<button class="btn" type="button" data-open="${p.id}">Detail</button></footer></article>`;
      }).join('') || '<p class="blank">Belum ada titik yang dibagikan untuk Anda. Tanyakan ke koordinator.</p>'}</div>`;
  }
  function recapText(m) {
    const pts = sortPts(m.points), c = k => pts.filter(p => stOf(p).s === k).length;
    const n = pts.reduce((s, p) => s + (stOf(p).n || 0), 0);
    return [`*Rekap ${data.event.title}*`, A.fmtDate(data.event.date), `${m.name}, ${personSub(m)}`, '', `Selesai ${c('selesai')} dari ${pts.length} ${noun}, ${n} temuan`, '',
      ...pts.map(p => { const s = stOf(p); return `• ${mixed ? `${place(p)}, ` : `${p.code} `}${p.name}: ${STATUS[s.s].label}${s.n ? `, ${s.n} temuan` : ''}${s.note ? ` (${s.note})` : ''}`; })].join('\n');
  }
  function sendRecap() {
    const m = me(); if (!m) return;
    const main = data.leaders.find(l => /koordinir|koordinator/i.test(l.role));
    const co = [!(m.team && !m.team.unitId) && m.unit && m.unit.coordinator, main].find(x => x && x.name && x.name !== m.name && A.validPhone(x.phone));
    // Tanpa nomor koordinator, WhatsApp membuka pilihan kontak.
    window.open(co ? A.waUrl(co.phone, recapText(m)) : `https://wa.me/?text=${encodeURIComponent(recapText(m))}`, '_blank', 'noopener');
  }

  /* ---------- Filter ---------- */
  const F = { q: '', unit: '', team: '', feeder: '', type: '', status: '' };
  let here = null, near = false;
  const sortPts = list => [...list].sort((a, b) => near && here
    ? (a.coords.length ? A.distance(here, a.coords[0]) : 1e12) - (b.coords.length ? A.distance(here, b.coords[0]) : 1e12)
    : data.units.indexOf(unitOf(a)) - data.units.indexOf(unitOf(b)) || (mixed && teamIdx(a) - teamIdx(b)) || a.code.localeCompare(b.code, 'id', { numeric: true }));
  const hay = p => { const ts = data.teams.filter(t => t.id === p.teamId || (!p.teamId && t.unitId === p.unitId)); return norm([p.code, p.name, p.feeder, p.section, unitOf(p).name, TYPES[p.type], teamLabel(p), p.note, ...p.tasks, ...ts.flatMap(t => t.members.flatMap(m => [m.name, origin(m)])), unitOf(p).coordinator.name].join(' ')); };
  function filtered() {
    // Cocokkan awal kata, supaya "penyulang 5" tidak ikut menemukan "B5".
    const flat = s => ' ' + norm(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), words = flat(F.q).split(' ').filter(Boolean);
    return sortPts(data.points.filter(p => {
      if (F.unit && !A.pointUnits(data, p).includes(F.unit)) return false;
      if (F.team && !(p.teamId === F.team || (!p.teamId && teams.get(F.team) && p.unitId === teams.get(F.team).unitId) || (teams.get(F.team) && A.covers(teams.get(F.team), p)))) return false;
      if (F.feeder && p.feeder !== F.feeder) return false;
      if (F.type && p.type !== F.type) return false;
      if (F.status && stOf(p).s !== F.status) return false;
      const h = words.length ? flat(hay(p)) : ''; return words.every(w => h.includes(' ' + w));
    }));
  }
  function renderFilters() {
    const used = data.units.filter(u => data.points.some(p => A.pointUnits(data, p).includes(u.id)) || (!mixed && u.kind === 'ulp'));
    if (F.unit && !used.some(u => u.id === F.unit)) F.unit = '';
    if (F.team && !teams.has(F.team)) F.team = '';
    $('unitChips').innerHTML = `<button type="button" data-unit="" aria-pressed="${!F.unit}">Semua</button>` + used.map(u => `<button type="button" data-unit="${u.id}" aria-pressed="${F.unit === u.id}" style="--c:${u.color}"><i></i>${esc(u.name)}</button>`).join('');
    const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`;
    const T = data.teams.filter(t => !F.unit || t.unitId === F.unit || t.members.some(m => m.unitId === F.unit) || t.helps === 'all' || t.helps === F.unit);
    if (F.team && !T.some(t => t.id === F.team)) F.team = '';
    $('fTeam').innerHTML = opt('', 'Semua regu', F.team) + T.map(t => opt(t.id, teamName(t), F.team)).join('');
    const feeders = [...new Set(data.points.filter(p => !F.unit || A.pointUnits(data, p).includes(F.unit)).map(p => p.feeder).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
    if (F.feeder && !feeders.includes(F.feeder)) F.feeder = '';
    $('fFeeder').innerHTML = opt('', 'Semua penyulang', F.feeder) + feeders.map(f => opt(f, f, F.feeder)).join('');
    $('fType').innerHTML = opt('', 'Semua jenis', F.type) + Object.entries(TYPES).map(([k, v]) => opt(k, v, F.type)).join('');
    $('fType').hidden = new Set(data.points.map(p => p.type)).size < 2; if ($('fType').hidden) F.type = '';
    $('fStatus').innerHTML = opt('', 'Semua status', F.status) + Object.entries(STATUS).map(([k, v]) => opt(k, v.long, F.status)).join('');
  }

  /* ---------- Progres ---------- */
  function renderProgress() {
    const row = (name, pts, color, main) => {
      const n = pts.length, c = k => pts.filter(p => stOf(p).s === k).length, w = k => n ? c(k) / n * 100 : 0;
      const finds = pts.reduce((s, p) => s + (stOf(p).n || 0), 0);
      return `<div class="prog${main ? ' main' : ''}" style="--c:${color}"><div class="prog-top"><b>${esc(name)}</b><span>${c('selesai')} dari ${n} ${noun} selesai</span></div>
        <div class="bar" role="img" aria-label="${c('selesai')} selesai, ${c('proses')} proses, ${c('kendala')} kendala, ${c('belum')} belum"><i class="selesai" style="width:${w('selesai')}%"></i><i class="proses" style="width:${w('proses')}%"></i><i class="kendala" style="width:${w('kendala')}%"></i></div>
        <small>${[c('proses') && `${c('proses')} sedang dikerjakan`, c('kendala') && `${c('kendala')} kendala`, finds && `${finds} temuan`].filter(Boolean).join(', ') || 'Belum ada laporan'}</small></div>`;
    };
    $('progress').innerHTML = row('Seluruh kegiatan', data.points, '#102e37', true) + (mixed ? [...new Set(data.points.map(p => p.feeder).filter(Boolean))].map(f => row(`Penyulang ${f}`, data.points.filter(p => p.feeder === f), A.feederColor(data, f))).join('') : '') + data.units.filter(u => u.kind === 'ulp' && !mixed).map(u => row(u.name, data.points.filter(p => p.unitId === u.id), u.color)).join('');
    $('workSub').textContent = db ? 'Status diperbarui langsung oleh petugas di lapangan.' : 'Status yang Anda isi tersimpan di perangkat ini saja.';
  }

  /* ---------- Daftar titik ---------- */
  let shown = [], lastFit = '';
  function renderPoints(fit) {
    shown = filtered();
    $('count').textContent = `${shown.length} dari ${data.points.length} ${noun}`;
    $('resetBtn').hidden = !Object.values(F).some(Boolean);
    $('points').innerHTML = shown.map(p => {
      const s = stOf(p), d = here && p.coords.length ? A.fmtDist(A.distance(here, p.coords[0])) : '';
      return `<article class="point" data-point="${p.id}" style="--c:${unitOf(p).color}">
        <button type="button" class="point-main" data-open="${p.id}">${plate(p)}<span class="point-txt"><b>${esc(p.name)}</b><small>${esc(place(p) || TYPES[p.type])}</small><small>${esc(teamLabel(p))}${crewNames(p) ? `: ${esc(crewNames(p))}` : ''}</small></span></button>
        <div class="point-side">${badge(s.s)}${p.priority ? '<span class="prio">Prioritas</span>' : ''}${d ? `<small>${d}</small>` : ''}${s.n ? `<small>${s.n} temuan</small>` : ''}</div>
        <div class="point-act"${hasMap ? '' : ' hidden'}>${p.coords.length ? `<button type="button" class="link" data-focus="${p.id}">Lihat di peta</button>${routeBtn(p, 'link')}` : '<small>Koordinat belum diisi</small>'}</div></article>`;
    }).join('') || `<p class="blank">${data.points.length ? 'Tidak ada titik yang cocok. Ubah kata pencarian atau hapus filter.' : 'Data inspeksi belum diisi. Admin dapat menambahkannya di halaman admin.'}</p>`;
    renderMarkers(fit);
  }

  /* ---------- Peta ---------- */
  const map = A.makeMap('map'); let layer, meMark, marks = new Map();
  if (map) { layer = L.layerGroup().addTo(map); const z = () => $('map').classList.toggle('far', map.getZoom() < 11.5); map.on('zoomend', z); z(); }
  else { $('map').hidden = true; $('mapFail').hidden = false; }
  function renderMarkers(fit) {
    if (!map) return; map.invalidateSize();
    layer.clearLayers(); marks = new Map(); const all = [];
    shown.forEach(p => {
      if (!p.coords.length) return;
      const c = unitOf(p).color, s = stOf(p).s; all.push(...p.coords);
      if (p.coords.length > 1) {
        L.polyline(p.coords, { color: '#fff', weight: 9, opacity: .85, interactive: false }).addTo(layer);
        L.polyline(p.coords, { color: c, weight: 5, dashArray: p.type === 'penyulang' ? '12 8' : null }).on('click', () => openPoint(p.id)).addTo(layer);
      }
      const m = L.marker(p.coords[0], { title: `${p.code} ${p.name}`, alt: `${p.code} ${p.name}`, riseOnHover: true, icon: L.divIcon({ className: 'pole', iconSize: [0, 0], html: `<div class="pole-in ${s}" style="--c:${c}"><span>${esc(p.code || '?')}</span><i></i></div>` }) }).on('click', () => openPoint(p.id)).addTo(layer);
      marks.set(p.id, m);
    });
    const key = all.join('|');
    if (all.length && (fit || !lastFit) && key !== lastFit) { lastFit = key; map.fitBounds(all, { padding: [48, 48], maxZoom: 15 }); }
  }
  function focusPoint(id) {
    const p = data.points.find(x => x.id === id); if (!map || !p || !p.coords.length) return;
    p.coords.length > 1 ? map.fitBounds(p.coords, { padding: [60, 60], maxZoom: 16 }) : map.setView(p.coords[0], 16);
    document.querySelectorAll('.pole-in.on').forEach(x => x.classList.remove('on'));
    const m = marks.get(id); if (m && m.getElement()) { m.getElement().querySelector('.pole-in').classList.add('on'); m.setZIndexOffset(1000); }
    if (matchMedia('(max-width:900px)').matches) $('map').scrollIntoView({ block: 'center' });
  }
  function locate() {
    if (near) { near = false; $('nearBtn').setAttribute('aria-pressed', 'false'); renderPoints(); renderMine(); return; }
    if (!navigator.geolocation) { A.toast('Peramban ini tidak mendukung lokasi.'); return; }
    A.toast('Mencari lokasi Anda…');
    navigator.geolocation.getCurrentPosition(pos => {
      here = [pos.coords.latitude, pos.coords.longitude]; near = true; $('nearBtn').setAttribute('aria-pressed', 'true');
      if (map) { if (meMark) meMark.remove(); meMark = L.circleMarker(here, { radius: 9, color: '#fff', weight: 3, fillColor: '#1971c2', fillOpacity: 1 }).bindTooltip('Lokasi Anda').addTo(map); }
      renderPoints(); renderMine(); A.toast('Titik diurutkan dari yang terdekat.');
    }, err => A.toast(err.code === 1 ? 'Izin lokasi ditolak. Aktifkan di pengaturan peramban, lalu coba lagi.' : 'Lokasi belum ditemukan. Pastikan GPS aktif, lalu coba lagi.'), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }

  /* ---------- Lembar detail ---------- */
  const sheet = $('sheet'); let openId = '', formS = '';
  function openPoint(id, pre) {
    const p = data.points.find(x => x.id === id); if (!p) return;
    openId = id; const s = stOf(p), u = unitOf(p), t = teams.get(p.teamId);
    const crews = t ? [t] : data.teams.filter(x => x.unitId === p.unitId), helpers = data.teams.filter(x => x.id !== p.teamId && A.covers(x, p) && A.isHelping(x, p));
    const crewHtml = x => `<div class="crew"><b>${esc(teamName(x))}</b>${x.vehicle ? `<small>Kendaraan ${esc(x.vehicle)}</small>` : ''}${x.duty ? `<small>${esc(x.duty)}</small>` : ''}<ul>${x.members.map(m => `<li><span>${esc(m.name)}<small>${esc([m.role, origin(m)].filter(Boolean).join(', '))}</small></span>${waLink(m.phone, m.name, `${hello()} Titik ${p.code} ${p.name}.`)}</li>`).join('')}</ul></div>`;
    formS = pre || s.s;
    $('sheetBody').innerHTML = `
      <header class="sheet-head" style="--c:${u.color}">${plate(p)}<div><h2 id="sheetTitle">${esc(p.name)}</h2><p>${esc(u.name || teamLabel(p))}</p></div><button class="icon-btn" type="button" data-act="close" aria-label="Tutup">${icon('close')}</button></header>
      <div class="sheet-main">
        <div class="tags">${badge(s.s)}${p.priority ? '<span class="prio">Prioritas</span>' : ''}${s.by ? `<small>Diperbarui ${esc(s.by)}, ${A.fmtClock(s.at)} WIB${sync.pending(p.id) ? ', menunggu sinyal' : ''}</small>` : ''}</div>
        <dl class="facts"><div><dt>Jenis</dt><dd>${TYPES[p.type]}</dd></div>${p.feeder ? `<div><dt>Penyulang</dt><dd>${esc(p.feeder)}</dd></div>` : ''}${p.section ? `<div><dt>Section</dt><dd>${esc(p.section)}</dd></div>` : ''}
          <div><dt>${p.coords.length > 1 ? 'Koordinat awal' : 'Koordinat'}</dt><dd>${p.coords.length ? A.coordText(p.coords[0]) : 'Belum diisi'}</dd></div>${p.coords.length > 1 ? `<div><dt>Koordinat akhir</dt><dd>${A.coordText(p.coords[p.coords.length - 1])}</dd></div>` : ''}</dl>
        <div class="row">${routeBtn(p, 'btn dark')}${p.coords.length > 1 ? `<a class="btn" href="${A.mapsUrl(p.coords[p.coords.length - 1])}" target="_blank" rel="noopener">${icon('route')}Rute ke ujung akhir</a>` : ''}${p.coords.length ? `<button class="btn" type="button" data-copy="${A.coordText(p.coords[0])}">${icon('copy')}Salin koordinat</button>` : ''}<button class="btn" type="button" data-share="${p.id}">${icon('share')}Bagikan</button></div>
        ${p.tasks.length ? `<h3>Tugas</h3><ul class="tasks">${p.tasks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}
        ${statusForm(p, s)}
        <h3>Petugas</h3><div class="crews">${crews.map(crewHtml).join('') || '<p class="blank">Regu belum diisi.</p>'}${helpers.map(crewHtml).join('')}</div>
        ${u.coordinator.name ? `<p class="coord">Koordinator ${esc(u.name)}: <b>${esc(u.coordinator.name)}</b> ${waLink(u.coordinator.phone, u.coordinator.name, `${hello()} Titik ${p.code} ${p.name}.`)}</p>` : ''}
      </div>`;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    if (pre) $('stForm') && $('stForm').scrollIntoView({ block: 'center' });
  }
  function statusForm(p, s) {
    const m = me();
    if (!m) return `<div class="st-form locked"><h3>Perbarui status</h3><p>Pilih nama Anda dulu supaya koordinator tahu siapa yang melapor.</p><button class="btn dark" type="button" data-act="find">Cari nama saya</button></div>`;
    if (!mayEdit(p)) return `<div class="st-form locked"><p>Status ${noun} ini diisi oleh ${esc(teamLabel(p))}.</p></div>`;
    return `<form class="st-form" id="stForm"><h3>Perbarui status</h3>
      <div class="st-pick" role="group" aria-label="Status">${Object.entries(STATUS).map(([k, v]) => `<button type="button" class="${k}" data-s="${k}" aria-pressed="${k === formS}">${v.label}</button>`).join('')}</div>
      <div class="st-fields"><label>Jumlah temuan<input id="stN" type="number" min="0" max="999" inputmode="numeric" value="${s.n || ''}" placeholder="0" /></label><label>Catatan<input id="stNote" maxlength="300" value="${esc(s.note || '')}" placeholder="Misalnya: pohon dekat tiang 12" /></label></div>
      <button class="btn dark" type="submit">Simpan status</button></form>`;
  }
  sheet.addEventListener('submit', e => {
    e.preventDefault(); const p = data.points.find(x => x.id === openId), m = me(); if (!p || !m) return;
    sync.set(p.id, { s: formS, by: m.name, n: Number($('stN').value) || 0, note: $('stNote').value.trim() });
    sheet.close(); A.toast(savedMsg(p, formS));
  });
  const savedMsg = (p, s) => `${p.code || p.name}: status ${STATUS[s].label.toLowerCase()} tersimpan${!db ? ' di perangkat ini' : sync.state() === 'terputus' ? '. Dikirim otomatis saat ada sinyal' : ''}.`;
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); const b = e.target.closest('[data-s]'); if (b) { formS = b.dataset.s; sheet.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); } });

  /* ---------- Tim & info ---------- */
  function mixedTeams() {
    const chip = m => { const u = units.get(m.unitId); return u ? `<small class="from" style="--c:${u.color}">${esc(u.name)}</small>` : `<small>${esc(m.role)}</small>`; };
    const co = data.units.filter(u => u.coordinator.name);
    return data.teams.filter(t => !t.unitId).map(t => {
      const pts = data.points.filter(p => p.teamId === t.id), fs = [...new Set(pts.map(p => p.feeder).filter(Boolean))];
      return `<article class="unit mixed" style="--c:${A.feederColor(data, fs[0])}"><header><h3>${esc(t.name)}</h3><span>${esc([fs.join(', '), t.vehicle].filter(Boolean).join(', '))}</span></header>
        ${t.duty ? `<p>${esc(t.duty)}</p>` : ''}<div class="team"><ul>${t.members.map(m => `<li><button type="button" data-person="${esc(`t|${t.id}|${norm(m.name)}`)}"><span>${esc(m.name)}</span>${chip(m)}</button>${waLink(m.phone, m.name, hello())}</li>`).join('')}</ul></div>
        ${pts.length ? `<ul class="team-sec">${pts.map(p => `<li><button type="button" data-open="${p.id}"><b>${esc(p.section || p.code)}</b><span>${esc(p.name)}</span></button></li>`).join('')}</ul>` : `<p class="blank">Belum ada ${noun}.</p>`}</article>`;
    }).join('') + (co.length ? `<article class="unit" style="--c:#102e37"><header><h3>Koordinator</h3></header>${co.map(u => `<div class="unit-co"><span><small>${esc(u.name)}</small><b>${esc(u.coordinator.name)}</b></span>${waLink(u.coordinator.phone, u.coordinator.name, hello())}</div>`).join('')}</article>` : '');
  }
  function renderTeams() {
    $('units').innerHTML = (mixed ? mixedTeams() : '') + data.units.filter(u => !mixed || data.teams.some(t => t.unitId === u.id)).map(u => {
      const ts = data.teams.filter(t => t.unitId === u.id), n = ts.reduce((s, t) => s + t.members.length, 0);
      return `<article class="unit" style="--c:${u.color}"><header><h3>${esc(u.name)}</h3><span>${n} petugas</span></header>
        ${u.coordinator.name ? `<div class="unit-co"><span><small>Koordinator</small><b>${esc(u.coordinator.name)}</b></span>${waLink(u.coordinator.phone, u.coordinator.name, hello())}</div>` : ''}
        ${ts.map(t => { const pts = data.points.filter(p => p.teamId === t.id), h = t.helps === 'all' ? 'Membantu semua ULP' : t.helps ? `Membantu ${units.get(t.helps).name}` : '';
          return `<div class="team"><div class="team-top"><b>${esc(t.name)}</b>${pts.length ? `<button type="button" class="link" data-teamfilter="${t.id}">${pts.length} titik</button>` : ''}</div>${h ? `<p>${esc(h)}</p>` : ''}${t.duty ? `<p>${esc(t.duty)}</p>` : ''}<ul>${t.members.map(m => `<li><button type="button" data-person="${esc(`t|${t.id}|${norm(m.name)}`)}"><span>${esc(m.name)}</span><small>${esc(m.role)}</small></button>${waLink(m.phone, m.name, hello())}</li>`).join('')}</ul></div>`; }).join('') || '<p class="blank">Daftar petugas belum diisi.</p>'}</article>`;
    }).join('');
  }
  function renderInfo() {
    const e = data.event, mc = A.parseCoords(e.musterCoord).coords[0];
    $('infoGrid').innerHTML = `
      ${data.agenda.length ? `<div><h2>Susunan acara</h2><ol class="agenda">${data.agenda.map(a => `<li><time>${esc(A.hm(a.time))}</time><span>${esc(a.text)}</span></li>`).join('')}</ol></div>` : ''}
      <div>${data.prep.length ? `<h2>Yang perlu dibawa</h2><ul class="prep">${data.prep.map(a => `<li>${icon('check')}<span>${esc(a.text)}</span></li>`).join('')}</ul>` : ''}
        ${e.muster ? `<h3>Titik kumpul</h3><p>${esc(e.muster)}</p>${mc ? `<p><a class="btn" href="${A.mapsUrl(mc)}" target="_blank" rel="noopener">${icon('route')}Rute ke titik kumpul</a></p>` : ''}` : ''}
        ${e.notes ? `<h3>Catatan</h3><p class="pre">${esc(e.notes)}</p>` : ''}</div>`;
  }

  /* ---------- Salin & cetak ---------- */
  function listText() {
    const out = [`*${data.event.title}*`, `${A.fmtDate(data.event.date)}, ${A.hm(data.event.start)} sampai ${A.hm(data.event.end)} WIB`]; let last = '';
    if (mixed) {
      shown.forEach(p => {
        const t = teams.get(p.teamId);
        if (!(near && here) && p.teamId !== last) { last = p.teamId; out.push('', `*${teamLabel(p)}*${t && t.vehicle ? ` (${t.vehicle})` : ''}`); if (t) out.push(t.members.map(m => m.name + (origin(m) ? ` (${origin(m)})` : '')).join(', ')); }
        out.push(`• ${place(p)}: ${p.name}, ${STATUS[stOf(p).s].label}${p.coords.length ? `\n  ${A.mapsUrl(p.coords[0])}` : ''}`);
      }); return out.join('\n');
    }
    shown.forEach(p => {
      if (!(near && here) && p.unitId !== last) { last = p.unitId; out.push('', `*${unitOf(p).name}*`); }
      out.push(`• ${p.code} ${p.name}${place(p) ? ` (${place(p)})` : ''}, ${teamLabel(p)}: ${STATUS[stOf(p).s].label}${p.coords.length ? `\n  ${A.mapsUrl(p.coords[0])}` : ''}`);
    }); return out.join('\n');
  }
  function buildPrint() {
    const e = data.event;
    $('printArea').innerHTML = `<h1>${esc(e.title)}</h1><p>${esc(A.fmtDate(e.date))}, ${esc(A.hm(e.start))} sampai ${esc(A.hm(e.end))} WIB. Penyelenggara ${esc(e.organizer)}, tuan rumah ${esc(e.host)}.<br>${data.leaders.map(l => `${esc(l.role)}: ${esc(l.name)}`).join('. ')}</p>` +
      (mixed ? `<table><thead><tr><th>Regu</th><th>Penyulang</th><th>Section</th><th>Segment / lokasi</th><th>Personel</th><th>Kendaraan</th><th>Status</th></tr></thead>${data.teams.filter(t => !t.unitId).map(t => { const ps = sortPts(data.points.filter(p => p.teamId === t.id)), n = ps.length || 1;
        const who = t.members.map(m => esc(m.name) + (origin(m) ? ` (${esc(origin(m))})` : '')).join('<br>');
        return `<tbody>${(ps.length ? ps : [null]).map((p, i) => `<tr>${i ? '' : `<td rowspan="${n}"><b>${esc(t.name)}</b></td>`}<td>${p ? esc(p.feeder) : ''}</td><td>${p ? esc(p.section) : ''}</td><td>${p ? esc(p.name) : ''}</td>${i ? '' : `<td rowspan="${n}">${who}</td><td rowspan="${n}">${esc(t.vehicle)}</td>`}<td>${p ? STATUS[stOf(p).s].label : ''}</td></tr>`).join('')}</tbody>`; }).join('')}</table>` : '') +
      data.units.filter(u => !mixed || data.teams.some(t => t.unitId === u.id) || data.points.some(p => p.unitId === u.id)).map(u => { const ts = data.teams.filter(t => t.unitId === u.id), ps = sortPts(data.points.filter(p => p.unitId === u.id));
        return `<section><h2>${esc(u.name)}</h2>${u.coordinator.name ? `<p>Koordinator: ${esc(u.coordinator.name)}</p>` : ''}${ts.map(t => `<p><b>${esc(t.name)}:</b> ${t.members.map(m => esc(m.name) + (m.role ? ` (${esc(m.role)})` : '')).join(', ')}</p>`).join('')}
        ${ps.length ? `<table><thead><tr><th>Kode</th><th>Titik</th><th>Penyulang / section</th><th>Regu</th><th>Koordinat</th><th>Tugas</th><th>Status</th></tr></thead><tbody>${ps.map(p => `<tr><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td>${esc(place(p))}</td><td>${esc(p.teamId ? teamName(teams.get(p.teamId)) : 'Semua regu')}</td><td>${p.coords.length ? A.coordText(p.coords[0]) : ''}</td><td>${p.tasks.map(esc).join('; ')}</td><td>${STATUS[stOf(p).s].label}</td></tr>`).join('')}</tbody></table>` : ''}</section>`; }).join('');
  }
  addEventListener('beforeprint', buildPrint);

  /* ---------- Peristiwa ---------- */
  document.addEventListener('click', e => {
    const t = s => e.target.closest(s); let b;
    if ((b = t('[data-person]'))) { choose(b.dataset.person); return; }
    if ((b = t('[data-quick]'))) { const p = data.points.find(x => x.id === b.dataset.id), o = stOf(p); sync.set(p.id, { s: b.dataset.quick, by: me().name, n: o.n, note: o.note }); A.toast(savedMsg(p, b.dataset.quick)); return; }
    if ((b = t('[data-open]'))) { openPoint(b.dataset.open, b.dataset.pre); return; }
    if ((b = t('[data-focus]'))) { focusPoint(b.dataset.focus); return; }
    if ((b = t('[data-copy]'))) { A.copyText(b.dataset.copy, 'Koordinat disalin.'); return; }
    if ((b = t('[data-share]'))) {
      const p = data.points.find(x => x.id === b.dataset.share), url = `${location.origin}${location.pathname}?titik=${encodeURIComponent(p.id)}`, text = `${p.code} ${p.name}, ${teamLabel(p)}`;
      if (navigator.share) navigator.share({ title: data.event.title, text, url }).catch(() => { }); else A.copyText(`${text}\n${url}`, 'Tautan titik disalin.'); return;
    }
    if ((b = t('[data-teamfilter]'))) { Object.keys(F).forEach(k => F[k] = ''); F.team = b.dataset.teamfilter; $('q').value = ''; renderFilters(); renderPoints(true); $('titik').scrollIntoView(); return; }
    if ((b = t('[data-unit]'))) { F.unit = b.dataset.unit; renderFilters(); renderPoints(true); return; }
    if ((b = t('[data-act]'))) {
      const act = b.dataset.act;
      if (act === 'close') sheet.close();
      if (act === 'find') { if (sheet.open) sheet.close(); $('atas').scrollIntoView(); who.focus({ preventScroll: true }); }
      if (act === 'forget') { choose('', false); $('atas').scrollIntoView(); who.focus({ preventScroll: true }); }
      if (act === 'recap') sendRecap();
    }
  });
  let qT; $('q').addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(() => { F.q = $('q').value; renderPoints(true); }, 150); });
  [['fTeam', 'team'], ['fFeeder', 'feeder'], ['fType', 'type'], ['fStatus', 'status']].forEach(([id, k]) => $(id).addEventListener('change', () => { F[k] = $(id).value; renderPoints(true); }));
  $('resetBtn').addEventListener('click', () => { Object.keys(F).forEach(k => F[k] = ''); $('q').value = ''; renderFilters(); renderPoints(true); });
  $('nearBtn').addEventListener('click', locate);
  $('copyList').addEventListener('click', () => A.copyText(listText(), 'Daftar titik disalin. Tempel di WhatsApp.'));
  $('printBtn').addEventListener('click', () => print());
  $('sync').addEventListener('click', () => A.toast(SYNC[sync.state()][1]));

  /* ---------- Navigasi aktif ---------- */
  const spy = () => { let cur = ''; ['tugas', 'titik', 'tim', 'info'].forEach(id => { if ($(id).getBoundingClientRect().top < innerHeight * .4) cur = id; }); document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === cur)); };
  addEventListener('scroll', spy, { passive: true });

  /* ---------- Mulai ---------- */
  const SYNC = {
    lokal: ['Status di HP ini', preview ? 'Mode pratinjau: status hanya tersimpan di perangkat ini.' : 'Status hanya tersimpan di perangkat ini. Kirim rekap lewat WhatsApp ke koordinator.'],
    menyambung: ['Menyambung', 'Sedang menyambung ke status bersama.'],
    tersambung: ['Langsung', 'Tersambung. Perubahan status terlihat langsung oleh semua orang.'],
    terputus: ['Tanpa sinyal', 'Sambungan terputus. Status Anda tersimpan di HP ini dan dikirim otomatis saat sinyal kembali.'],
    ditolak: ['Gagal menyambung', 'Database menolak sambungan. Admin perlu memeriksa aturan Firebase.']
  };
  function renderAll(fit) { index(); renderHero(); renderFilters(); renderTeams(); renderInfo(); renderMine(); renderProgress(); renderPoints(fit); }
  const sync = A.createSync({
    db, localKey: preview ? 'asiikStatusPratinjau' : 'asiikStatusLokal',
    // data.js yang lebih baru daripada terbitan lama tetap dipakai
    onConfig: d => { if (d.updated < baseUpdated) return; data = d; lastFit = ''; renderAll(true); applyLink(); },
    onStatus: s => { status = s; renderMine(); renderProgress(); renderPoints(); },
    onState: (s, n) => { const x = SYNC[s]; if (!x) return; $('sync').className = 'sync ' + s; $('syncText').textContent = n ? `${n} belum terkirim` : x[0]; },
    onReject: () => A.toast('Status ditolak server. Minta admin memeriksa aturan Firebase.')
  });
  // Tautan ?nama= dan ?titik= bisa menunjuk data yang baru datang dari server, jadi dicoba lagi saat data diterima.
  function applyLink() {
    const n = params.get('nama'), t = params.get('titik');
    if (n) { const p = people.find(x => norm(x.name) === norm(n)); if (p) { params.delete('nama'); choose(p.key, false); } }
    if (t && data.points.some(p => p.id === t)) { params.delete('titik'); openPoint(t); }
  }
  renderAll(true); sync.start(); applyLink(); spy(); setInterval(renderState, 20000);
  if (location.hash.length > 1) { const t = $(location.hash.slice(1)); if (t) requestAnimationFrame(() => t.scrollIntoView()); }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !preview) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
