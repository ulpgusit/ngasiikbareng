/* Fungsi bersama halaman depan dan admin: data, koordinat, status real-time. */
(() => {
  'use strict';
  const TZ = 'Asia/Jakarta';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s ?? '').toLocaleLowerCase('id-ID').replace(/\s+/g, ' ').trim();
  const uid = p => p + Math.random().toString(36).slice(2, 9);
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };

  /* ---------- Ikon ---------- */
  const line = d => `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
  const ICONS = {
    search: line('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    pin: line('<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>'),
    users: line('<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 20c.6-3.600 3.200-5.500 6.500-5.500s5.900 1.900 6.500 5.500M16 5.200a3.400 3.400 0 0 1 0 6.600M18 14.800c2 .7 3.200 2.500 3.500 5.200"/>'),
    user: line('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>'),
    list: line('<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>'),
    route: line('<circle cx="6" cy="18.500" r="2.500"/><circle cx="18" cy="5.500" r="2.500"/><path d="M8.500 18.500H15a3.250 3.250 0 0 0 0-6.500H9a3.250 3.250 0 0 1 0-6.500h6.500"/>'),
    copy: line('<rect x="8" y="8" width="12.500" height="12.500" rx="2.500"/><path d="M16 8V5.500a2 2 0 0 0-2-2H5.500a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2H8"/>'),
    share: line('<path d="M12 3v12M7.500 7.500 12 3l4.500 4.500"/><path d="M5 12.500V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.500"/>'),
    print: line('<path d="M7 8V3.500h10V8M7 17H4.500A1.500 1.500 0 0 1 3 15.500v-6A1.500 1.500 0 0 1 4.500 8h15A1.500 1.500 0 0 1 21 9.500v6a1.500 1.500 0 0 1-1.500 1.500H17"/><path d="M7 13.500h10v7H7z"/>'),
    gps: line('<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3"/><circle cx="12" cy="12" r="1.500"/>'),
    lock: line('<rect x="4.500" y="10.500" width="15" height="10" rx="2.500"/><path d="M8 10.500v-3a4 4 0 0 1 8 0v3"/>'),
    close: line('<path d="M6 6l12 12M18 6 6 18"/>'),
    check: line('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
    alert: line('<path d="M12 4 2.800 20h18.400Z"/><path d="M12 10v4.500M12 17.300v.01"/>'),
    play: '<path d="M7 4.500v15l12-7.500Z" fill="currentColor"/>',
    phone: line('<path d="M5 3.500h3.500l1.800 4.500L8 9.400a11 11 0 0 0 6.600 6.600l1.400-2.300 4.500 1.800V19a2 2 0 0 1-2 2A16.500 16.500 0 0 1 3 5.500a2 2 0 0 1 2-2Z"/>'),
    wa: '<path fill="currentColor" d="M12 2.200A9.800 9.800 0 0 0 3.600 17l-1.300 4.800 4.900-1.300A9.800 9.800 0 1 0 12 2.200Zm0 17.800a8 8 0 0 1-4.100-1.100l-.3-.2-2.900.8.8-2.800-.2-.3A8 8 0 1 1 12 20Zm4.400-6c-.2-.1-1.400-.7-1.700-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.600 6.600 0 0 1-3.300-2.900c-.2-.4.2-.4.7-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.800 2.800 0 0 0-.9 2.100 4.900 4.900 0 0 0 1 2.600 11.200 11.200 0 0 0 4.300 3.800c1.600.7 2.200.7 3 .6a2.600 2.600 0 0 0 1.700-1.200 2.100 2.100 0 0 0 .2-1.200c-.1-.1-.3-.2-.5-.3Z"/>'
  };
  const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const hydrateIcons = root => (root || document).querySelectorAll('[data-icon]').forEach(el => { el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)); el.removeAttribute('data-icon'); });

  /* ---------- Status ---------- */
  const STATUS = {
    belum: { label: 'Belum', long: 'Belum dikerjakan' },
    proses: { label: 'Proses', long: 'Sedang dikerjakan' },
    selesai: { label: 'Selesai', long: 'Selesai' },
    kendala: { label: 'Kendala', long: 'Ada kendala' }
  };
  const TYPES = { titik: 'Titik koordinat', section: 'Section', penyulang: 'Penyulang' };

  /* ---------- Waktu (WIB) ---------- */
  const fmtDate = (iso, o) => { const d = new Date(`${iso}T12:00:00+07:00`); return isNaN(d) ? '' : new Intl.DateTimeFormat('id-ID', { timeZone: TZ, ...(o || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }).format(d); };
  const fmtClock = ms => new Intl.DateTimeFormat('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms)).replace(':', '.');
  const hm = s => String(s || '').replace(':', '.');

  /* ---------- Koordinat ---------- */
  const okLat = v => v >= -90 && v <= 90;
  function onePair(t) {
    t = String(t).trim(); if (!t) return null;
    if (/^https?:/i.test(t)) { try { t = decodeURIComponent(t); } catch (e) { } }
    let m = t.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) || t.match(/[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/) || t.match(/\/(?:place|search|dir)\/+(-?\d+(?:\.\d+)?),[\s+]*(-?\d+(?:\.\d+)?)/) || t.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    if (!m && !/^https?:/i.test(t)) {
      m = t.match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*(?:°?\s*N)?\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*(?:°?\s*E)?\s*\)?$/i);
      if (!m) { const c = t.match(/^(-?\d+),(\d+)\s*[,;\s]\s*(-?\d+),(\d+)$/); if (c) m = [0, `${c[1]}.${c[2]}`, `${c[3]}.${c[4]}`]; } // koma desimal
    }
    if (!m) return null;
    let a = Number(m[1]), b = Number(m[2]);
    if (!okLat(a) && okLat(b)) [a, b] = [b, a];
    if (!okLat(a) || Math.abs(b) > 180) return null;
    return [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6];
  }
  /* "lat, lng" satu titik; beberapa titik dipisah baris baru, ";" atau "|". Hasil: {coords, bad} */
  function parseCoords(text) {
    const coords = [], bad = [];
    String(text ?? '').split(/[\n;|]+/).map(s => s.trim()).filter(Boolean).forEach(s => { const p = onePair(s); p ? coords.push(p) : bad.push(s); });
    return { coords, bad };
  }
  const coordText = p => `${p[0]}, ${p[1]}`;
  const inNias = p => p[0] > 0.4 && p[0] < 1.65 && p[1] > 96.9 && p[1] < 98.2;
  const mapsUrl = p => `https://www.google.com/maps/dir/?api=1&destination=${p[0]},${p[1]}`;
  function distance(a, b) {
    const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(x));
  }
  const fmtDist = m => m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;

  /* ---------- Data ---------- */
  const arr = v => Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [];
  const str = v => String(v ?? '');
  const cid = (v, p) => { const s = str(v).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24); return s || uid(p); };
  const ex = (o, src) => { if (src.ex) o.ex = true; return o; };
  const PALETTE = ['#0b7285', '#c2410c', '#6741d9', '#a61e4d', '#2b6a30', '#8a5a00', '#495057'];
  function normalize(d) {
    d = d && typeof d === 'object' ? d : {};
    const e = d.event || {};
    const person = p => ({ name: str(p && p.name).trim(), role: str(p && p.role).trim(), phone: str(p && p.phone).trim() });
    const units = arr(d.units).map((u, i) => ex({ id: cid(u.id, 'u'), code: str(u.code).toUpperCase().slice(0, 6), name: str(u.name), kind: u.kind === 'bantuan' ? 'bantuan' : 'ulp', color: /^#[0-9a-f]{6}$/i.test(u.color) ? u.color : PALETTE[i % PALETTE.length], coordinator: { name: str(u.coordinator && u.coordinator.name), phone: str(u.coordinator && u.coordinator.phone) } }, u));
    const uids = new Set(units.map(u => u.id));
    // unitId kosong = regu campuran: asal unit dicatat pada tiap anggota.
    const member = m => ({ ...person(m), ...(m && uids.has(m.unitId) ? { unitId: m.unitId } : {}) });
    const teams = arr(d.teams).filter(t => !t.unitId || uids.has(t.unitId)).map(t => ex({ id: cid(t.id, 't'), unitId: t.unitId || '', name: str(t.name), duty: str(t.duty), vehicle: str(t.vehicle), helps: t.helps === 'all' || uids.has(t.helps) ? t.helps : '', members: arr(t.members).map(member) }, t));
    const tids = new Set(teams.map(t => t.id));
    const points = arr(d.points).map(p => ex({
      id: cid(p.id, 'p'), code: str(p.code), name: str(p.name), unitId: uids.has(p.unitId) ? p.unitId : '', teamId: tids.has(p.teamId) ? p.teamId : '',
      type: TYPES[p.type] ? p.type : 'titik', feeder: str(p.feeder), section: str(p.section),
      coords: arr(p.coords).filter(c => Array.isArray(c) && c.length === 2 && c.every(Number.isFinite)),
      priority: !!p.priority, tasks: arr(p.tasks).map(str).filter(Boolean), note: str(p.note)
    }, p));
    return {
      version: 1, updated: Number(d.updated) || 0,
      event: { title: str(e.title) || 'Inspeksi Asiik Gabungan', organizer: str(e.organizer), host: str(e.host), date: /^\d{4}-\d\d-\d\d$/.test(e.date) ? e.date : '2026-12-23', start: str(e.start) || '08:00', end: str(e.end) || '16:00', muster: str(e.muster), musterCoord: str(e.musterCoord), notes: str(e.notes) },
      leaders: arr(d.leaders).map(person),
      agenda: arr(d.agenda).map(a => ex({ time: str(a.time), text: str(a.text) }, a)),
      prep: arr(d.prep).map(a => ex({ text: str(a.text) }, a)),
      units, teams, points
    };
  }
  const isEx = n => /^contoh /i.test(n);
  const isSample = d => [d.teams, d.points, d.agenda, d.prep].some(l => l.some(x => x.ex)) || d.points.some(p => isEx(p.name)) || d.teams.some(t => t.members.some(m => isEx(m.name))) || d.units.some(u => isEx(u.coordinator.name));

  const isMixed = d => d.teams.some(t => !t.unitId);
  /* Unit yang terlibat pada satu titik: ULP pelaksananya, atau unit asal anggota regu campurannya. */
  const pointUnits = (d, p) => { const t = d.teams.find(x => x.id === p.teamId); return t && !t.unitId ? [...new Set(t.members.map(m => m.unitId).filter(Boolean))] : p.unitId ? [p.unitId] : []; };
  const feederColor = (d, f) => PALETTE[Math.max(0, [...new Set(d.points.map(p => p.feeder))].indexOf(f)) % PALETTE.length];

  /* Semua peserta + titik yang menjadi tanggung jawabnya */
  function buildPeople(d) {
    const out = [], U = new Map(d.units.map(u => [u.id, u]));
    const add = (key, name, role, unit, team, phone, scope) => { if (name) out.push({ key, name, role, unit, team, phone, points: d.points.filter(scope) }); };
    d.leaders.forEach(l => add(`l|${norm(l.name)}`, l.name, l.role, null, null, l.phone, () => true));
    d.units.forEach(u => {
      const teams = d.teams.filter(t => t.unitId === u.id);
      add(`k|${u.id}|${norm(u.coordinator.name)}`, u.coordinator.name, `Koordinator ${u.name}`, u, null, u.coordinator.phone, p => pointUnits(d, p).includes(u.id) || teams.some(t => covers(t, p)));
      teams.forEach(t => t.members.forEach(m => add(`t|${t.id}|${norm(m.name)}`, m.name, m.role || 'Anggota', U.get(u.id), t, m.phone, p => covers(t, p))));
    });
    d.teams.filter(t => !t.unitId).forEach(t => t.members.forEach(m => add(`t|${t.id}|${norm(m.name)}`, m.name, m.role, U.get(m.unitId) || null, t, m.phone, p => covers(t, p))));
    return out;
  }
  /* Regu mengerjakan titik jika ditunjuk, jika titik belum dibagi ke regu mana pun di ULP-nya, atau jika regu itu membantu ULP tersebut. */
  const covers = (t, p) => p.teamId === t.id || (!p.teamId && p.unitId === t.unitId) || t.helps === 'all' || (!!t.helps && t.helps === p.unitId);
  const isHelping = (t, p) => p.teamId !== t.id && p.unitId !== t.unitId;

  /* ---------- Kontak ---------- */
  const normPhone = v => { let p = str(v).replace(/\D/g, ''); if (p.startsWith('0')) p = '62' + p.slice(1); else if (p.startsWith('8')) p = '62' + p; return p; };
  const validPhone = v => /^62\d{8,13}$/.test(normPhone(v));
  const waUrl = (phone, text) => validPhone(phone) ? `https://wa.me/${normPhone(phone)}${text ? '?text=' + encodeURIComponent(text) : ''}` : '';

  /* ---------- Toast & salin ---------- */
  let toastT;
  function toast(m) { const t = $('toast'); if (!t) return; t.textContent = m; try { t.hidePopover(); t.showPopover(); } catch (e) { } // lapisan teratas, di atas dialog
 t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3400); }
  async function copyText(text, msg) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(ta); ta.select(); try { document.execCommand('copy'); } catch (_) { } ta.remove(); }
    toast(msg || 'Teks disalin.');
  }

  /* ---------- Sinkronisasi (Firebase Realtime Database lewat REST) ----------
     Data publik ada di /pub: { config: {json, updated}, status: {<idTitik>: {s, by, at, n, note}} }.
     Status yang gagal terkirim karena sinyal disimpan di antrean lalu dikirim ulang. */
  const cleanDb = u => str(u).trim().replace(/\/+$/, '');
  function createSync({ db, localKey = 'asiikStatusLokal', onConfig = () => { }, onStatus = () => { }, onState = () => { }, onReject = () => { } }) {
    db = cleanDb(db);
    const QUEUE = 'asiikAntrean', CACHE = 'asiikCacheStatus';
    let pub = { status: db ? store.get(CACHE, {}) : store.get(localKey, {}) };
    let queue = db ? store.get(QUEUE, {}) : {}, state = '', es = null, retryT, flushing = false, lastCfg = null, loaded = false;
    const setState = s => { if (s !== state) { state = s; onState(s, Object.keys(queue).length); } };
    const view = () => ({ ...(pub.status || {}), ...queue });
    const emit = () => { onStatus(view()); onState(state, Object.keys(queue).length); };
    function received() {
      loaded = true; if (!pub || typeof pub !== 'object') pub = {};
      store.set(CACHE, pub.status || {});
      const c = pub.config;
      if (c && c.json && c.json !== lastCfg) { lastCfg = c.json; try { const d = normalize(JSON.parse(c.json)); store.set('asiikCacheData', d); onConfig(d); } catch (e) { } }
      emit(); flush();
    }
    function applyPath(path, data) {
      const parts = path.split('/').filter(Boolean);
      if (!parts.length) { pub = data || {}; return; }
      let o = pub;
      parts.slice(0, -1).forEach(k => { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
      const last = parts[parts.length - 1];
      if (data === null) delete o[last]; else o[last] = data;
    }
    function connect() {
      if (!db || es) return;
      clearTimeout(retryT); if (!loaded) setState('menyambung');
      try { es = new EventSource(`${db}/pub.json`); } catch (e) { es = null; setState('terputus'); return; }
      const cur = es;
      const on = (name, fn) => cur.addEventListener(name, ev => { if (cur === es) fn(ev); });
      on('open', () => { if (loaded) setState('tersambung'); });
      on('put', ev => { const m = JSON.parse(ev.data); applyPath(m.path, m.data); setState('tersambung'); received(); });
      on('patch', ev => { const m = JSON.parse(ev.data); Object.entries(m.data || {}).forEach(([k, v]) => applyPath(`${m.path}/${k}`, v)); setState('tersambung'); received(); });
      on('cancel', () => { disconnect(); setState('ditolak'); });
      on('error', () => { setState('terputus'); if (cur.readyState === 2) { es = null; retryT = setTimeout(connect, 15000); } });
    }
    function disconnect() { clearTimeout(retryT); if (es) { es.close(); es = null; } }
    async function flush() {
      if (!db || flushing) return; flushing = true;
      for (const id of Object.keys(queue)) {
        const v = queue[id], server = (pub.status || {})[id];
        if (server && server.at > v.at) { delete queue[id]; continue; }
        try {
          const r = await fetch(`${db}/pub/status/${encodeURIComponent(id)}.json`, { method: 'PUT', body: JSON.stringify(v) });
          if (r.ok) { (pub.status = pub.status || {})[id] = v; if (queue[id] === v) delete queue[id]; }
          else if (r.status >= 400 && r.status < 500 && r.status !== 429) { if (queue[id] === v) delete queue[id]; onReject(r.status); }
          else break;
        } catch (e) { break; }
      }
      store.set(QUEUE, queue); flushing = false; emit();
    }
    if (db) {
      setInterval(() => { if (Object.keys(queue).length) flush(); }, 15000);
      addEventListener('online', () => { disconnect(); connect(); flush(); });
      addEventListener('offline', () => setState('terputus'));
      document.addEventListener('visibilitychange', () => { if (document.hidden) disconnect(); else connect(); });
    }
    return {
      db, start() { if (db) connect(); else { setState('lokal'); } emit(); },
      status: view, state: () => state, pending: id => !!queue[id],
      set(id, v) {
        const val = { s: v.s, by: str(v.by).slice(0, 80), at: Date.now() };
        if (v.n) val.n = Math.min(999, Math.max(0, Math.round(v.n))); if (v.note) val.note = str(v.note).slice(0, 300);
        if (db) { queue[id] = val; store.set(QUEUE, queue); emit(); flush(); }
        else { pub.status = { ...pub.status, [id]: val }; store.set(localKey, pub.status); emit(); }
      },
      resetLocal() { pub.status = {}; queue = {}; store.del(QUEUE); store.set(db ? CACHE : localKey, {}); emit(); }
    };
  }
  async function dbFetch(url) { const r = await fetch(`${cleanDb(url)}/pub.json`, { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); return (await r.json()) || {}; }
  /* Tulis sebagai admin: PIN diperiksa oleh aturan Firebase lewat simpul /gate dalam permintaan yang sama. */
  async function dbAdminWrite(url, pin, changes) {
    const now = { '.sv': 'timestamp' };
    const r = await fetch(`${cleanDb(url)}/.json?print=silent`, { method: 'PATCH', body: JSON.stringify({ gate: { pin, at: now }, ...changes }) });
    if (!r.ok) throw new Error(String(r.status));
  }
  function firebaseRules(pin) {
    const gate = "newData.parent().parent().child('gate/at').val() === now";
    return JSON.stringify({ rules: {
      '.read': false, '.write': false,
      gate: { '.write': `newData.child('pin').val() === '${pin}' && newData.child('at').val() === now` },
      pub: {
        '.read': true,
        config: { '.write': gate, '.validate': "newData.child('json').isString() && newData.child('json').val().length < 500000" },
        status: {
          '.write': gate,
          $id: {
            '.write': 'newData.exists()',
            '.validate': "$id.length <= 24 && newData.hasChildren(['s','by','at'])",
            s: { '.validate': "newData.val() === 'belum' || newData.val() === 'proses' || newData.val() === 'selesai' || newData.val() === 'kendala'" },
            by: { '.validate': 'newData.isString() && newData.val().length <= 80' },
            at: { '.validate': 'newData.isNumber()' },
            n: { '.validate': 'newData.isNumber() && newData.val() >= 0 && newData.val() <= 999' },
            note: { '.validate': 'newData.isString() && newData.val().length <= 300' },
            $other: { '.validate': false }
          }
        }
      }
    } }, null, 2);
  }

  /* ---------- Peta ---------- */
  function makeMap(el, opts) {
    if (!window.L) return null;
    const m = L.map(el, { scrollWheelZoom: false, zoomSnap: .5, ...opts }).setView([1.27, 97.6], 12);
    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 17, attribution: 'Citra &copy; Esri, Maxar' });
    L.control.layers({ 'Peta jalan': osm, 'Citra satelit': sat }, null, { position: 'topright' }).addTo(m);
    m.on('click focus', () => m.scrollWheelZoom.enable()); m.on('mouseout', () => m.scrollWheelZoom.disable());
    return m;
  }

  window.Asiik = { TZ, $, esc, norm, uid, store, icon, hydrateIcons, STATUS, TYPES, PALETTE, fmtDate, fmtClock, hm, parseCoords, coordText, inNias, mapsUrl, distance, fmtDist, normalize, isMixed, pointUnits, feederColor, isSample, isEx, buildPeople, covers, isHelping, normPhone, validPhone, waUrl, toast, copyText, cleanDb, createSync, dbFetch, dbAdminWrite, firebaseRules, makeMap };
})();
