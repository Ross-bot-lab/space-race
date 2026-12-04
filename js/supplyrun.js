// supplyrun.js: the SUPPLY RUN mini game (played at the Supply Depot).
// Drive the supply truck around the map with the arrow keys (or WASD).
// Drive over crates to pick them up. The truck only holds 5, so drive back
// to the depot to unload, then go out again. Golden crates are worth 3!
// Anything still in the truck when time runs out doesn't count.

const SupplyRun = (function () {
  const TIME_LIMIT = 30;
  const CAPACITY = 5;
  const BASE_SPEED = 42;              // canvas pixels per second
  const DEPOT = { x: 66, y: 50, w: 28, h: 20 };
  const KINDS = {
    metal:       { color: '#a8aec8', dark: '#5c6684' },
    fuel:        { color: '#ff8c42', dark: '#a04a1a' },
    electronics: { color: '#3ddc84', dark: '#1f5c3d' },
    gold:        { color: '#ffd166', dark: '#b8860b' },
  };

  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let running = false, time = 0, options = {}, speed = BASE_SPEED;
  let truck = { x: 80, y: 74, dir: 'down' };
  let crates = [], trees = [], cargo = [], banked = { metal: 0, fuel: 0, electronics: 0 };
  let spawnTimer = 0, popups = [];
  const held = { up: false, down: false, left: false, right: false };

  // ---------- Controls ----------
  const KEYMAP = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
                   ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  document.addEventListener('keydown', (e) => {
    if (!running || !KEYMAP[e.key]) return;
    held[KEYMAP[e.key]] = true;
    e.preventDefault();
  });
  document.addEventListener('keyup', (e) => { if (KEYMAP[e.key]) held[KEYMAP[e.key]] = false; });
  document.querySelectorAll('#driveControls button').forEach((btn) => {
    const dir = btn.dataset.dir;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); held[dir] = true; });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, () => { held[dir] = false; });
  });

  // ---------- Making the map ----------
  function overlaps(a, b, pad = 0) {
    return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
  }
  function freeSpot(w, h) {
    for (let tries = 0; tries < 100; tries++) {
      const r = { x: 6 + Math.random() * (W - 12 - w), y: 6 + Math.random() * (H - 12 - h), w, h };
      if (overlaps(r, DEPOT, 6)) continue;
      if (overlaps(r, { x: 70, y: 66, w: 20, h: 20 }, 2)) continue;   // keep the truck's starting spot clear
      if (trees.some((t) => overlaps(r, t, 3))) continue;
      if (crates.some((c) => overlaps(r, c, 3))) continue;
      return r;
    }
    return null;
  }
  function makeMap() {
    trees = []; crates = [];
    for (let i = 0; i < 9; i++) { const t = freeSpot(8, 8); if (t) trees.push(t); }
    for (let i = 0; i < 7; i++) addCrate();
  }
  function addCrate() {
    const spot = freeSpot(6, 6);
    if (!spot) return;
    let kind = 'gold';
    if (Math.random() > 0.08) {
      // your country finds more of the materials it is rich in
      const weights = options.weights || { metal: 1, fuel: 1, electronics: 1 };
      let roll = Math.random() * (weights.metal + weights.fuel + weights.electronics);
      for (const k of ['metal', 'fuel', 'electronics']) { roll -= weights[k]; if (roll <= 0) { kind = k; break; } }
    }
    crates.push({ ...spot, kind });
  }

  // ---------- Start / finish ----------
  // opts.weights: how common each material is, e.g. { metal: 4, fuel: 4, electronics: 2 }
  // opts.speed: driving speed, 1 = normal
  // opts.onFinish(got): got = { metal, fuel, electronics }
  function start(opts) {
    options = opts;
    running = false;
    showDialog(opts.title || 'SUPPLY RUN',
      howToPlay([
        'Drive the truck with the <b>arrow keys</b> or <b>WASD</b> (or the buttons).',
        'Drive over crates to pick them up. <span class="gold">Golden crates</span> are worth 3!',
        'The truck holds <b>5 crates</b>. Drive back into the <span class="sky">depot</span> to unload them, then go again.',
        '<span class="red">Crates still in the truck when time runs out are lost.</span>',
      ], (c) => {
        c.fillStyle = '#4a7a3a'; c.fillRect(0, 0, 64, 24);
        c.fillStyle = '#8a6a4a'; c.fillRect(26, 6, 14, 10);       // depot
        c.fillStyle = '#d7263d'; c.fillRect(26, 6, 14, 3);
        c.fillStyle = '#e8e6ff'; c.fillRect(10, 14, 7, 5);         // truck
        c.fillStyle = '#3b6dff'; c.fillRect(15, 14, 2, 5);
        c.fillStyle = '#a8aec8'; c.fillRect(46, 4, 4, 4);          // crates
        c.fillStyle = '#ff8c42'; c.fillRect(52, 14, 4, 4);
        c.fillStyle = '#ffd166'; c.fillRect(6, 4, 4, 4);
      }) +
      (opts.slow ? '<p class="red">Your driver is hungry or unhappy: the truck drives slower!</p>' : '') +
      `<p class="sky">You have ${TIME_LIMIT} seconds.</p>`,
      [{ label: 'START DRIVING', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'SUPPLY RUN';
    speed = BASE_SPEED * (options.speed || 1);
    truck = { x: 77, y: 72, dir: 'down' };
    cargo = [];
    banked = { metal: 0, fuel: 0, electronics: 0 };
    popups = [];
    spawnTimer = 2.5;
    makeMap();
    for (const k of Object.keys(held)) held[k] = false;
    running = true;
    time = 0;
  }

  function finish() {
    running = false;
    options.onFinish({ ...banked });
  }

  function unload() {
    if (!cargo.length) return;
    let count = 0;
    for (const kind of cargo) {
      if (kind === 'gold') {
        // a golden crate: 3 of a random material
        const m = ['metal', 'fuel', 'electronics'][Math.floor(Math.random() * 3)];
        banked[m] += 3;
        count += 3;
      } else {
        banked[kind] += 1;
        count += 1;
      }
    }
    popups.push({ x: DEPOT.x + 6, y: DEPOT.y - 2, text: '+' + count, life: 1 });
    cargo = [];
  }

  // ---------- Update ----------
  function update(dt) {
    for (const p of popups) { p.y -= 10 * dt; p.life -= dt; }
    popups = popups.filter((p) => p.life > 0);
    if (!running) return;
    time += dt;
    if (time >= TIME_LIMIT) { finish(); return; }

    // Driving (one direction at a time, like a little toy truck)
    let dx = 0, dy = 0;
    if (held.left) { dx = -1; truck.dir = 'left'; }
    else if (held.right) { dx = 1; truck.dir = 'right'; }
    else if (held.up) { dy = -1; truck.dir = 'up'; }
    else if (held.down) { dy = 1; truck.dir = 'down'; }
    const nx = Math.max(2, Math.min(W - 10, truck.x + dx * speed * dt));
    const ny = Math.max(2, Math.min(H - 10, truck.y + dy * speed * dt));
    const box = { x: nx, y: ny, w: 8, h: 8 };
    if (!trees.some((t) => overlaps(box, t, -1))) { truck.x = nx; truck.y = ny; }

    // Picking up crates
    const me = { x: truck.x, y: truck.y, w: 8, h: 8 };
    for (const c of crates) {
      if (!c.taken && cargo.length < CAPACITY && overlaps(me, c)) {
        c.taken = true;
        cargo.push(c.kind);
        popups.push({ x: c.x, y: c.y, text: cargo.length === CAPACITY ? 'FULL!' : '+1', life: 0.8 });
      }
    }
    crates = crates.filter((c) => !c.taken);

    // Unloading at the depot
    if (overlaps(me, DEPOT)) unload();

    // New crates keep turning up
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      if (crates.length < 9) addCrate();
      spawnTimer = 1.2 + Math.random() * 1.2;
    }
  }

  // ---------- Draw ----------
  function draw() {
    const t = performance.now() / 1000;
    // Grass with a dirt track around the depot
    ctx.fillStyle = '#4a7a3a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#558a42';
    for (let y = 3; y < H; y += 9) for (let x = (y % 2 ? 2 : 6); x < W; x += 11) ctx.fillRect(x, y, 2, 1);
    ctx.fillStyle = '#8a7350';
    ctx.fillRect(DEPOT.x - 6, DEPOT.y + DEPOT.h, DEPOT.w + 12, 6);
    ctx.fillRect(DEPOT.x + DEPOT.w / 2 - 3, DEPOT.y + DEPOT.h, 6, H - DEPOT.y - DEPOT.h);

    // The depot
    ctx.fillStyle = '#1a1426'; ctx.fillRect(DEPOT.x - 1, DEPOT.y - 1, DEPOT.w + 2, DEPOT.h + 2);
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(DEPOT.x, DEPOT.y, DEPOT.w, DEPOT.h);
    ctx.fillStyle = '#d7263d'; ctx.fillRect(DEPOT.x, DEPOT.y, DEPOT.w, 5);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(DEPOT.x + 9, DEPOT.y + 9, 10, 11);
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 5; i++) ctx.fillRect(DEPOT.x + 10 + i * 2, DEPOT.y + 9 + (i % 2) * 2, 1, 1);

    // Trees
    for (const tr of trees) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(tr.x + 1, tr.y + 7, 9, 3);            // shadow
      ctx.fillStyle = '#1a1426'; ctx.fillRect(tr.x, tr.y - 1, 8, 10); ctx.fillRect(tr.x - 1, tr.y, 10, 8);   // round outline
      ctx.fillStyle = '#2a5a2a'; ctx.fillRect(tr.x, tr.y, 8, 8);
      ctx.fillStyle = '#3a7a3a'; ctx.fillRect(tr.x + 1, tr.y, 5, 5);
      ctx.fillStyle = '#5aa05a'; ctx.fillRect(tr.x + 2, tr.y + 1, 2, 2);                        // leafy highlight
      ctx.fillStyle = '#1f4a1f'; ctx.fillRect(tr.x + 5, tr.y + 5, 2, 2);
      if ((tr.x + tr.y) % 3 === 0) { ctx.fillStyle = '#d7263d'; ctx.fillRect(tr.x + 5, tr.y + 2, 1, 1); ctx.fillRect(tr.x + 2, tr.y + 5, 1, 1); }   // apples!
    }

    // Crates (golden ones sparkle)
    for (const c of crates) {
      const k = KINDS[c.kind];
      ctx.fillStyle = '#1a1426'; ctx.fillRect(c.x - 1, c.y - 1, 8, 8);
      ctx.fillStyle = k.color; ctx.fillRect(c.x, c.y, 6, 6);
      ctx.fillStyle = k.dark; ctx.fillRect(c.x, c.y + 2, 6, 1); ctx.fillRect(c.x + 2, c.y, 1, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(c.x, c.y, 2, 1);           // shine on the corner
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(c.x, c.y + 5, 6, 1); ctx.fillRect(c.x + 5, c.y, 1, 6);
      if (c.kind === 'gold' && Math.floor(t * 4) % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(c.x + 4, c.y + 1, 1, 1); }
    }

    // The truck: cab in your country colour, white box behind
    const tx = Math.round(truck.x), ty = Math.round(truck.y);
    const cab = (typeof game !== 'undefined' && game) ? game.me.color : '#3b6dff';
    ctx.fillStyle = '#1a1426'; ctx.fillRect(tx - 1, ty - 1, 10, 10);
    ctx.fillStyle = '#e8e6ff'; ctx.fillRect(tx, ty, 8, 8);
    ctx.fillStyle = cab;
    if (truck.dir === 'right') ctx.fillRect(tx + 5, ty, 3, 8);
    else if (truck.dir === 'left') ctx.fillRect(tx, ty, 3, 8);
    else if (truck.dir === 'up') ctx.fillRect(tx, ty, 8, 3);
    else ctx.fillRect(tx, ty + 5, 8, 3);
    // windscreen and wheels
    ctx.fillStyle = '#9be7ff';
    if (truck.dir === 'right') ctx.fillRect(tx + 7, ty + 1, 1, 6);
    else if (truck.dir === 'left') ctx.fillRect(tx, ty + 1, 1, 6);
    else if (truck.dir === 'up') ctx.fillRect(tx + 1, ty, 6, 1);
    else ctx.fillRect(tx + 1, ty + 7, 6, 1);
    ctx.fillStyle = '#1a1426';
    if (truck.dir === 'left' || truck.dir === 'right') { ctx.fillRect(tx + 1, ty - 2, 2, 1); ctx.fillRect(tx + 5, ty - 2, 2, 1); ctx.fillRect(tx + 1, ty + 9, 2, 1); ctx.fillRect(tx + 5, ty + 9, 2, 1); }
    else { ctx.fillRect(tx - 2, ty + 1, 1, 2); ctx.fillRect(tx - 2, ty + 5, 1, 2); ctx.fillRect(tx + 9, ty + 1, 1, 2); ctx.fillRect(tx + 9, ty + 5, 1, 2); }
    // what's in the back
    cargo.forEach((kind, i) => { ctx.fillStyle = KINDS[kind].color; ctx.fillRect(tx + 1 + (i % 3) * 2, ty + 3 + Math.floor(i / 3) * 2, 1, 1); });

    // Pop-up numbers
    ctx.font = '5px "Press Start 2P", monospace';
    for (const p of popups) { ctx.fillStyle = '#ffffff'; ctx.fillText(p.text, Math.round(p.x), Math.round(p.y)); }

    timerEl.textContent = running ? Math.ceil(TIME_LIMIT - time) : TIME_LIMIT;
    const total = banked.metal + banked.fuel + banked.electronics;
    qualityEl.textContent = `TRUCK ${cargo.length}/${CAPACITY}  DELIVERED ${total}`;
  }

  return { start, update, draw };
})();
