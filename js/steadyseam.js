// steadyseam.js: the STEADY SEAM mini game (welds the fuel tank).
// A welding torch slides along the seams of the tank by itself.
// Hold WELD (or SPACE) when it is over a gap to seal it, and let go over
// metal that is already sealed. Hold too long and the metal overheats and
// burns a hole: click or tap the hole to patch it.
// On HARD, cracks also appear: click them to fix them before time runs out.

const SteadySeam = (function () {
  const TIME_LIMIT = 30;            // seconds
  const SEG = 5;                    // width of one bit of seam, in canvas pixels
  const LEFT = 20, PER_ROW = 24;    // seams run from x 20 to x 140
  const ROWS_Y = [46, 66, 86];      // the three seams around the tank
  const SPEED = (PER_ROW * SEG * ROWS_Y.length) / TIME_LIMIT;   // torch covers every seam in 30s

  // How hard each level is. heat = how fast the metal heats up.
  const LEVELS = {
    easy:   { name: 'EASY',   heat: 0.75, cracks: false, score: 0.85 },
    normal: { name: 'NORMAL', heat: 1.0,  cracks: false, score: 1.0 },
    hard:   { name: 'HARD',   heat: 1.3,  cracks: true,  score: 1.15 },
  };

  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  // Each bit of seam is one of: 'ok' (already sealed), 'gap', 'weld' (you sealed it),
  // 'hole' (burnt through: click to patch), 'crack' (click to fix), 'patch' (fixed)
  let segs = [];
  let running = false, time = 0, heat = 0, holding = false;
  let torch = { row: 0, x: LEFT };
  let level = LEVELS.normal, heatRate = 1, crackTimer = 3;
  let startSealed = 0, sparks = [], options = {};

  // ---------- Making a new tank ----------
  function makeTank() {
    segs = [];
    for (let r = 0; r < ROWS_Y.length; r++) {
      let i = 0;
      while (i < PER_ROW) {
        const run = 2 + Math.floor(Math.random() * 3);      // runs of 2 to 4
        const kind = Math.random() < 0.5 ? 'gap' : 'ok';
        for (let k = 0; k < run && i < PER_ROW; k++, i++) segs.push({ row: r, i, state: kind, t: 0 });
      }
    }
    startSealed = segs.filter((s) => s.state === 'ok').length;
  }
  function segAt(row, x) {
    const i = Math.floor((x - LEFT) / SEG);
    if (i < 0 || i >= PER_ROW) return null;
    return segs[row * PER_ROW + i];
  }
  const isSealed = (s) => s.state === 'ok' || s.state === 'weld' || s.state === 'patch';

  // ---------- Controls ----------
  // Hold SPACE or the WELD button to weld
  document.addEventListener('keydown', (e) => {
    if (running && e.key === ' ') { holding = true; e.preventDefault(); }
  });
  document.addEventListener('keyup', (e) => { if (e.key === ' ') holding = false; });
  const weldBtn = document.getElementById('weldBtn');
  weldBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); holding = true; });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) weldBtn.addEventListener(ev, () => { holding = false; });

  // Click or tap a hole or crack to patch it
  canvas.addEventListener('pointerdown', (e) => {
    if (!running) return;
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width * W;
    const y = (e.clientY - box.top) / box.height * H;
    let best = null, bestDist = 7;
    for (const s of segs) {
      if (s.state !== 'hole' && s.state !== 'crack') continue;
      const d = Math.hypot(x - (LEFT + s.i * SEG + SEG / 2), y - ROWS_Y[s.row]);
      if (d < bestDist) { best = s; bestDist = d; }
    }
    if (best) {
      best.state = 'patch';
      for (let k = 0; k < 6; k++) spark(LEFT + best.i * SEG + 2, ROWS_Y[best.row], '#9be7ff');
    }
  });

  function spark(x, y, color) {
    sparks.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: -Math.random() * 30 - 5, life: 0.5, color });
  }

  // ---------- Start / finish ----------
  // opts.hungry: the welder is hungry (heats up faster)
  // opts.skill: 1 to 5 stars, how good the welder is (3 = a normal engineer)
  // opts.onFinish(quality): called with a score from 0 to 100
  function start(opts) {
    options = opts;
    running = false;
    const skill = opts.skill || 3;
    showDialog(opts.title || 'STEADY SEAM',
      howToPlay([
        'A welding torch slides along the seams of the fuel tank by itself.',
        'Hold <b>SPACE</b> or <b>WELD</b> when it is over a <span class="gold">dark gap</span>. Let go over metal that is already sealed.',
        'Hold too long and the metal <span class="red">overheats and burns a hole</span>. Click or tap the hole to patch it.',
        'On <b>HARD</b>, cracks appear too. Click them to fix them!',
      ], (c) => {
        c.fillStyle = '#6d7a9c'; c.fillRect(2, 4, 60, 16);            // a bit of tank
        c.fillStyle = '#3a4560'; c.fillRect(2, 11, 60, 2);           // sealed seam
        c.fillStyle = '#0b0f1a'; c.fillRect(30, 10, 16, 4);          // a gap
        c.fillStyle = '#fff3b0'; c.fillRect(22, 10, 8, 4);           // fresh weld
        c.fillStyle = '#d7263d'; c.fillRect(27, 2, 4, 6);            // the torch
        c.fillStyle = '#9be7ff'; c.fillRect(28, 8, 2, 2);            // its flame
        c.fillStyle = '#ff5a3a'; c.fillRect(52, 9, 6, 6);            // a burnt hole
        c.fillStyle = '#0b0f1a'; c.fillRect(53, 10, 4, 4);
      }) +
      (opts.skill ? `<p>Welder skill: <span class="gold">${'★'.repeat(skill)}${'☆'.repeat(5 - skill)}</span></p>` : '') +
      (opts.hungry ? '<p class="red">Your welder is hungry: the metal heats up faster!</p>' : '') +
      '<p class="sky">Pick a level. Harder levels score more.</p>',
      Object.keys(LEVELS).map((k) => ({ label: LEVELS[k].name, onClick: () => begin(k) })));
  }

  function begin(levelKey) {
    hideDialog();
    level = LEVELS[levelKey];
    const skill = options.skill || 3;
    heatRate = level.heat * (1.3 - skill * 0.1) * (options.hungry ? 1.25 : 1);
    document.getElementById('hudTitle').textContent = 'FUEL TANK: STEADY SEAM';
    makeTank();
    running = true;
    time = 0;
    heat = 0;
    holding = false;
    torch = { row: 0, x: LEFT };
    crackTimer = 3;
    sparks = [];
  }

  function score() {
    const sealed = segs.filter(isSealed).length;
    const raw = (sealed - startSealed) / (segs.length - startSealed) * 100;
    return Math.max(0, Math.min(100, Math.round(raw * level.score)));
  }

  function finish() {
    running = false;
    holding = false;
    options.onFinish(score());
  }

  // ---------- Update ----------
  function update(dt) {
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 80 * dt; s.life -= dt; }
    sparks = sparks.filter((s) => s.life > 0);
    for (const s of segs) if (s.state === 'weld') s.t += dt;
    if (!running) return;
    time += dt;
    if (time >= TIME_LIMIT) { finish(); return; }

    // The torch slides along, then jumps to the start of the next seam
    torch.x += SPEED * dt;
    if (torch.x >= LEFT + PER_ROW * SEG) {
      if (torch.row < ROWS_Y.length - 1) { torch.row += 1; torch.x = LEFT; }
      else torch.x = LEFT + PER_ROW * SEG - 0.01;
    }

    const here = segAt(torch.row, torch.x);
    if (holding && here) {
      const overGap = here.state === 'gap';
      if (overGap) { here.state = 'weld'; here.t = 0; }
      heat += (overGap || here.state === 'weld' && here.t < 0.4 ? 35 : 90) * heatRate * dt;
      if (Math.random() < 0.5) spark(torch.x, ROWS_Y[torch.row], '#ffd166');
      if (heat >= 100) {                     // too hot: it burns a hole!
        here.state = 'hole';
        heat = 50;
        for (let k = 0; k < 10; k++) spark(torch.x, ROWS_Y[torch.row], '#ff5a3a');
      }
    } else {
      heat = Math.max(0, heat - 60 * dt);
    }

    // HARD: cracks appear in sealed metal
    if (level.cracks) {
      crackTimer -= dt;
      if (crackTimer <= 0) {
        const choices = segs.filter((s) => isSealed(s) && !(s.row === torch.row && Math.abs(LEFT + s.i * SEG - torch.x) < 12));
        if (choices.length) choices[Math.floor(Math.random() * choices.length)].state = 'crack';
        crackTimer = 2 + Math.random() * 1.5;
      }
    }
  }

  // ---------- Draw ----------
  function draw() {
    const t = performance.now() / 1000;
    // Workshop wall and floor
    ctx.fillStyle = '#14182a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1c2238';
    for (let x = 0; x < W; x += 16) ctx.fillRect(x, 0, 1, 104);
    ctx.fillStyle = '#2e3449';
    ctx.fillRect(0, 104, W, 16);

    // The tank, lying on its side
    ctx.fillStyle = '#1a1426';
    ctx.fillRect(11, 31, 138, 70);
    ctx.fillRect(9, 35, 142, 62);
    ctx.fillStyle = '#6d7a9c';
    ctx.fillRect(12, 32, 136, 68);
    ctx.fillRect(10, 36, 140, 60);
    ctx.fillStyle = '#8a8fb0';                    // shine along the top
    ctx.fillRect(14, 34, 132, 4);
    ctx.fillStyle = '#4a5470';                    // shadow along the bottom
    ctx.fillRect(14, 94, 132, 4);
    ctx.fillStyle = '#2a3352';                    // stands under the tank
    ctx.fillRect(30, 100, 8, 4);
    ctx.fillRect(122, 100, 8, 4);

    // The seams
    for (const s of segs) {
      const x = LEFT + s.i * SEG, y = ROWS_Y[s.row];
      if (s.state === 'ok') {
        ctx.fillStyle = '#3a4560'; ctx.fillRect(x, y - 1, SEG, 2);
      } else if (s.state === 'gap') {
        ctx.fillStyle = '#0b0f1a'; ctx.fillRect(x, y - 2, SEG, 4);
      } else if (s.state === 'weld') {
        const cool = Math.min(1, s.t / 1.2);       // glows hot, then cools down
        ctx.fillStyle = cool < 0.3 ? '#fff3b0' : cool < 0.7 ? '#ff8c42' : '#a8aec8';
        ctx.fillRect(x, y - 1, SEG, 3);
        ctx.fillStyle = '#5c6684';
        ctx.fillRect(x + (s.i % 2 ? 1 : 3), y, 1, 1);
      } else if (s.state === 'hole') {
        ctx.fillStyle = Math.floor(t * 6) % 2 ? '#ff5a3a' : '#ffd166';
        ctx.fillRect(x - 1, y - 3, SEG + 2, 6);
        ctx.fillStyle = '#0b0f1a';
        ctx.fillRect(x, y - 2, SEG, 4);
      } else if (s.state === 'crack') {
        ctx.fillStyle = Math.floor(t * 4) % 2 ? '#ffd166' : '#6d7a9c';
        ctx.fillRect(x - 1, y - 3, SEG + 2, 7);
        ctx.fillStyle = '#0b0f1a';
        ctx.fillRect(x, y - 2, 2, 1); ctx.fillRect(x + 1, y - 1, 2, 1);
        ctx.fillRect(x + 2, y, 2, 1); ctx.fillRect(x + 3, y + 1, 2, 1);
      } else if (s.state === 'patch') {
        ctx.fillStyle = '#1a1426'; ctx.fillRect(x - 1, y - 3, SEG + 2, 6);
        ctx.fillStyle = '#a8aec8'; ctx.fillRect(x, y - 2, SEG, 4);
        ctx.fillStyle = '#e8e6ff'; ctx.fillRect(x, y - 2, 1, 1); ctx.fillRect(x + SEG - 1, y + 1, 1, 1);
      }
    }

    // The torch
    if (running) {
      const tx = Math.round(torch.x), ty = ROWS_Y[torch.row];
      ctx.fillStyle = '#1a1426'; ctx.fillRect(tx - 3, ty - 14, 6, 9);
      ctx.fillStyle = '#d7263d'; ctx.fillRect(tx - 2, ty - 13, 4, 7);
      ctx.fillStyle = '#8a8fb0'; ctx.fillRect(tx - 1, ty - 6, 2, 2);
      if (holding) {
        ctx.fillStyle = '#9be7ff'; ctx.fillRect(tx - 1, ty - 4, 2, 3);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(tx, ty - 3, 1, 2);
      }
    }
    for (const s of sparks) { ctx.fillStyle = s.color; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); }

    // Heat meter at the top
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(49, 16, 62, 6);
    ctx.fillStyle = heat > 75 ? '#d7263d' : heat > 45 ? '#ff8c42' : '#3ddc84';
    ctx.fillRect(50, 17, Math.round(heat / 100 * 60), 4);
    ctx.fillStyle = '#ff8c42';                    // a little flame icon for "heat"
    ctx.fillRect(43, 16, 3, 6); ctx.fillRect(42, 18, 5, 4); ctx.fillRect(44, 14, 1, 2);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(44, 19, 1, 3);

    timerEl.textContent = running ? Math.ceil(TIME_LIMIT - time) : TIME_LIMIT;
    qualityEl.textContent = segs.length ? `SEALED ${score()}%` : '';
  }

  return { start, update, draw };
})();
