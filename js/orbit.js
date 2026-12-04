// orbit.js: the ORBIT mini game, "Earth Photos".
// Your astronaut is in orbit! The Earth slides past under the capsule window.
// Scientists want photos of special places: a storm, a volcano, an island,
// mountains and city lights. Press SNAP (SPACE, click, or the button) when
// the target is inside the camera box. The closer to the middle, the better.

const Orbit = (function () {
  const TARGETS = 6;
  const BOX = { x: 64, y: 44, w: 32, h: 32 };   // the camera box
  const KINDS = ['STORM', 'VOLCANO', 'ISLAND', 'MOUNTAINS', 'CITY LIGHTS', 'ICEBERG'];
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let options = {}, running = false;
  let scroll = 0, speed = 22, targets = [], shots = 0, good = 0, points = 0, flash = 0, message = '', endTimer = 0;

  function snap() {
    if (!running || endTimer > 0) return;
    flash = 0.15;
    const cx = BOX.x + BOX.w / 2;
    // the nearest target that hasn't been photographed yet
    let best = null;
    for (const t of targets) {
      if (t.done) continue;
      const d = Math.abs(t.x - scroll - cx);
      if (!best || d < best.d) best = { t, d };
    }
    if (best && best.d < BOX.w / 2) {
      best.t.done = true;
      good += 1;
      const p = Math.round(100 - best.d / (BOX.w / 2) * 50);   // 50 to 100 per photo
      points += p;
      message = p >= 85 ? `PERFECT ${best.t.kind}!` : `GOT THE ${best.t.kind}!`;
    } else {
      message = 'NOTHING THERE...';
      points = Math.max(0, points - 10);
    }
    shots += 1;
  }
  document.addEventListener('keydown', (e) => {
    if (running && e.key === ' ') { e.preventDefault(); if (!e.repeat) snap(); }
  });
  document.getElementById('snapBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); snap(); });
  canvas.addEventListener('pointerdown', () => { if (running) snap(); });

  // opts.person, opts.skill (1-5: slower Earth for better astronauts), opts.onFinish(score 0-100)
  function start(opts) {
    options = opts;
    running = false;
    showDialog('IN ORBIT: EARTH PHOTOS',
      `<p class="gold">${opts.person ? opts.person.name : 'Your astronaut'} is in orbit, looking down at the Earth!</p>` +
      howToPlay([
        'The Earth slides past under the window.',
        'Scientists want photos of special places: storms, volcanoes, islands and more. They are marked with a flashing ring.',
        'Press <b>SPACE</b>, click, or press SNAP when a target is inside the <span class="gold">camera box</span>.',
        `Photograph all ${TARGETS} targets. Closer to the middle = better photos!`,
      ], (c) => {
        c.fillStyle = '#2a5a9e'; c.fillRect(0, 0, 64, 24);
        c.fillStyle = '#3a8a4a'; c.fillRect(6, 6, 14, 10); c.fillRect(40, 12, 16, 8);
        c.fillStyle = '#ffd166'; c.fillRect(26, 4, 12, 1); c.fillRect(26, 19, 12, 1); c.fillRect(26, 4, 1, 16); c.fillRect(37, 4, 1, 16);
        c.fillStyle = '#ffffff'; c.fillRect(30, 10, 4, 4);
      }),
      [{ label: 'START', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'IN ORBIT: EARTH PHOTOS';
    scroll = 0; shots = 0; good = 0; points = 0; flash = 0; endTimer = 0;
    speed = 30 - (options.skill || 3) * 2;           // 20 to 28 pixels a second
    targets = [];
    let x = W + 10;
    for (let i = 0; i < TARGETS; i++) {
      targets.push({ x, kind: KINDS[i % KINDS.length], done: false });
      x += 50 + Math.random() * 40;
    }
    message = 'GET READY TO SNAP!';
    running = true;
  }

  function finish() {
    running = false;
    options.onFinish(Math.min(100, Math.round(points / TARGETS)));
  }

  function update(dt) {
    if (flash > 0) flash -= dt;
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) finish(); return; }
    scroll += speed * dt;
    const last = targets[targets.length - 1];
    if (last.x - scroll < -20) { endTimer = 1.2; message = `${good} OF ${TARGETS} PHOTOS!`; }
  }

  function drawTarget(t, x, y) {
    const time = performance.now() / 1000;
    if (t.kind === 'STORM') {
      ctx.fillStyle = '#e8e6ff';
      for (let a = 0; a < 6; a += 0.4) ctx.fillRect(Math.round(x + Math.cos(a + time) * a * 1.5), Math.round(y + Math.sin(a + time) * a * 1.5), 2, 2);
    } else if (t.kind === 'VOLCANO') {
      ctx.fillStyle = '#7a5230'; for (let i = 0; i < 6; i++) ctx.fillRect(x - i, y - 3 + i, 1 + i * 2, 1);
      ctx.fillStyle = '#ff4d5e'; ctx.fillRect(x - 1, y - 5, 2, 2);
    } else if (t.kind === 'ISLAND') {
      ctx.fillStyle = '#e8c39a'; ctx.fillRect(x - 5, y - 2, 10, 5);
      ctx.fillStyle = '#3a8a4a'; ctx.fillRect(x - 3, y - 1, 6, 3);
    } else if (t.kind === 'MOUNTAINS') {
      ctx.fillStyle = '#8a8fb0'; for (let i = 0; i < 5; i++) { ctx.fillRect(x - 6 - i, y + i - 2, 1 + i * 2, 1); ctx.fillRect(x + 2 - i, y + i - 3, 1 + i * 2, 1); }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 6, y - 2, 1, 1); ctx.fillRect(x + 2, y - 3, 1, 1);
    } else if (t.kind === 'CITY LIGHTS') {
      ctx.fillStyle = '#ffd166';
      for (const [dx, dy] of [[-4, 0], [-1, -2], [2, 1], [4, -1], [0, 2], [-3, 3]]) ctx.fillRect(x + dx, y + dy, 1, 1);
    } else {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, y - 2, 8, 5); ctx.fillStyle = '#9be7ff'; ctx.fillRect(x - 3, y + 1, 6, 1);
    }
    if (!t.done && Math.floor(time * 3) % 2) {            // flashing ring around targets
      ctx.fillStyle = '#ff6bd6';
      ctx.fillRect(x - 9, y - 9, 18, 1); ctx.fillRect(x - 9, y + 8, 18, 1);
      ctx.fillRect(x - 9, y - 9, 1, 18); ctx.fillRect(x + 8, y - 9, 1, 18);
    }
  }

  function draw() {
    // the Earth: ocean with land that scrolls past
    ctx.fillStyle = '#2a5a9e'; ctx.fillRect(0, 0, W, H);
    for (let i = -1; i < 8; i++) {
      const lx = Math.floor((i * 37 - scroll * 0.999) % 260 + 260) % 260 - 50;
      ctx.fillStyle = '#3a8a4a'; ctx.fillRect(lx, 20 + (i * 23) % 50, 26, 14 + (i * 7) % 12);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';                // clouds
    for (let i = 0; i < 5; i++) ctx.fillRect(Math.floor((i * 53 - scroll * 1.3) % 220 + 220) % 220 - 30, 10 + i * 20, 18, 3);
    const cy = BOX.y + BOX.h / 2;
    for (const t of targets) {
      const x = Math.round(t.x - scroll);
      if (x > -20 && x < W + 20) drawTarget(t, x, cy + ((t.x | 0) % 9) - 4);
    }
    // the capsule window frame around the view
    ctx.fillStyle = '#1a1f33';
    ctx.fillRect(0, 0, W, 8); ctx.fillRect(0, 108, W, 12); ctx.fillRect(0, 0, 8, H); ctx.fillRect(152, 0, 8, H);
    // the camera box
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(BOX.x, BOX.y, BOX.w, 1); ctx.fillRect(BOX.x, BOX.y + BOX.h, BOX.w, 1);
    ctx.fillRect(BOX.x, BOX.y, 1, BOX.h); ctx.fillRect(BOX.x + BOX.w, BOX.y, 1, BOX.h + 1);
    ctx.fillRect(BOX.x + BOX.w / 2, BOX.y + BOX.h / 2 - 2, 1, 5); ctx.fillRect(BOX.x + BOX.w / 2 - 2, BOX.y + BOX.h / 2, 5, 1);
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(0, 0, W, H); }
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 116);
    ctx.textAlign = 'left';
    timerEl.textContent = '';
    qualityEl.textContent = `PHOTOS ${good}/${TARGETS}`;
  }

  return { start, update, draw };
})();
