/* Ilustrasi tim di halaman depan: 2 petugas yantek (a dan b), 1 pegawai PLN, 1 petugas K3.
   Tiap petugas punya wajah, warna kulit, dan postur sendiri yang tetap sama di semua pose.
   data-mode pada elemen .crew: "tim" (pose berganti satu per satu), "solo" (satu petugas bergantian), "diam" (pose acak tiap halaman dibuka). */
(() => {
  const el = document.querySelector('.crew');
  if (!el) return;
  const JEDA = 3500; // milidetik antar pergantian
  // Pose per posisi dipilih agar tangan tidak menutupi wajah rekan di sebelahnya. "<" = gambar dicerminkan.
  // "siaga" berwajah bulat, jadi hanya untuk pegawai PLN.
  const TIM = [
    { role: 'yantek-a', poses: ['ramah', 'siap', 'ceria', 'tegas'] },
    { role: 'pln', poses: ['siaga', 'bangga', 'ceria', 'tegas'] },
    { role: 'k3', poses: ['tegas', 'ceria', 'bangga'] },
    { role: 'yantek-b', poses: ['ramah2', 'ramah<', 'bangga', 'ceria'] }
  ];
  const SOLO = ['yantek-a', 'pln', 'yantek-b', 'k3'];
  const SEMUA = ['ramah', 'siap', 'bangga', 'ceria', 'ramah2', 'tegas'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const sempit = matchMedia('(max-width: 1300px)'); // tangan terentang tidak muat di tepi layar sempit
  const poses = i => TIM[i].poses.filter(p => p !== 'ramah2' || !sempit.matches);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const base = p => p.replace('<', '');
  let slots = [], turn = 0, timer = 0, visible = true, gen = 0;

  async function show(slot, role, pose) {
    const mine = gen, img = new Image();
    img.alt = ''; img.width = 560; img.height = 712; img.draggable = false;
    img.src = `assets/tim/${role}-${base(pose)}.webp?v=6`;
    if (pose.endsWith('<')) img.className = 'flip';
    slot.pose = pose; slot.role = role;
    try { await img.decode(); } catch { return; } // gambar gagal dimuat: pose lama tetap tampil
    if (mine !== gen || slot.pose !== pose) return;
    const old = [...slot.el.children];
    slot.el.append(img);
    if (!old.length || calm.matches) { old.forEach(o => o.remove()); return; }
    img.classList.add('in');
    old.forEach(o => { o.classList.add('out'); setTimeout(() => o.remove(), 450); });
  }

  function change(i) {
    const slot = slots[i];
    if (el.dataset.mode === 'solo') {
      const role = SOLO[++turn % SOLO.length];
      return show(slot, role, pick(SEMUA.filter(p => p !== base(slot.pose))));
    }
    const used = slots.map(s => base(s.pose));
    const free = poses(i).filter(p => !used.includes(base(p)));
    if (free.length) show(slot, slot.role, pick(free));
  }

  function tick() {
    if (el.dataset.mode === 'solo') return change(0);
    change([0, 2, 1, 3][turn++ % 4]);
  }
  function run() {
    clearInterval(timer);
    if (visible && !document.hidden && !calm.matches && el.dataset.mode !== 'diam') timer = setInterval(tick, JEDA);
  }
  function start(mode) {
    el.dataset.mode = mode; gen++; turn = 0; el.replaceChildren();
    const n = mode === 'solo' ? 1 : TIM.length;
    slots = Array.from({ length: n }, (_, i) => {
      const box = document.createElement('div');
      box.className = 'crew-p';
      box.addEventListener('click', () => { change(i); run(); });
      el.append(box);
      return { el: box, pose: '', role: '' };
    });
    const used = [];
    slots.forEach((slot, i) => {
      const pose = mode === 'solo' ? 'siap' : mode === 'diam' ? pick(poses(i).filter(p => !used.includes(base(p)))) : poses(i).find(p => !used.includes(base(p)));
      used.push(base(pose));
      show(slot, mode === 'solo' ? SOLO[0] : TIM[i].role, pose);
    });
    run();
  }

  if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; run(); }).observe(el);
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  window.AsiikTim = { start };
  start(el.dataset.mode || 'tim');
})();