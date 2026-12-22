/* Inspeksi Asiik Gabungan: admin */
(() => {
  'use strict';
  const A = window.Asiik, X = window.PiketXlsx, { $, esc, norm, uid, store, STATUS, TYPES } = A;
  const PIN_HASH = '9e7a1e0f10054bc9483c36880ab3255cc2f6a1d057acf113cf35542aeb38767a'; // SHA-256 dari "inspeksi-asiik:" + kode
  const DRAFT = 'asiikDraft', clone = o => JSON.parse(JSON.stringify(o));
  let PIN = '', draft, live = A.normalize(window.ASIIK_DATA), base = 0, status = {}, sync = null;
  const DB = A.cleanDb((window.ASIIK_CONFIG || {}).databaseURL);

  /* ---------- Kode pengaman ---------- */
  async function sha(s) {
    if (!(window.crypto && crypto.subtle)) throw new Error('Buka halaman ini lewat https atau localhost.');
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const okPin = async p => (await sha('inspeksi-asiik:' + p)) === PIN_HASH;
  $('pin').addEventListener('input', () => { $('pin').value = $('pin').value.replace(/\D/g, ''); $('pinErr').textContent = ''; if ($('pin').value.length === 6) $('pinForm').requestSubmit(); });
  $('pinForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fail = store.get('asiikPinGagal', { n: 0, until: 0 });
    if (fail.until > Date.now()) { $('pinErr').textContent = `Terlalu banyak percobaan. Coba lagi ${Math.ceil((fail.until - Date.now()) / 1000)} detik lagi.`; return; }
    try {
      if (await okPin($('pin').value)) { PIN = $('pin').value; sessionStorage.setItem('asiikAdmin', PIN); store.del('asiikPinGagal'); start(); return; }
    } catch (err) { $('pinErr').textContent = err.message; return; }
    fail.n++; if (fail.n >= 5) { fail.n = 0; fail.until = Date.now() + 60000; } store.set('asiikPinGagal', fail);
    $('pinErr').textContent = 'Kode salah. Coba lagi.'; $('pin').value = '';
  });
  $('logout').addEventListener('click', () => { sessionStorage.removeItem('asiikAdmin'); location.reload(); });

  /* ---------- Draf ---------- */
  const strip = d => { const c = clone(d); delete c.updated; return JSON.stringify(c); };
  const dirty = () => strip(A.normalize(draft)) !== strip(live);
  let saveT;
  function save() { $('saveText').textContent = 'Menyimpan draf'; clearTimeout(saveT); saveT = setTimeout(saveNow, 300); }
  function saveNow() {
    clearTimeout(saveT);
    const ok = store.set(DRAFT, { base, data: draft }), d = dirty();
    $('saveText').textContent = !ok ? 'Draf gagal disimpan, penyimpanan penuh' : d ? 'Draf tersimpan, belum diterbitkan' : 'Sama dengan yang tayang';
    $('publish').classList.toggle('dirty', d);
    $('sampleNote').hidden = !A.isSample(A.normalize(draft));
  }
  const touch = o => { if (o) delete o.ex; save(); };

  /* ---------- Tab ---------- */
  function show(t) {
    document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
    document.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== t);
    sessionStorage.setItem('asiikTab', t);
    ({ event: renderEvent, teams: renderTeams, points: renderPoints, status: renderStatus, publish: renderPublish }[t] || (() => { }))();
  }
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.tab); });
  const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`;

  /* ---------- Kegiatan ---------- */
  function renderEvent() {
    const e = draft.event, f = (k, l, type = 'text', cls = '', ph = '') => `<label class="f ${cls}"><span>${l}</span><input type="${type}" data-ev="${k}" value="${esc(e[k])}" placeholder="${esc(ph)}" /></label>`;
    $('eventForm').innerHTML = f('title', 'Nama kegiatan', 'text', 'w2') + f('organizer', 'Penyelenggara') + f('host', 'Tuan rumah') +
      f('date', 'Tanggal', 'date', 'w2') + f('start', 'Mulai (WIB)', 'time') + f('end', 'Selesai (WIB)', 'time') +
      f('muster', 'Titik kumpul', 'text', 'w2', 'Misalnya: halaman Kantor ULP Gunungsitoli') + f('musterCoord', 'Koordinat titik kumpul', 'text', 'w2', '1.2905, 97.6035') +
      `<label class="f w4"><span>Catatan untuk peserta</span><textarea rows="3" data-ev="notes">${esc(e.notes)}</textarea></label>`;
    const x = (l, i) => `<button class="x" type="button" data-del="${l}" data-i="${i}" aria-label="Hapus">×</button>`;
    const inp = (l, i, k, ph, cls = '', type = 'text') => `<input type="${type}" class="${cls}" data-l="${l}" data-i="${i}" data-k="${k}" value="${esc(draft[l][i][k])}" placeholder="${ph}" aria-label="${ph}" />`;
    const none = '<p>Belum diisi.</p>';
    $('leaders').innerHTML = draft.leaders.map((_, i) => `<div class="r">${inp('leaders', i, 'role', 'Jabatan')}${inp('leaders', i, 'name', 'Nama')}${inp('leaders', i, 'phone', 'Nomor WhatsApp')}${x('leaders', i)}</div>`).join('') || none;
    $('agenda').innerHTML = draft.agenda.map((_, i) => `<div class="r">${inp('agenda', i, 'time', 'Jam', 't', 'time')}${inp('agenda', i, 'text', 'Acara')}${x('agenda', i)}</div>`).join('') || none;
    $('prep').innerHTML = draft.prep.map((_, i) => `<div class="r">${inp('prep', i, 'text', 'Barang')}${x('prep', i)}</div>`).join('') || none;
  }
  $('eventForm').addEventListener('input', e => { const k = e.target.dataset.ev; if (k) { draft.event[k] = e.target.value; save(); } });
  document.addEventListener('input', e => { const { l, i, k } = e.target.dataset; if (l && i !== undefined) { draft[l][i][k] = e.target.value; touch(draft[l][i]); } });
  document.addEventListener('click', e => {
    let b = e.target.closest('[data-add]');
    if (b) { const l = b.dataset.add; draft[l].push(l === 'leaders' ? { role: '', name: '', phone: '' } : l === 'agenda' ? { time: '', text: '' } : { text: '' }); save(); renderEvent(); $(l).querySelector('.r:last-child input').focus(); return; }
    b = e.target.closest('[data-del]'); if (b) { draft[b.dataset.del].splice(b.dataset.i, 1); save(); renderEvent(); }
  });
  $('clearSample').addEventListener('click', () => {
    if (!confirm('Hapus semua tim, titik, susunan acara, dan perlengkapan yang masih data contoh? Data yang sudah Anda ubah tidak ikut terhapus.')) return;
    ['teams', 'points', 'agenda', 'prep'].forEach(l => draft[l] = draft[l].filter(x => !x.ex));
    draft.points = draft.points.filter(p => !A.isEx(p.name));
    draft.teams = draft.teams.filter(t => { const n = t.members.length; t.members = t.members.filter(m => !A.isEx(m.name)); return !n || t.members.length; });
    draft.units.forEach(u => { if (A.isEx(u.coordinator.name)) u.coordinator = { name: '', phone: '' }; });
    draft = A.normalize(draft); cur = ''; saveNow(); show(sessionStorage.getItem('asiikTab') || 'event'); A.toast('Data contoh dihapus dari draf.');
  });

  /* ---------- Tim ---------- */
  function mixedCard() {
    const ts = draft.teams.filter(t => !t.unitId); if (!ts.length) return '';
    return `<div class="card unit" style="--c:#102e37"><div class="card-h"><h3>Regu campuran</h3></div><div class="regus">${ts.map(t => `<div class="regu" data-t="${t.id}"><div class="r"><input data-tk="name" value="${esc(t.name)}" aria-label="Nama regu" placeholder="Nama regu" /><button class="btn sm danger" type="button" data-delteam>Hapus regu</button></div>
      <label class="f"><span>Kendaraan</span><input data-tk="vehicle" value="${esc(t.vehicle || '')}" placeholder="Misalnya: Roda 4" /></label>
      <label class="f"><span>Tugas regu</span><input data-tk="duty" value="${esc(t.duty || '')}" placeholder="Boleh dikosongkan" /></label>
      ${t.members.map((m, i) => `<div class="member mix" data-m="${i}"><input data-mk="name" value="${esc(m.name)}" placeholder="Nama" aria-label="Nama" /><select data-mk="unitId" aria-label="Asal unit">${opt('', 'Asal unit', m.unitId || '')}${draft.units.map(u => opt(u.id, u.name, m.unitId)).join('')}</select><input data-mk="role" value="${esc(m.role)}" placeholder="Peran" aria-label="Peran" /><input data-mk="phone" value="${esc(m.phone)}" placeholder="No. HP" aria-label="Nomor HP" inputmode="tel" /><button class="x" type="button" data-delmember aria-label="Hapus ${esc(m.name)}">×</button></div>`).join('')}
      <button class="btn sm" type="button" data-addmember>Tambah anggota</button></div>`).join('')}</div></div>`;
  }
  $('addMixed').addEventListener('click', () => {
    draft.teams.push({ id: uid('t'), unitId: '', name: `Regu ${draft.teams.filter(x => !x.unitId).length + 1}`, duty: '', vehicle: '', helps: '', members: [{ name: '', role: '', phone: '' }] });
    save(); renderTeams(); const r = $('unitList').querySelector('.regus').lastElementChild; r.scrollIntoView({ block: 'center' }); r.querySelector('[data-mk=name]').focus();
  });
  function renderTeams() {
    $('unitList').innerHTML = mixedCard() + draft.units.map(u => {
      const ts = draft.teams.filter(t => t.unitId === u.id);
      return `<div class="card unit" style="--c:${u.color}" data-u="${u.id}"><div class="unit-h">
        <label class="f"><span>Warna</span><input type="color" data-uk="color" value="${u.color}" /></label>
        <label class="f"><span>${u.kind === 'ulp' ? 'Nama ULP' : 'Nama tim pembantu'}</span><input data-uk="name" value="${esc(u.name)}" /></label>
        <label class="f"><span>Kode</span><input data-uk="code" value="${esc(u.code)}" maxlength="6" /></label>
        <label class="f co"><span>Koordinator</span><input data-uk="cname" value="${esc(u.coordinator.name)}" placeholder="Nama" /></label>
        <label class="f co"><span>WhatsApp koordinator</span><input data-uk="cphone" value="${esc(u.coordinator.phone)}" inputmode="tel" placeholder="0812…" /></label>
        <button class="btn danger" type="button" data-delunit>Hapus</button></div>
        <div class="regus">${ts.map(t => `<div class="regu" data-t="${t.id}"><div class="r"><input data-tk="name" value="${esc(t.name)}" aria-label="Nama regu" placeholder="Nama regu" /><button class="btn sm danger" type="button" data-delteam>Hapus regu</button></div>
          ${u.kind === 'bantuan' ? `<label class="f"><span>Membantu</span><select data-tk="helps">${opt('', 'Hanya titik yang ditugaskan', t.helps)}${opt('all', 'Semua ULP', t.helps)}${draft.units.filter(x => x.kind === 'ulp').map(x => opt(x.id, x.name, t.helps)).join('')}</select></label>` : ''}
          <label class="f"><span>Tugas regu</span><input data-tk="duty" value="${esc(t.duty || '')}" placeholder="Boleh dikosongkan" /></label>
          ${t.members.map((m, i) => `<div class="member" data-m="${i}"><input data-mk="name" value="${esc(m.name)}" placeholder="Nama" aria-label="Nama" /><input data-mk="role" value="${esc(m.role)}" placeholder="Peran" aria-label="Peran" /><input data-mk="phone" value="${esc(m.phone)}" placeholder="No. HP" aria-label="Nomor HP" inputmode="tel" /><button class="x" type="button" data-delmember aria-label="Hapus ${esc(m.name)}">×</button></div>`).join('')}
          <button class="btn sm" type="button" data-addmember>Tambah anggota</button></div>`).join('')}</div>
        <button class="btn" type="button" data-addteam>Tambah regu</button></div>`;
    }).join('');
  }
  const ctx = el => { const ue = el.closest('[data-u]'), te = el.closest('[data-t]'), me = el.closest('[data-m]'); return { u: ue && draft.units.find(x => x.id === ue.dataset.u), t: te && draft.teams.find(x => x.id === te.dataset.t), i: me ? Number(me.dataset.m) : -1 }; };
  $('unitList').addEventListener('input', e => {
    const el = e.target, { u, t, i } = ctx(el), v = el.value, d = el.dataset;
    if (d.uk) { if (d.uk === 'cname') u.coordinator.name = v; else if (d.uk === 'cphone') u.coordinator.phone = v; else u[d.uk] = v; if (d.uk === 'color') el.closest('.unit').style.setProperty('--c', v); save(); }
    else if (d.tk) { t[d.tk] = v; touch(t); }
    else if (d.mk) { t.members[i][d.mk] = v; touch(t); }
  });
  $('unitList').addEventListener('paste', e => {
    const text = e.clipboardData.getData('text').replace(/\r/g, '').trim();
    if (e.target.dataset.mk !== 'name' || !/[\n\t]/.test(text)) return;
    e.preventDefault(); const { t, i } = ctx(e.target);
    const rows = text.split('\n').map(l => l.split('\t').map(c => c.trim())).filter(r => r[0]).map(r => ({ name: r[0], role: r[1] || '', phone: r[2] || '' }));
    t.members.splice(i, t.members[i].name ? 0 : 1, ...rows); touch(t); renderTeams(); A.toast(`${rows.length} nama ditambahkan.`);
  });
  $('unitList').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const { u, t, i } = ctx(b), d = b.dataset;
    if ('addmember' in d) { t.members.push({ name: '', role: '', phone: '' }); touch(t); renderTeams(); const m = $('unitList').querySelectorAll(`[data-t="${t.id}"] [data-mk=name]`); m[m.length - 1].focus(); }
    else if ('delmember' in d) { t.members.splice(i, 1); touch(t); renderTeams(); }
    else if ('addteam' in d) { draft.teams.push({ id: uid('t'), unitId: u.id, name: `Regu ${draft.teams.filter(x => x.unitId === u.id).length + 1}`, duty: '', helps: u.kind === 'bantuan' ? 'all' : '', members: [{ name: '', role: 'Ketua regu', phone: '' }] }); save(); renderTeams(); }
    else if ('delteam' in d) {
      const n = draft.points.filter(p => p.teamId === t.id).length;
      if (!confirm(`Hapus ${t.name}?${n ? ` ${n} titik regu ini menjadi belum dibagi.` : ''}`)) return;
      draft.teams = draft.teams.filter(x => x !== t); draft.points.forEach(p => { if (p.teamId === t.id) p.teamId = ''; }); save(); renderTeams();
    } else if ('delunit' in d) {
      const n = draft.points.filter(p => p.unitId === u.id).length;
      if (!confirm(`Hapus ${u.name} beserta semua regu${n ? ` dan ${n} titiknya` : ''}?`)) return;
      const gone = new Set(draft.teams.filter(x => x.unitId === u.id).map(x => x.id));
      draft.units = draft.units.filter(x => x !== u); draft.teams = draft.teams.filter(x => !gone.has(x.id)); draft.points = draft.points.filter(p => p.unitId !== u.id);
      draft.points.forEach(p => { if (gone.has(p.teamId)) p.teamId = ''; }); draft.teams.forEach(x => { x.members.forEach(m => { if (m.unitId === u.id) delete m.unitId; }); if (x.helps === u.id) x.helps = ''; }); save(); renderTeams();
    }
  });
  document.querySelectorAll('[data-addunit]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.addunit; draft.units.push({ id: uid('u'), code: '', name: k === 'ulp' ? 'ULP baru' : 'Tim pembantu baru', kind: k, color: A.PALETTE[draft.units.length % A.PALETTE.length], coordinator: { name: '', phone: '' } });
    save(); renderTeams(); $('unitList').lastElementChild.scrollIntoView({ block: 'center' });
  }));

  /* ---------- Titik ---------- */
  let cur = '', map = null, layer = null;
  const P = () => draft.points.find(p => p.id === cur), U = id => draft.units.find(u => u.id === id) || { name: '', code: '', color: '#495057' }, T = id => draft.teams.find(t => t.id === id);
  const tLabel = t => t.unitId ? `${t.name}, ${U(t.unitId).name}` : t.name;
  const pColor = p => p.unitId ? U(p.unitId).color : A.feederColor(draft, p.feeder);
  function nextCode(unitId) {
    const c = U(unitId).code || 'TTK', n = draft.points.map(p => p.code.match(/^(.*)-(\d+)$/)).filter(m => m && m[1] === c).reduce((m, x) => Math.max(m, Number(x[2])), 0);
    return `${c}-${String(n + 1).padStart(2, '0')}`;
  }
  function renderPoints() {
    $('pUnit').innerHTML = opt('', 'Semua ULP', $('pUnit').value) + draft.units.map(u => opt(u.id, u.name, $('pUnit').value)).join('');
    if (!P()) cur = (draft.points[0] || {}).id || '';
    if (!map) {
      map = A.makeMap('map');
      if (map) { layer = L.layerGroup().addTo(map); map.on('click', onMapClick); }
      else $('map').innerHTML = '<p style="padding:20px">Peta tidak dapat dimuat. Koordinat tetap bisa ditempel di kolom isian.</p>';
    } else map.invalidateSize();
    renderList(); renderForm(); renderChecks(); drawMap(true);
  }
  function renderList() {
    const q = norm($('pq').value), un = $('pUnit').value;
    const l = draft.points.filter(p => (!un || A.pointUnits(draft, p).includes(un)) && norm([p.code, p.name, p.feeder, p.section].join(' ')).includes(q));
    $('plist').innerHTML = l.map(p => `<button type="button" data-p="${p.id}" aria-current="${p.id === cur}"><span class="plate" style="--c:${pColor(p)}">${esc(p.code || '?')}</span><span><b>${esc(p.name || 'Tanpa nama')}</b><small>${esc([p.feeder, p.section].filter(Boolean).join(', ') || TYPES[p.type])}</small>${p.coords.length ? '' : '<small class="err-in">Belum ada koordinat</small>'}</span></button>`).join('') || `<p>${draft.points.length ? 'Tidak ada yang cocok.' : 'Belum ada titik. Klik “Tambah titik”, atau unggah dari Excel.'}</p>`;
  }
  function renderForm() {
    const p = P(); $('mapTools').hidden = !p;
    if (!p) { $('pform').innerHTML = '<p class="w4">Pilih atau tambah titik untuk mulai mengisi.</p>'; return; }
    const feeders = [...new Set(draft.points.map(x => x.feeder).filter(Boolean))], sections = [...new Set(draft.points.map(x => x.section).filter(Boolean))];
    const own = draft.teams.filter(t => t.unitId === p.unitId), other = draft.teams.filter(t => t.unitId !== p.unitId);
    $('pform').innerHTML = `
      <label class="f"><span>Kode</span><input data-pk="code" value="${esc(p.code)}" /></label>
      <label class="f w2"><span>Nama titik</span><input data-pk="name" value="${esc(p.name)}" placeholder="Misalnya: Gardu GS-012 Simpang Meriam" /></label>
      <label class="f"><span>Jenis</span><select data-pk="type">${Object.entries(TYPES).map(([k, v]) => opt(k, v, p.type)).join('')}</select></label>
      <label class="f"><span>ULP pelaksana</span><select data-pk="unitId">${opt('', 'Regu campuran', p.unitId)}${draft.units.map(u => opt(u.id, u.name, p.unitId)).join('')}</select></label>
      <label class="f"><span>Regu</span><select data-pk="teamId">${opt('', p.unitId ? 'Semua regu ULP ini' : 'Belum dibagi', p.teamId)}${own.map(t => opt(t.id, t.name, p.teamId)).join('')}${other.length ? `<optgroup label="Regu lain">${other.map(t => opt(t.id, tLabel(t), p.teamId)).join('')}</optgroup>` : ''}</select></label>
      <label class="f"><span>Penyulang</span><input data-pk="feeder" list="feeders" value="${esc(p.feeder)}" /></label>
      <label class="f"><span>Section</span><input data-pk="section" list="sections" value="${esc(p.section)}" /></label>
      <label class="f w2"><span>Tugas, satu per baris</span><textarea rows="4" data-pk="tasks">${esc(p.tasks.join('\n'))}</textarea></label>
      <label class="f w2"><span>Catatan</span><textarea rows="4" data-pk="note" placeholder="Misalnya: akses jalan, kunci gardu">${esc(p.note)}</textarea></label>
      <label class="f w2"><span>Koordinat</span><textarea rows="3" id="coords" placeholder="1.2905, 97.6035">${esc(p.coords.map(A.coordText).join('\n'))}</textarea><small id="coordMsg"></small></label>
      <div class="w2 f"><label class="chk"><input type="checkbox" data-pk="priority"${p.priority ? ' checked' : ''} /> Prioritas</label><div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-dup>Gandakan titik</button><button class="btn sm danger" type="button" data-delpoint>Hapus titik</button></div></div>
      <datalist id="feeders">${feeders.map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist><datalist id="sections">${sections.map(x => `<option value="${esc(x)}"></option>`).join('')}</datalist>`;
    coordMsg(); tools();
  }
  function coordMsg(bad) {
    const p = P(), m = $('coordMsg'); if (!p || !m) return; const out = p.coords.filter(c => !A.inNias(c));
    m.className = bad && bad.length || out.length ? 'err-in' : '';
    m.textContent = bad && bad.length ? (/goo\.gl|me-qr/.test(bad[0]) ? 'Tautan pendek tidak memuat koordinat. Buka tautannya, tekan lama di lokasi, lalu salin angkanya.' : `Tidak terbaca: ${bad[0].slice(0, 60)}`) : out.length ? `${A.coordText(out[0])} berada di luar Pulau Nias. Periksa lagi.` : p.type === 'titik' ? 'Satu koordinat, atau tempel tautan Google Maps.' : 'Satu koordinat per baris, berurutan dari awal sampai akhir jalur.';
  }
  function tools() {
    const p = P(); if (!p) return;
    $('mapTools').innerHTML = p.type === 'titik' ? '<p>Klik peta untuk menempatkan titik. Penanda bisa digeser.</p>' : `<p>Klik peta berurutan mengikuti jalur ${TYPES[p.type].toLowerCase()}. Tiap penanda bisa digeser.</p><button class="btn sm" type="button" data-undo>Hapus penanda terakhir</button>`;
    if (p.coords.length) $('mapTools').insertAdjacentHTML('beforeend', '<button class="btn sm danger" type="button" data-clear>Kosongkan lokasi</button>');
  }
  function drawMap(fit) {
    if (!map) return; layer.clearLayers(); const p = P(); map.getContainer().classList.toggle('draw', !!p);
    draft.points.forEach(o => {
      if (o === p || !o.coords.length) return; const c = pColor(o);
      if (o.coords.length > 1) L.polyline(o.coords, { color: c, weight: 3, opacity: .5, interactive: false }).addTo(layer);
      L.marker(o.coords[0], { title: `${o.code} ${o.name}`, icon: L.divIcon({ className: 'pole dim', iconSize: [0, 0], html: `<div class="pole-in" style="--c:${c}"><span>${esc(o.code)}</span><i></i></div>` }) }).on('click', () => pick(o.id)).addTo(layer);
    });
    if (p) {
      const c = pColor(p); let ln = null;
      if (p.coords.length > 1) ln = L.polyline(p.coords, { color: c, weight: 5, interactive: false }).addTo(layer);
      p.coords.forEach((co, i) => L.marker(co, { draggable: true, zIndexOffset: 1000, icon: L.divIcon({ className: '', iconSize: [26, 26], html: `<div class="vtx" style="--c:${c}">${p.coords.length > 1 ? i + 1 : ''}</div>` }) })
        .on('drag', ev => { const ll = ev.target.getLatLng(); p.coords[i] = r6(ll); if (ln) ln.setLatLngs(p.coords); }).on('dragend', () => coordsChanged()).addTo(layer));
    }
    if (fit) { const pts = p && p.coords.length ? p.coords : draft.points.flatMap(x => x.coords); if (pts.length) map.fitBounds(pts, { padding: [60, 60], maxZoom: 15 }); }
  }
  const r6 = ll => [Math.round(ll.lat * 1e6) / 1e6, Math.round(ll.lng * 1e6) / 1e6];
  function coordsChanged() { const p = P(); $('coords').value = p.coords.map(A.coordText).join('\n'); touch(p); coordMsg(); tools(); drawMap(); renderList(); renderChecks(); }
  function onMapClick(e) { const p = P(); if (!p) { A.toast('Pilih atau tambah titik dulu.'); return; } if (p.type === 'titik') p.coords = [r6(e.latlng)]; else p.coords.push(r6(e.latlng)); coordsChanged(); }
  function pick(id) { cur = id; renderList(); renderForm(); drawMap(true); }
  function renderChecks() {
    const out = [], pts = draft.points, no = pts.filter(p => !p.coords.length), far = pts.filter(p => p.coords.some(c => !A.inNias(c))), nt = pts.filter(p => !p.teamId);
    const dup = pts.filter((p, i) => p.code && pts.findIndex(q => norm(q.code) === norm(p.code)) !== i);
    const idle = draft.teams.filter(t => (!t.unitId || U(t.unitId).kind === 'ulp') && pts.length && !pts.some(p => A.covers(t, p)));
    const names = l => l.slice(0, 8).map(p => p.code || p.name).join(', ') + (l.length > 8 ? ` dan ${l.length - 8} lainnya` : '');
    if (no.length) out.push(`Belum ada koordinat: ${names(no)}.`); if (far.length) out.push(`Koordinat di luar Pulau Nias: ${names(far)}.`);
    if (dup.length) out.push(`Kode dipakai lebih dari sekali: ${names(dup)}.`); if (nt.length) out.push(`Belum dibagi ke regu, jadi tampil untuk semua regu ULP-nya: ${names(nt)}.`);
    if (idle.length) out.push(`Regu tanpa titik: ${idle.map(tLabel).join('; ')}.`);
    $('pointChecks').innerHTML = out.map(x => `<div class="notice warn">${esc(x)}</div>`).join('');
  }
  $('plist').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) pick(b.dataset.p); });
  $('pq').addEventListener('input', renderList); $('pUnit').addEventListener('change', renderList);
  $('addPoint').addEventListener('click', () => {
    const last = P(), mix = A.isMixed(draft) && !(last && last.unitId), un = mix ? '' : $('pUnit').value || (last && last.unitId) || (draft.units[0] || {}).id; if (!un && !mix) { A.toast('Tambahkan ULP dulu di tab Tim.'); return; }
    const p = { id: uid('p'), code: nextCode(un), name: '', unitId: un, teamId: last && last.unitId === un ? last.teamId : '', type: mix ? 'section' : 'titik', feeder: mix && last ? last.feeder : '', section: '', coords: [], priority: false, tasks: [], note: '' };
    draft.points.push(p); $('pq').value = ''; save(); pick(p.id); renderChecks(); $('pform').querySelector('[data-pk=name]').focus();
  });
  $('pform').addEventListener('input', e => {
    const p = P(), k = e.target.dataset.pk; if (!p) return;
    if (e.target.id === 'coords') { const r = A.parseCoords(e.target.value); p.coords = p.type === 'titik' ? r.coords.slice(0, 1) : r.coords; touch(p); coordMsg(r.bad); tools(); drawMap(true); renderList(); renderChecks(); return; }
    if (!k) return;
    if (k === 'tasks') p.tasks = e.target.value.split('\n').map(s => s.trim()).filter(Boolean); else if (k === 'priority') p.priority = e.target.checked;
    else if (k === 'unitId') {
      const auto = p.code === '' || new RegExp(`^${(U(p.unitId).code || 'TTK').replace(/\W/g, '\\$&')}-\\d+$`).test(p.code); p.unitId = e.target.value;
      if (auto) p.code = nextCode(p.unitId); if (p.teamId && (T(p.teamId) || {}).unitId !== p.unitId) p.teamId = ''; renderForm(); drawMap();
    } else if (k === 'type') { p.type = e.target.value; if (p.type === 'titik' && p.coords.length > 1) { if (confirm('Titik koordinat hanya memakai satu lokasi. Simpan lokasi pertama saja?')) p.coords = p.coords.slice(0, 1); else p.type = 'section'; } renderForm(); drawMap(); }
    else p[k] = e.target.value;
    touch(p); renderList(); renderChecks();
  });
  $('pform').addEventListener('click', e => {
    const p = P(); if (e.target.closest('[data-delpoint]')) { if (!confirm(`Hapus titik ${p.code} ${p.name}?`)) return; draft.points = draft.points.filter(x => x !== p); cur = ''; save(); renderPoints(); }
    if (e.target.closest('[data-dup]')) { const c = { ...clone(p), id: uid('p'), code: nextCode(p.unitId), coords: [] }; delete c.ex; draft.points.splice(draft.points.indexOf(p) + 1, 0, c); save(); pick(c.id); renderChecks(); A.toast('Titik digandakan. Isi lokasinya.'); }
  });
  $('mapTools').addEventListener('click', e => { const p = P(); if (e.target.closest('[data-undo]')) p.coords.pop(); else if (e.target.closest('[data-clear]')) p.coords = []; else return; coordsChanged(); });

  /* ---------- Excel ---------- */
  function dl(name, blob) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
  const H = l => l.map(v => ({ v, s: 3 })), R = l => l.map(v => ({ v, s: 4 }));
  function buildXlsx() {
    const tim = [H(['ULP / TIM', 'JENIS', 'REGU', 'NAMA', 'PERAN', 'NO HP', 'MEMBANTU', 'KENDARAAN'])];
    draft.units.forEach(u => {
      const j = u.kind === 'ulp' ? 'ULP' : 'Bantuan'; tim.push(R([u.name, j, '', u.coordinator.name, 'Koordinator', u.coordinator.phone, '']));
      draft.teams.filter(t => t.unitId === u.id).forEach(t => (t.members.length ? t.members : [{}]).forEach(m => tim.push(R([u.name, j, t.name, m.name || '', m.role || '', m.phone || '', t.helps === 'all' ? 'Semua' : t.helps ? U(t.helps).name : '']))));
    });
    draft.teams.filter(t => !t.unitId).forEach(t => t.members.forEach(m => tim.push(R([U(m.unitId).name, 'Campuran', t.name, m.name, m.role || '', m.phone || '', '', t.vehicle || '']))));
    const tt = [H(['KODE', 'NAMA TITIK', 'ULP', 'REGU', 'JENIS', 'PENYULANG', 'SECTION', 'KOORDINAT', 'TUGAS', 'PRIORITAS', 'CATATAN'])];
    draft.points.forEach(p => { const t = T(p.teamId); tt.push(R([p.code, p.name, p.unitId ? U(p.unitId).name : 'Campuran', t ? (t.unitId === p.unitId ? t.name : `${t.name} / ${U(t.unitId).name}`) : '', TYPES[p.type], p.feeder, p.section, p.coords.map(A.coordText).join('; '), p.tasks.join('; '), p.priority ? 'Ya' : '', p.note])); });
    return X.writeWorkbook([{ name: 'Tim', rows: tim, cols: [24, 11, 18, 32, 22, 18, 22, 14], freeze: { x: 0, y: 1 } }, { name: 'Titik', rows: tt, cols: [11, 34, 22, 22, 18, 22, 18, 40, 50, 11, 34], freeze: { x: 0, y: 1 } }]);
  }
  $('dlXlsx').addEventListener('click', () => dl('inspeksi-asiik-tim-dan-titik.xlsx', buildXlsx()));
  function sheetRows(sheets, test) {
    for (const { grid } of sheets) for (const [r, row] of [...grid.entries()].sort((a, b) => a[0] - b[0]).slice(0, 15)) {
      const head = new Map([...row.entries()].map(([c, v]) => [X.clean(v).toUpperCase(), c]));
      if (!test.every(n => head.has(n))) continue;
      return [...grid.keys()].filter(k => k > r).sort((a, b) => a - b).map(k => n => head.has(n) ? String(grid.get(k).get(head.get(n)) ?? '').trim() : '');
    } return null;
  }
  async function readXlsx(file) {
    const sheets = await X.readGrids(file), tr = sheetRows(sheets, ['ULP / TIM', 'NAMA']), pr = sheetRows(sheets, ['NAMA TITIK', 'ULP']), warn = [];
    if (!tr && !pr) throw new Error('Sheet Tim atau Titik tidak ditemukan. Pakai format dari tombol “Unduh Excel”.');
    const d = clone(draft);
    const unit = (name, kind) => { let u = d.units.find(x => norm(x.name) === norm(name)); if (!u) { u = { id: uid('u'), code: name.replace(/^ULP\s+/i, '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(), name, kind: kind || 'ulp', color: A.PALETTE[d.units.length % A.PALETTE.length], coordinator: { name: '', phone: '' } }; d.units.push(u); } return u; };
    if (tr) {
      const old = d.teams; d.teams = []; d.units.forEach(u => u.coordinator = { name: '', phone: '' });
      const isMix = g => /^campur/i.test(g('JENIS')), rows = tr.filter(g => g('ULP / TIM') || (isMix(g) && g('REGU'))); rows.forEach(g => { if (isMix(g)) return; const u = unit(g('ULP / TIM')); u.kind = /bantu/i.test(g('JENIS')) ? 'bantuan' : 'ulp'; });
      rows.forEach(g => {
        if (isMix(g)) {
          const rn = g('REGU') || 'Regu 1'; let t = d.teams.find(x => !x.unitId && norm(x.name) === norm(rn));
          if (!t) { const o = old.find(x => !x.unitId && norm(x.name) === norm(rn)); t = { id: o ? o.id : uid('t'), unitId: '', name: rn, duty: o ? o.duty : '', vehicle: '', helps: '', members: [] }; d.teams.push(t); }
          if (g('KENDARAAN')) t.vehicle = g('KENDARAAN');
          if (g('NAMA')) t.members.push({ name: g('NAMA'), role: g('PERAN'), phone: g('NO HP'), ...(g('ULP / TIM') ? { unitId: unit(g('ULP / TIM')).id } : {}) });
          return;
        }
        const u = unit(g('ULP / TIM')), regu = g('REGU'), m = { name: g('NAMA'), role: g('PERAN'), phone: g('NO HP') };
        if (!regu && /^koordinator/i.test(m.role)) { u.coordinator = { name: m.name, phone: m.phone }; return; }
        const rn = regu || 'Regu 1'; let t = d.teams.find(x => x.unitId === u.id && norm(x.name) === norm(rn));
        if (!t) { const o = old.find(x => x.unitId === u.id && norm(x.name) === norm(rn)); t = { id: o ? o.id : uid('t'), unitId: u.id, name: rn, duty: o ? o.duty : '', helps: '', members: [] }; d.teams.push(t); }
        const h = g('MEMBANTU'); if (h) { if (/^semua/i.test(h)) t.helps = 'all'; else { const hu = d.units.find(x => norm(x.name) === norm(h)); if (hu) t.helps = hu.id; else warn.push(`Kolom MEMBANTU: “${h}” tidak dikenal.`); } }
        if (m.name) t.members.push(m);
      });
    }
    if (pr) {
      const old = d.points; d.points = [];
      pr.filter(g => g('NAMA TITIK') || g('KODE')).forEach(g => {
        const name = g('NAMA TITIK') || g('KODE'), code = g('KODE'), ul = g('ULP'); if (!ul) { warn.push(`${name}: kolom ULP kosong, baris dilewati.`); return; }
        const u = /^campur/i.test(ul) ? { id: '', name: 'regu campuran' } : unit(ul), c = A.parseCoords(g('KOORDINAT')); if (c.bad.length) warn.push(`${code || name}: koordinat “${c.bad[0].slice(0, 40)}” tidak terbaca.`);
        const [rn, ru] = g('REGU').split('/').map(s => s.trim()), t = rn && d.teams.find(x => norm(x.name) === norm(rn) && x.unitId === (ru ? (d.units.find(y => norm(y.name) === norm(ru)) || {}).id : u.id));
        if (rn && !t) warn.push(`${code || name}: regu “${g('REGU')}” tidak ditemukan di ${u.name}.`);
        const jn = norm(g('JENIS')), type = /^sec|^seksi/.test(jn) ? 'section' : /^peny/.test(jn) ? 'penyulang' : jn || c.coords.length < 2 ? 'titik' : 'section';
        const o = code && old.find(x => norm(x.code) === norm(code));
        d.points.push({ id: o ? o.id : uid('p'), code, name, unitId: u.id, teamId: t ? t.id : '', type, feeder: g('PENYULANG'), section: g('SECTION'), coords: type === 'titik' ? c.coords.slice(0, 1) : c.coords, priority: /^(ya|y|x|1|true)/i.test(g('PRIORITAS')), tasks: g('TUGAS').split(/[;\n]+/).map(s => s.trim()).filter(Boolean), note: g('CATATAN') });
      });
      const save0 = draft; draft = d; d.points.forEach(p => { if (!p.code) p.code = nextCode(p.unitId); }); draft = save0;
      const seen = new Set(); d.points.forEach(p => { if (seen.has(p.id)) { p.id = uid('p'); warn.push(`Kode ${p.code} dipakai lebih dari sekali.`); } seen.add(p.id); });
    } else { const ok = new Set(d.teams.map(t => t.id)); let n = 0; d.points.forEach(p => { if (p.teamId && !ok.has(p.teamId)) { p.teamId = ''; n++; } }); if (n) warn.push(`${n} titik kehilangan regu karena regunya tidak ada di Excel.`); }
    return { d: A.normalize(d), warn, tim: !!tr, titik: !!pr };
  }
  $('upXlsx').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const box = $('importBox');
    try {
      const r = await readXlsx(f), n = r.d.teams.reduce((s, t) => s + t.members.length, 0);
      box.innerHTML = `<div class="card"><h3>${esc(f.name)}</h3><p>${r.tim ? `Tim: ${r.d.units.length} unit, ${r.d.teams.length} regu, ${n} petugas. ` : 'Sheet Tim tidak ada, daftar tim tidak berubah. '}${r.titik ? `Titik: ${r.d.points.length}.` : 'Sheet Titik tidak ada, daftar titik tidak berubah.'}</p>${r.warn.map(w => `<div class="notice warn">${esc(w)}</div>`).join('')}<div class="row"><button class="btn dark" type="button" id="useImport">Pakai data ini</button><button class="btn" type="button" id="cancelImport">Batal</button></div></div>`;
      $('useImport').onclick = () => { draft = r.d; cur = ''; saveNow(); box.innerHTML = ''; show(r.titik ? 'points' : 'teams'); A.toast('Data Excel masuk ke draf.'); };
      $('cancelImport').onclick = () => box.innerHTML = '';
    } catch (err) { box.innerHTML = `<div class="notice bad">${esc(err.message)}</div>`; }
  });

  /* ---------- Status ---------- */
  const stOf = p => status[p.id] && STATUS[status[p.id].s] ? status[p.id] : { s: 'belum' };
  function renderStatus() {
    $('statusSub').textContent = DB ? 'Diperbarui langsung dari lapangan.' : 'Firebase belum dihubungkan, jadi yang tampil hanya status dari perangkat ini.';
    $('statusTable').innerHTML = `<table><thead><tr><th>Kode</th><th>Titik</th><th>Regu</th><th>Status</th><th>Temuan</th><th>Catatan</th><th>Pelapor</th><th>Jam</th></tr></thead><tbody>${live.points.map(p => { const s = stOf(p), t = live.teams.find(x => x.id === p.teamId), u = live.units.find(x => x.id === p.unitId); return `<tr><td><b>${esc(p.code)}</b></td><td>${esc(p.name)}</td><td>${esc([t && t.name, u && u.name].filter(Boolean).join(', '))}</td><td><span class="st ${s.s}">${STATUS[s.s].label}</span></td><td>${s.n || ''}</td><td>${esc(s.note || '')}</td><td>${esc(s.by || '')}</td><td>${s.at ? A.fmtClock(s.at) : ''}</td></tr>`; }).join('')}</tbody></table>`;
  }
  $('dlStatus').addEventListener('click', () => {
    const rows = [H(['KODE', 'NAMA TITIK', 'ULP', 'REGU', 'PENYULANG', 'SECTION', 'STATUS', 'TEMUAN', 'CATATAN', 'PELAPOR', 'JAM'])];
    live.points.forEach(p => { const s = stOf(p), t = live.teams.find(x => x.id === p.teamId), u = live.units.find(x => x.id === p.unitId); rows.push(R([p.code, p.name, u ? u.name : '', t ? t.name : '', p.feeder, p.section, STATUS[s.s].label, s.n || 0, s.note || '', s.by || '', s.at ? A.fmtClock(s.at) : ''])); });
    dl(`rekap-inspeksi-asiik-${live.event.date}.xlsx`, X.writeWorkbook([{ name: 'Rekap', rows, cols: [11, 34, 22, 16, 22, 18, 12, 10, 40, 30, 9], freeze: { x: 0, y: 1 } }]));
  });
  $('copyRecap').addEventListener('click', () => {
    const c = (l, k) => l.filter(p => stOf(p).s === k).length, sum = l => l.reduce((s, p) => s + (stOf(p).n || 0), 0), pts = live.points;
    const out = [`*Rekap ${live.event.title}*`, `${A.fmtDate(live.event.date)}, pukul ${A.fmtClock(Date.now())} WIB`, '', `Selesai ${c(pts, 'selesai')} dari ${pts.length} titik, ${sum(pts)} temuan`];
    live.units.forEach(u => { const l = pts.filter(p => p.unitId === u.id); if (l.length) out.push(`• ${u.name}: selesai ${c(l, 'selesai')}/${l.length}, proses ${c(l, 'proses')}, kendala ${c(l, 'kendala')}, temuan ${sum(l)}`); });
    if (A.isMixed(live)) live.teams.filter(t => !t.unitId).forEach(t => { const l = pts.filter(p => p.teamId === t.id); if (l.length) out.push(`• ${t.name}: selesai ${c(l, 'selesai')}/${l.length}, proses ${c(l, 'proses')}, kendala ${c(l, 'kendala')}, temuan ${sum(l)}`); });
    const k = pts.filter(p => stOf(p).s === 'kendala'); if (k.length) out.push('', '*Kendala*', ...k.map(p => `• ${p.code} ${p.name}${stOf(p).note ? `: ${stOf(p).note}` : ''}`));
    A.copyText(out.join('\n'), 'Rekap disalin. Tempel di WhatsApp.');
  });
  $('resetStatus').addEventListener('click', async () => {
    if (!confirm('Kosongkan status semua titik? Laporan yang sudah masuk hilang dan tidak bisa dikembalikan. Unduh Excel dulu bila perlu.')) return;
    try { if (DB) await A.dbAdminWrite(DB, PIN, { 'pub/status': null }); sync.resetLocal(); A.toast('Status dikosongkan.'); } catch (err) { A.toast(dbErr(err)); }
  });

  /* ---------- Terbitkan ---------- */
  const dbErr = err => /40[013]/.test(err.message) ? 'Firebase menolak. Pastikan aturan database sudah ditempel dan di-Publish.' : /404/.test(err.message) ? 'Database tidak ditemukan. Periksa alamatnya.' : 'Tidak dapat menghubungi Firebase. Periksa internet dan alamat database.';
  function renderPublish() {
    const d = dirty(), s = $('pubState'); s.className = 'notice' + (d ? ' warn' : ''); s.textContent = d ? 'Ada perubahan di draf yang belum diterbitkan.' : 'Draf sama dengan yang sedang tayang.';
    const rules = A.firebaseRules(PIN);
    $('pubOnline').innerHTML = DB ? `<h3>Firebase terhubung</h3><p>${esc(DB)}</p><p>Tombol <b>Terbitkan</b> di atas langsung mengubah halaman semua orang, tanpa mengunggah file.</p><div class="row"><button class="btn dark" type="button" data-pub>Terbitkan</button><button class="btn" type="button" data-test>Uji sambungan</button></div><p data-out></p><details><summary>Aturan database</summary><p>Tempel ulang di Firebase jika penerbitan ditolak.</p><pre>${esc(rules)}</pre><button class="btn sm" type="button" data-rules>Salin aturan</button></details>`
      : `<h3>Hubungkan Firebase untuk status bersama</h3><p>Cukup sekali, sekitar 5 menit, gratis. Memakai akun Google Anda.</p><ol class="steps">
        <li>Buka <a href="https://console.firebase.google.com/" target="_blank" rel="noopener">console.firebase.google.com</a>, masuk, lalu buat project baru. Google Analytics tidak diperlukan.</li>
        <li>Di menu project, buka <b>Realtime Database</b> (bukan Firestore), klik <b>Create Database</b>, pilih lokasi <b>Singapore</b>, lalu <b>locked mode</b>.</li>
        <li>Buka tab <b>Rules</b>, hapus isinya, tempel aturan ini, lalu klik <b>Publish</b>. <button class="btn sm" type="button" data-rules>Salin aturan</button></li>
        <li>Buka tab <b>Data</b>, salin alamat database (diawali https://), lalu tempel di sini dan uji.</li></ol>
        <div class="r"><input id="dbUrl" placeholder="https://nama-project-default-rtdb.asia-southeast1.firebasedatabase.app" aria-label="Alamat database" /><button class="btn" type="button" data-test>Uji sambungan</button></div><p data-out></p>
        <div class="row"><button class="btn dark" type="button" data-config disabled>Unduh config.js</button><span>Ganti file config.js di hosting, lalu buka lagi halaman admin ini.</span></div>`;
  }
  $('pubOnline').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, out = $('pubOnline').querySelector('[data-out]');
    if ('rules' in d) A.copyText(A.firebaseRules(PIN), 'Aturan disalin. Tempel di tab Rules.');
    if ('pub' in d) publish();
    if ('config' in d) dl('config.js', new Blob([`/* Alamat Firebase Realtime Database untuk status bersama. */\nwindow.ASIIK_CONFIG = {\n  databaseURL: ${JSON.stringify(A.cleanDb($('dbUrl').value))}\n};\n`], { type: 'text/javascript' }));
    if ('test' in d) {
      const url = DB || A.cleanDb($('dbUrl').value); if (!/^https?:\/\/[^/\s]+/.test(url)) { out.className = 'err-in'; out.textContent = 'Isi alamat yang diawali https://.'; return; }
      b.disabled = true; out.className = ''; out.textContent = 'Menguji…';
      // Uji baca, lalu uji tulis lewat gerbang kode tanpa mengubah data publik.
      try { await A.dbFetch(url); await A.dbAdminWrite(url, PIN, {}); out.textContent = DB ? 'Berhasil. Baca dan tulis berjalan.' : 'Berhasil. Sekarang unduh config.js.'; const c = $('pubOnline').querySelector('[data-config]'); if (c) c.disabled = false; }
      catch (err) { out.className = 'err-in'; out.textContent = dbErr(err); } b.disabled = false;
    }
  });
  $('pubOnline').addEventListener('input', e => { if (e.target.id === 'dbUrl') $('pubOnline').querySelector('[data-config]').disabled = true; });
  const outData = () => ({ ...A.normalize(draft), updated: Date.now() });
  async function publish() {
    if (!DB) { show('publish'); A.toast('Hubungkan Firebase sekali dulu, atau unduh data.js.'); return; }
    if (!dirty()) { A.toast('Tidak ada perubahan baru.'); return; }
    const b = $('publish'); b.disabled = true; b.textContent = 'Menerbitkan…';
    try {
      const pub = await A.dbFetch(DB), remote = pub.config && pub.config.json ? A.normalize(JSON.parse(pub.config.json)) : null;
      if (remote && remote.updated > base && !confirm('Admin lain sudah menerbitkan perubahan sejak draf ini dibuat. Timpa dengan draf Anda?')) return;
      const d = outData(); await A.dbAdminWrite(DB, PIN, { 'pub/config': { json: JSON.stringify(d), updated: d.updated } });
      live = A.normalize(d); base = d.updated; saveNow(); A.toast('Diterbitkan. Halaman semua orang sudah diperbarui.');
    } catch (err) { A.toast(dbErr(err)); }
    finally { b.disabled = false; b.textContent = 'Terbitkan'; if (!document.querySelector('[data-panel=publish]').hidden) renderPublish(); }
  }
  $('publish').addEventListener('click', publish);
  $('dlData').addEventListener('click', () => { dl('data.js', new Blob([`/* Data kegiatan. Perbarui lewat admin.html. */\nwindow.ASIIK_DATA = ${JSON.stringify(outData(), null, 1)};\n`], { type: 'text/javascript' })); A.toast('data.js diunduh. Ganti file lama di hosting.'); });
  $('dlJson').addEventListener('click', () => dl('cadangan-inspeksi-asiik.json', new Blob([JSON.stringify(A.normalize(draft), null, 1)], { type: 'application/json' })));
  $('upJson').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.units) || !d.event) throw 0; draft = A.normalize(d); cur = ''; saveNow(); renderPublish(); A.toast('Cadangan dimuat ke draf.'); } catch (err) { A.toast('File cadangan tidak dikenali.'); }
  });
  $('dropDraft').addEventListener('click', () => { if (!confirm('Buang semua perubahan dan kembali ke data yang tayang?')) return; draft = clone(live); base = live.updated; cur = ''; saveNow(); renderPublish(); A.toast('Draf dikembalikan ke data yang tayang.'); });

  /* ---------- Mulai ---------- */
  function start() {
    $('gate').hidden = true; $('app').hidden = false;
    const saved = store.get(DRAFT);
    // Draf dari sebelum data.js ini dipasang tidak boleh menimpa data baru; simpan sebagai cadangan.
    const stale = saved && saved.data && (saved.base || 0) < live.updated;
    if (stale) store.set('asiikDraftLama', saved);
    draft = saved && saved.data && !stale ? A.normalize(saved.data) : clone(live); base = saved && !stale ? saved.base || 0 : live.updated;
    sync = A.createSync({
      db: DB,
      onStatus: s => { status = s; if (!document.querySelector('[data-panel=status]').hidden) renderStatus(); },
      onConfig: d => {
        if (d.updated <= live.updated) return; const was = dirty(); live = d;
        if (!was) { draft = clone(d); base = d.updated; cur = ''; saveNow(); show(sessionStorage.getItem('asiikTab') || 'event'); }
        else { saveNow(); if (d.updated > base) A.toast('Data yang tayang lebih baru daripada draf ini. Periksa sebelum menerbitkan.'); }
      }
    });
    saveNow(); show(sessionStorage.getItem('asiikTab') || 'event'); sync.start();
  }
  addEventListener('beforeunload', () => { if (draft) store.set(DRAFT, { base, data: draft }); });
  (async () => { const p = sessionStorage.getItem('asiikAdmin'); if (p) { try { if (await okPin(p)) { PIN = p; start(); return; } } catch (e) { } } $('pin').focus(); })();
})();
