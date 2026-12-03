// launch.js: LAUNCH DAY! A countdown, then (after Fuel Mix for liftoff)
// you fly the rocket up to orbit to put a satellite in space.
//   Part 1, STEER: steer left and right with A / D or the arrow keys (or the buttons).
//     Dodge birds, balloons and space rocks: each hit damages the rocket.
//   Part 2, LEAKS: high up, the steering locks and leaks pop up on the fuel tank
//     (more if it was badly welded). Click them to fix them: leaks waste fuel.
//   Run out of fuel or hull and the rocket crashes.
//   ABORT ends the flight safely, but it costs money.

const Launch = (function () {
  const CLIMB_TIME = 35;        // seconds to reach orbit
  const ROCKET_TOP = 46;        // where the rocket is drawn on screen
  const HULL_MAX = 3;
  const LEAK_ALT = 60;          // above this height, steering stops and the leaks begin

  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let stage = 'idle';           // 'countdown', 'ready', 'flying', 'leakready', 'leaks', 'deploy', 'crash', 'idle'
  let stageTime = 0, onCountdownDone = null;
  let options = {};
  let x = 80, alt = 0, fuel = 100, hull = HULL_MAX, hitFlash = 0;
  let obstacles = [], leaks = [], clouds = [], smoke = [];
  let spawnTimer = 1, leakTimer = 4, leakEvery = 5, steerSpeed = 50;
  let leftHeld = false, rightHeld = false, paused = false;

  // ---------- Controls ----------
  const isLeft = (e) => e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A';
  const isRight = (e) => e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D';
  document.addEventListener('keydown', (e) => {
    if (stage !== 'flying') return;
    if (isLeft(e)) { leftHeld = true; e.preventDefault(); }
    if (isRight(e)) { rightHeld = true; e.preventDefault(); }
  });
  document.addEventListener('keyup', (e) => {
    if (isLeft(e)) leftHeld = false;
    if (isRight(e)) rightHeld = false;
  });
  function holdButton(id, set) {
    const btn = document.getElementById(id);
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, () => set(false));
  }
  holdButton('steerLeft', (v) => { leftHeld = v; });
  holdButton('steerRight', (v) => { rightHeld = v; });
  document.getElementById('abortBtn').addEventListener('click', askAbort);

  // Click or tap a leak to fix it
  canvas.addEventListener('pointerdown', (e) => {
    if (stage !== 'leaks' || paused) return;
    const box = canvas.getBoundingClientRect();
    const cx = (e.clientX - box.left) / box.width * W;
    const cy = (e.clientY - box.top) / box.height * H;
    let best = null, bestDist = 8;
    for (const l of leaks) {
      const d = Math.hypot(cx - (x + l.dx), cy - (ROCKET_TOP + l.dy));
      if (d < bestDist) { best = l; bestDist = d; }
    }
    if (best) {
      leaks = leaks.filter((l) => l !== best);
      for (let k = 0; k < 6; k++) puff(x + best.dx, ROCKET_TOP + best.dy, '#3ddc84');
    }
  });

  function puff(px, py, color) {
    smoke.push({ x: px, y: py, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.6, color });
  }

  // ---------- 1. Countdown on the launch pad ----------
  function countdown(onDone) {
    stage = 'countdown';
    stageTime = 0;
    onCountdownDone = onDone;
    x = 80;
    alt = 0;
    obstacles = []; leaks = []; smoke = [];
    document.getElementById('hudTitle').textContent = 'LAUNCH DAY';
    timerEl.textContent = '';
    qualityEl.textContent = '';
    hideDialog();
  }

  // ---------- 2. The flight ----------
  // opts.liftoff: Fuel Mix score (0-100): more fuel to start with
  // opts.guidance: guidance quality (0-100): faster, sharper steering
  // opts.tank: tank quality (0-100): a weak tank leaks more often
  // opts.onFinish(outcome): 'orbit', 'abort' or 'crash'
  function start(opts) {
    options = opts;
    stage = 'ready';
    x = 80; alt = 0; hull = HULL_MAX; hitFlash = 0;
    fuel = Math.min(100, 55 + opts.liftoff * 0.45 + (opts.fuelBonus || 0));   // a better engine gives more fuel
    steerSpeed = 40 + opts.guidance * 0.4;
    leakEvery = 0.9 + opts.tank / 100 * 2.2;      // weak tank: leaks come thick and fast
    leakTimer = leakEvery;
    spawnTimer = 1.2;
    obstacles = []; leaks = []; smoke = [];
    clouds = Array.from({ length: 6 }, () => ({ x: Math.random() * W, y: Math.random() * H, w: 14 + Math.random() * 16 }));
    leftHeld = rightHeld = false;
    document.getElementById('hudTitle').textContent = 'CLIMB TO ORBIT';
    showDialog('CLIMB TO ORBIT',
      `<p class="green">Liftoff! Your engine burn gave you ${Math.round(fuel)}% fuel.</p>` +
      howToPlay([
        '<b>Part 1:</b> steer with <b>A</b> and <b>D</b> (or the arrow keys, or the buttons).',
        'Dodge birds, balloons and space rocks. Each hit damages the rocket. <span class="red">3 hits and it crashes.</span>',
        '<b>Part 2:</b> high up, leaks spray from the fuel tank. <span class="gold">Click them</span> to fix them, or they waste fuel.',
        'Reach the top to put your satellite in orbit! Press <b>ABORT</b> if things go badly.',
      ], (c) => {
        c.fillStyle = '#1b2a6b'; c.fillRect(0, 0, 64, 24);
        c.fillStyle = '#e8e6ff'; c.fillRect(30, 6, 5, 14);       // rocket
        c.fillStyle = '#d7263d'; c.fillRect(31, 4, 3, 2);
        c.fillStyle = '#ff8c42'; c.fillRect(31, 20, 3, 3);       // flame
        c.fillStyle = '#9be7ff'; c.fillRect(36, 12, 3, 1); c.fillRect(39, 11, 2, 1);   // leak spray
        c.fillStyle = '#8a8fb0'; c.fillRect(10, 3, 6, 5);        // a space rock
        c.fillStyle = '#5c6684'; c.fillRect(12, 5, 2, 2);
        c.fillStyle = '#ffd166'; c.fillRect(24, 13, 4, 1); c.fillRect(24, 12, 1, 3);   // steer arrows
        c.fillRect(41, 17, 4, 1); c.fillRect(44, 16, 1, 3);
      }),
      [{ label: 'FLY!', onClick: () => { hideDialog(); stage = 'flying'; } }]);
  }

  function askAbort() {
    if ((stage !== 'flying' && stage !== 'leaks') || paused) return;
    paused = true;
    leftHeld = rightHeld = false;
    showDialog('ABORT LAUNCH?',
      '<p>The rocket will come down safely by parachute.</p>' +
      '<p class="sky">You keep your rocket parts, but the rescue costs money. No satellite this time.</p>',
      [
        { label: 'ABORT', onClick: () => { paused = false; hideDialog(); end('abort'); } },
        { label: 'KEEP FLYING', onClick: () => { paused = false; hideDialog(); } },
      ]);
  }

  function end(outcome) {
    stage = 'idle';
    leftHeld = rightHeld = false;
    options.onFinish(outcome, { fuel: Math.round(fuel), hull });
  }

  // ---------- Update ----------
  function update(dt) {
    for (const s of smoke) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    smoke = smoke.filter((s) => s.life > 0);
    stageTime += dt;

    if (stage === 'countdown') {
      if (Math.random() < 0.6) puff(80 + (Math.random() - 0.5) * 20, 110, '#c9cde0');
      if (stageTime >= 4.2) { stage = 'idle'; onCountdownDone(); }
      return;
    }
    if (stage === 'deploy' || stage === 'crash') {
      if (stage === 'crash' && Math.random() < 0.8) puff(x, ROCKET_TOP + 30, Math.random() < 0.5 ? '#ff8c42' : '#d7263d');
      if (stageTime >= 2) end(stage === 'deploy' ? 'orbit' : 'crash');
      return;
    }
    if ((stage !== 'flying' && stage !== 'leaks') || paused) return;

    // Climbing and burning fuel (leaks waste extra fuel)
    alt += 100 / CLIMB_TIME * dt;
    fuel -= (1.2 + leaks.length * 2.2) * dt;
    if (Math.random() < 0.7) puff(x + (Math.random() - 0.5) * 4, ROCKET_TOP + 66, alt < 60 ? '#c9cde0' : '#8a8fb0');
    for (const o of obstacles) { o.y += o.vy * dt; o.x += o.vx * dt; }
    obstacles = obstacles.filter((o) => o.y < H + 10 && !o.hit);
    if (hitFlash > 0) hitFlash -= dt;

    if (stage === 'flying') {
      // Part 1: steering
      if (leftHeld) x -= steerSpeed * dt;
      if (rightHeld) x += steerSpeed * dt;
      x = Math.max(16, Math.min(W - 16, x));

      // Things to dodge: birds low down, balloons higher up, space rocks at the top
      spawnTimer -= dt;
      if (spawnTimer <= 0 && alt < LEAK_ALT - 6) {
        const kind = alt < 20 ? 'bird' : alt < 40 ? 'balloon' : 'rock';
        obstacles.push({ kind, x: 10 + Math.random() * (W - 20), y: -8, vy: 32 + Math.random() * 18, vx: (Math.random() - 0.5) * 10 });
        spawnTimer = 0.8 + Math.random() * 0.7;
      }
      for (const o of obstacles) {
        if (!o.hit && Math.abs(o.x - x) < 8 && o.y > ROCKET_TOP + 2 && o.y < ROCKET_TOP + 60) {
          o.hit = true;
          hull -= 1;
          hitFlash = 0.4;
          for (let k = 0; k < 10; k++) puff(o.x, o.y, '#ffd166');
        }
      }
      // High enough: on to part 2
      if (alt >= LEAK_ALT && hull > 0) {
        stage = 'leakready';
        leftHeld = rightHeld = false;
        showDialog('LEAK ALERT!',
          '<p>You made it through! The steering is locked on course now.</p>' +
          '<p class="red">But the fuel tank is starting to leak!</p>' +
          '<p class="gold">Click or tap each leak to fix it before you run out of fuel.</p>',
          [{ label: 'FIX THE LEAKS!', onClick: () => { hideDialog(); stage = 'leaks'; leakTimer = 0.3; document.getElementById('hudTitle').textContent = 'FIX THE LEAKS!'; } }]);
        return;
      }
    } else {
      // Part 2: leaks spring from the fuel tank
      x += (80 - x) * Math.min(1, dt * 1.5);            // drift back to the middle
      leakTimer -= dt;
      if (leakTimer <= 0 && leaks.length < 5) {
        const side = Math.random() < 0.5 ? -1 : 1;
        leaks.push({ dx: side * 5, dy: 26 + Math.random() * 24, side, t: 0 });
        leakTimer = leakEvery * (0.7 + Math.random() * 0.6);
      }
      for (const l of leaks) l.t += dt;
    }

    // Win or lose?
    if (hull <= 0 || fuel <= 0) { stage = 'crash'; stageTime = 0; leaks = []; return; }
    if (alt >= 100) { alt = 100; stage = 'deploy'; stageTime = 0; obstacles = []; leaks = []; }
  }

  // ---------- Draw ----------
  function mix(a, b, t) {               // blend two colours, t from 0 to 1
    const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16)), pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
    return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
  }

  function draw() {
    const t = performance.now() / 1000;
    const country = options.country || (typeof game !== 'undefined' && game ? game.countryKey : 'usa');
    const built = { engine: true, guidance: true, tank: true };

    if (stage === 'countdown') {
      // The launch pad
      ctx.fillStyle = '#4a7fc8'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#8fc0ff'; ctx.fillRect(0, 60, W, 52);
      ctx.fillStyle = '#3a5a3a'; ctx.fillRect(0, 110, W, 10);
      ctx.fillStyle = '#5c6684'; ctx.fillRect(56, 106, 48, 4);
      ctx.fillStyle = '#d7263d'; ctx.fillRect(100, 40, 3, 66);
      for (let y = 44; y < 106; y += 8) ctx.fillRect(96, y, 7, 1);
      Sprites.drawRocket(ctx, country, 66, 43, built);
      for (const s of smoke) { ctx.fillStyle = s.color; ctx.fillRect(Math.round(s.x), Math.round(s.y), 3, 3); }
      const n = 3 - Math.floor(stageTime / 1.1);
      const text = n > 0 ? String(n) : 'LIFTOFF!';
      ctx.font = (n > 0 ? '16px' : '10px') + ' "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0b0f1a'; ctx.fillText(text, 81, 31);
      ctx.fillStyle = '#ffd166'; ctx.fillText(text, 80, 30);
      ctx.textAlign = 'left';
      timerEl.textContent = '';
      qualityEl.textContent = '';
      return;
    }

    // The sky gets darker as you climb, and the stars come out
    const k = Math.min(1, alt / 80);
    ctx.fillStyle = mix('4a7fc8', '07041a', k);
    ctx.fillRect(0, 0, W, H);
    if (k > 0.4) {
      ctx.globalAlpha = (k - 0.4) / 0.6;
      drawSpace();
      ctx.globalAlpha = 1;
    }
    // Clouds rush past low down
    if (alt < 45) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.7 * (1 - alt / 45)).toFixed(2) + ')';
      for (const c of clouds) {
        c.y += 40 * (1 / 60);
        if (c.y > H + 10) { c.y = -10; c.x = Math.random() * W; }
        ctx.fillRect(Math.round(c.x), Math.round(c.y), c.w, 5);
        ctx.fillRect(Math.round(c.x) + 4, Math.round(c.y) - 3, c.w - 8, 3);
      }
    }
    // The ground falls away at the start
    if (alt < 8) {
      ctx.fillStyle = '#3a5a3a';
      ctx.fillRect(0, 110 + alt * 3, W, 20);
    }

    // Obstacles
    for (const o of obstacles) drawObstacle(o, t);

    // The rocket (it shakes a little when it gets hit)
    if (stage !== 'crash') {
      const shake = hitFlash > 0 ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;
      const left = Math.round(x) - (country === 'usa' ? 15 : 17) + shake;
      Sprites.drawRocket(ctx, country, left + 3, ROCKET_TOP, built);
      // the flame
      const f = Math.floor(t * 12) % 2;
      ctx.fillStyle = '#ffd166'; ctx.fillRect(Math.round(x) - 4, ROCKET_TOP + 63, 8, 4 + f);
      ctx.fillStyle = '#ff8c42'; ctx.fillRect(Math.round(x) - 3, ROCKET_TOP + 67 + f, 6, 4);
      if (hitFlash > 0) {
        ctx.fillStyle = 'rgba(215,38,61,0.35)';
        ctx.fillRect(left, ROCKET_TOP, 30, 64);
      }
    }
    // Leaks: a blinking ring and a spray of fuel
    for (const l of leaks) {
      const lx = Math.round(x + l.dx), ly = Math.round(ROCKET_TOP + l.dy);
      ctx.fillStyle = Math.floor(t * 5) % 2 ? '#ffd166' : '#d7263d';
      ctx.fillRect(lx - 2, ly - 2, 5, 5);
      ctx.fillStyle = '#0b0f1a'; ctx.fillRect(lx - 1, ly - 1, 3, 3);
      ctx.fillStyle = '#9be7ff';
      for (let i = 1; i <= 3; i++) ctx.fillRect(lx + l.side * (2 + i * 3), ly + ((Math.floor(t * 10) + i) % 3) - 1, 2, 1);
    }
    for (const s of smoke) { ctx.fillStyle = s.color; ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }

    // Satellite deploys at the top
    if (stage === 'deploy') {
      const sy = ROCKET_TOP - 6 - stageTime * 12;
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(Math.round(x) - 2, Math.round(sy), 5, 5);
      ctx.fillStyle = '#e8e6ff';
      for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(x) - 6 - i * 2, Math.round(sy) + 5 + i, 1, 1);
      for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(x) + 6 + i * 2, Math.round(sy) + 5 + i, 1, 1);
    }

    // Altitude bar on the left
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(3, 20, 4, 80);
    ctx.fillStyle = '#3ddc84'; ctx.fillRect(4, 99 - Math.round(alt / 100 * 78), 2, Math.round(alt / 100 * 78));
    ctx.fillStyle = '#ffd166'; ctx.fillRect(2, 19, 6, 1);

    timerEl.textContent = Math.round(alt * 2) + ' KM';
    qualityEl.textContent = `FUEL ${Math.max(0, Math.round(fuel))}%  HULL ${'♥'.repeat(Math.max(0, hull))}${'♡'.repeat(HULL_MAX - Math.max(0, hull))}`;
  }

  function drawObstacle(o, t) {
    const ox = Math.round(o.x), oy = Math.round(o.y);
    if (o.kind === 'bird') {
      const flap = Math.floor(t * 8) % 2;
      ctx.fillStyle = '#1a1426';
      ctx.fillRect(ox - 3, oy - flap, 2, 1); ctx.fillRect(ox - 1, oy + 1 - flap, 1, 1);
      ctx.fillRect(ox, oy, 1, 1); ctx.fillRect(ox + 1, oy + 1 - flap, 1, 1); ctx.fillRect(ox + 2, oy - flap, 2, 1);
    } else if (o.kind === 'balloon') {
      ctx.fillStyle = '#e8e6ff'; ctx.fillRect(ox - 3, oy - 3, 7, 7);
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(ox - 3, oy + 2, 7, 2);
      ctx.fillStyle = '#8a8fb0'; ctx.fillRect(ox, oy + 4, 1, 4);
      ctx.fillStyle = '#d7263d'; ctx.fillRect(ox - 1, oy + 8, 3, 2);
    } else {
      ctx.fillStyle = '#1a1426'; ctx.fillRect(ox - 4, oy - 3, 9, 7); ctx.fillRect(ox - 3, oy - 4, 7, 9);
      ctx.fillStyle = '#8a8fb0'; ctx.fillRect(ox - 3, oy - 2, 7, 5); ctx.fillRect(ox - 2, oy - 3, 5, 7);
      ctx.fillStyle = '#5c6684'; ctx.fillRect(ox - 1, oy - 1, 2, 2); ctx.fillRect(ox + 2, oy + 1, 1, 1);
    }
  }

  return { countdown, start, update, draw };
})();
