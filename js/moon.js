// moon.js: MOON MISSIONS!
// Needs the MOON ROCKET and the MOON LANDER (Research Lab) and a person who
// has already been to space. The mission, one mini game at a time:
//   1. Launch (Fuel Mix liftoff, then fly to orbit) - the normal launch
//   2. FLY TO THE MOON: dodge the space rocks
//   3. MOON LANDING: fire the thruster to slow down and land on the flat pad.
//      Too fast or too rocky? ABORT, fly home safely and try again another time.
//   4. MOON WALK: big floaty jumps! Collect Moon rocks and plant your flag
//      before your air runs out
//   5. Splash down at home (the parachute landing)
// Landing on the Moon wins FIRST ON THE MOON (if you're first), a big jump on
// the Mars bar, lots of money and newspapers. Moon rocks speed up research.

// One set of controls for all three Moon mini games:
// arrow keys, WASD, or the on-screen arrow buttons (shared with the spacewalk).
const moonHeld = { up: false, down: false, left: false, right: false };
const MOON_MODES = ['cruise', 'moonland', 'moonwalk', 'dock', 'storm', 'marsland', 'rover'];   // (the docking game uses these controls too)
(function () {
  const KEYS = { ArrowUp: 'up', w: 'up', W: 'up', ' ': 'up', ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  document.addEventListener('keydown', (e) => {
    if (MOON_MODES.includes(mode) && KEYS[e.key]) { moonHeld[KEYS[e.key]] = true; e.preventDefault(); }
  });
  document.addEventListener('keyup', (e) => { if (KEYS[e.key]) moonHeld[KEYS[e.key]] = false; });
  document.querySelectorAll('#walkControls button').forEach((btn) => {
    const dir = btn.dataset.dir;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); moonHeld[dir] = true; });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, () => { moonHeld[dir] = false; });
  });
})();
function clearMoonKeys() { for (const k of Object.keys(moonHeld)) moonHeld[k] = false; }

// A few stars, drawn the same way each frame
function drawMoonStars(shift) {
  ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e8e6ff';
  for (let i = 0; i < 34; i++) {
    const sx = ((i * 97 + (i * i * 13) % 41) - (shift || 0) * (1 + i % 3)) % W;
    ctx.fillRect(Math.floor((sx + W) % W), (i * 61 + (i * i * 7) % 23) % H, 1, 1);
  }
}

// The Moon lander: a grey cabin with a window and antenna, on a gold-foil base with four legs
function drawLander(x, y, flame) {
  x = Math.round(x); y = Math.round(y);
  const P = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + dx, y + dy, w, h); };
  P(1, -13, 1, 3, '#c9cde0'); P(0, -14, 3, 1, '#c9cde0');            // antenna
  P(-5, -10, 10, 7, '#1a1426');                                       // cabin outline
  P(-4, -9, 8, 5, '#c9cde0'); P(-4, -9, 8, 1, '#e8e6ff'); P(2, -9, 2, 5, '#9aa0b8');   // shine and shadow
  P(-3, -8, 3, 2, '#4da3ff'); P(-3, -8, 1, 1, '#c9eefc');            // window
  P(-6, -4, 12, 3, '#1a1426'); P(-5, -4, 10, 2, '#ffd166');           // gold foil base
  P(-4, -4, 2, 1, '#fff3b0'); P(1, -3, 3, 1, '#c89a30');
  P(-6, -1, 1, 2, '#c9cde0'); P(5, -1, 1, 2, '#c9cde0');              // legs
  P(-7, 1, 3, 1, '#8a8fb0'); P(4, 1, 3, 1, '#8a8fb0');                // foot pads
  P(-1, -1, 2, 1, '#4a4f72');                                         // engine bell
  if (flame) {
    const f = 3 + Math.floor(Math.random() * 3);
    P(-1, 0, 2, f, Math.floor(performance.now() / 60) % 2 ? '#ff8c42' : '#ffd166'); P(0, 0, 1, f - 1, '#fff3b0');
  }
}

// A rocky asteroid with shading and craters (r = radius)
function drawAsteroid(x, y, r) {
  x = Math.round(x); y = Math.round(y);
  for (let dy = -r; dy < r; dy++) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - (dy + 0.5) * (dy + 0.5))));
    ctx.fillStyle = '#3a2f26'; ctx.fillRect(x - half, y + dy, half * 2, 1);
    ctx.fillStyle = dy < 0 ? '#9a8f78' : '#7a6f5a'; ctx.fillRect(x - half + 1, y + dy, Math.max(0, half * 2 - 2), 1);
  }
  if (r >= 3) {
    ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x - Math.floor(r / 2), y - 1, 2, 2); ctx.fillRect(x + 1, y + 1, Math.max(1, Math.floor(r / 3)), 1);
    ctx.fillStyle = '#b8ad94'; ctx.fillRect(x - Math.floor(r / 2), y - r + 1, 2, 1);
  }
}

// Your spaceship flying sideways: nose cone, window, flag stripe, fins and a flame
function drawShipSide(x, y) {
  x = Math.round(x); y = Math.round(y);
  const P = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + dx, y + dy, w, h); };
  const fl = Math.floor(performance.now() / 80) % 2;
  P(-4 - fl, -1, 4 + fl, 2, fl ? '#ff8c42' : '#ffd166'); P(-2, 0, 2, 1, '#fff3b0');   // flame
  P(0, -4, 3, 2, '#d7263d'); P(0, 2, 3, 2, '#d7263d');               // fins
  P(1, -3, 13, 6, '#1a1426'); P(2, -2, 12, 4, '#e8e6ff'); P(2, 1, 12, 1, '#b8bcd0');   // body with shadow
  P(14, -2, 2, 4, '#1a1426'); P(14, -1, 2, 2, '#d7263d'); P(16, -1, 1, 2, '#1a1426');  // nose
  P(5, -2, 3, 4, game.me.color);                                       // flag stripe
  P(10, -1, 2, 2, '#4da3ff'); P(10, -1, 1, 1, '#c9eefc');              // window
}

// ---------- Mini game: FLY TO THE MOON ----------
const MoonCruise = (function () {
  const TIME = 22;
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, y = 60, rocks = [], hull = 3, hits = 0, left = 0, spawn = 0, scroll = 0, endTimer = 0, message = '', flash = 0;

  // opts.person, opts.skill (1-5: better pilots steer faster), opts.onFinish(score, madeIt)
  function start(opts) {
    options = opts; running = false;
    showDialog('FLY TO THE MOON',
      `<p class="gold">${opts.person.name} fires the big engine and heads for the Moon!</p>` +
      howToPlay([
        'Steer up and down with the <b>arrow keys</b>, <b>W</b> and <b>S</b>, or the buttons.',
        'Dodge the <span class="red">space rocks</span>! Each hit dents the ship.',
        'Three hits and you must turn back home.',
        'Reach the Moon to start the landing!',
      ], (c) => {
        c.fillStyle = '#c9cde0'; c.fillRect(6, 10, 10, 4);
        c.fillStyle = '#ff8c42'; c.fillRect(3, 11, 3, 2);
        c.fillStyle = '#8a7f6a'; c.fillRect(34, 4, 6, 5); c.fillRect(48, 15, 5, 5);
        c.fillStyle = '#e8e6ff'; c.fillRect(56, 2, 8, 8);
      }),
      [{ label: 'FULL SPEED AHEAD', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'FLY TO THE MOON';
    y = 60; rocks = []; hull = 3; hits = 0; left = TIME; spawn = 0.5; scroll = 0; endTimer = 0; flash = 0;
    message = 'DODGE THE ROCKS!';
    clearMoonKeys();
    running = true;
  }
  function update(dt) {
    if (!running) return;
    if (flash > 0) flash -= dt;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(Math.max(0, 100 - hits * 30), hull > 0); } return; }
    left -= dt; scroll += dt * 30;
    const speed = 40 + (options.skill || 3) * 6;
    y += ((moonHeld.down ? 1 : 0) - (moonHeld.up ? 1 : 0)) * speed * dt;
    y = Math.max(14, Math.min(106, y));
    spawn -= dt;
    if (spawn <= 0 && left > 2) {
      spawn = 0.55 + Math.random() * 0.5;
      rocks.push({ x: W + 6, y: 14 + Math.random() * 92, r: 3 + Math.floor(Math.random() * 3), v: 45 + Math.random() * 35 });
    }
    for (const r of rocks) {
      r.x -= r.v * dt;
      if (!r.hit && Math.abs(r.x - 22) < r.r + 4 && Math.abs(r.y - y) < r.r + 2) {
        r.hit = true; hull -= 1; hits += 1; flash = 0.2;
        message = hull > 0 ? `HIT! ${hull} DENT${hull === 1 ? '' : 'S'} LEFT` : 'TOO MUCH DAMAGE!';
      }
    }
    rocks = rocks.filter((r) => r.x > -10 && !r.hit);
    if (hull <= 0) { endTimer = 1.5; message = 'TOO MUCH DAMAGE! TURN BACK!'; }
    else if (left <= 0) { endTimer = 1.2; message = 'THE MOON! GET READY TO LAND'; }
  }
  function draw() {
    drawMoonStars(scroll);
    // the Moon grows as you get closer
    const size = 6 + Math.round((1 - Math.max(0, left) / TIME) * 30);
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(W - 14 - size, 20, size, size);
    ctx.fillStyle = '#8a8fb0'; ctx.fillRect(W - 12 - size + Math.floor(size / 3), 22 + Math.floor(size / 3), Math.max(1, Math.floor(size / 5)), Math.max(1, Math.floor(size / 5)));
    for (const r of rocks) drawAsteroid(r.x, r.y, r.r);
    // your ship
    drawShipSide(12, y);
    if (flash > 0) { ctx.fillStyle = 'rgba(255,80,80,0.35)'; ctx.fillRect(0, 0, W, H); }
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 116);
    ctx.textAlign = 'left';
    timerEl.textContent = 'MOON IN ' + Math.max(0, Math.ceil(left));
    qualityEl.textContent = 'SHIP ' + '♥'.repeat(Math.max(0, hull));
  }
  return { start, update, draw };
})();

// ---------- Mini game: MOON LANDING ----------
const MoonLand = (function () {
  const GRAVITY = 7;           // the Moon pulls gently
  const THRUST = 16;           // the thruster pushes up
  const SIDE = 9;              // side thrusters
  const SAFE_SPEED = 9;        // land slower than this
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, x = 0, y = 0, vx = 0, vy = 0, fuel = 0, fuelMax = 0, ground = [], pad = 0, endTimer = 0, message = '', result = null;

  // opts.person, opts.skill (1-5: more fuel for better pilots), opts.onFinish(score, landed)
  function start(opts) {
    options = opts; running = false;
    showDialog('MOON LANDING',
      `<p class="gold">${opts.person.name} climbs into the lander. Time to land on the Moon!</p>` +
      howToPlay([
        'Hold <b>UP</b> (or W, SPACE, or the &#9650; button) to fire the thruster and slow down.',
        'Steer <b>left</b> and <b>right</b> to the flat <span class="green">landing pad</span>.',
        'Watch your <span class="gold">FUEL</span>! Touch down slowly: the speed shows green when it is safe.',
        'Land too fast or on the rocks and you must ABORT and try again another time.',
      ], (c) => {
        c.fillStyle = '#8a8fb0'; c.fillRect(0, 20, 64, 4); c.fillRect(8, 16, 6, 4); c.fillRect(46, 14, 8, 6);
        c.fillStyle = '#3ddc84'; c.fillRect(26, 19, 12, 1);
        c.fillStyle = '#c9cde0'; c.fillRect(29, 4, 6, 4);
        c.fillStyle = '#ffd166'; c.fillRect(28, 8, 8, 1); c.fillRect(31, 9, 2, 2);
      }),
      [{ label: 'START THE LANDING', onClick: begin }]);
  }
  function makeGround() {
    pad = 30 + Math.floor(Math.random() * 90);       // left edge of the 22-wide flat pad
    ground = [];
    let h = 96;
    for (let i = 0; i < W; i++) {
      if (i >= pad && i < pad + 22) { ground.push(100); continue; }
      h += (Math.random() - 0.5) * 6;
      h = Math.max(84, Math.min(104, h));
      ground.push(Math.round(h));
    }
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'MOON LANDING';
    makeGround();
    x = 20 + Math.random() * 120; y = 14; vx = (Math.random() - 0.5) * 8; vy = 4;
    fuelMax = 7 + (options.skill || 3) * 1.2; fuel = fuelMax;
    endTimer = 0; result = null; message = 'FIND THE FLAT PAD!';
    clearMoonKeys();
    running = true;
  }
  function onPad() { return x - 5 >= pad && x + 5 <= pad + 22; }
  function update(dt) {
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(result.score, result.landed); } return; }
    const burning = fuel > 0;
    vy += GRAVITY * dt;
    if (burning && moonHeld.up) { vy -= THRUST * dt; fuel -= dt; }
    if (burning && moonHeld.left) { vx -= SIDE * dt; fuel -= dt * 0.4; }
    if (burning && moonHeld.right) { vx += SIDE * dt; fuel -= dt * 0.4; }
    fuel = Math.max(0, fuel);
    x += vx * dt; y += vy * dt;
    if (x < 6) { x = 6; vx = 0; } if (x > W - 6) { x = W - 6; vx = 0; }
    if (y < 10) { y = 10; vy = Math.max(0, vy); }
    const g = Math.min(ground[Math.floor(x - 5)], ground[Math.floor(x)], ground[Math.min(W - 1, Math.floor(x + 5))]);
    if (y + 2 >= g) {
      y = g - 2;
      const speed = Math.hypot(vx, vy);
      if (onPad() && speed < SAFE_SPEED) {
        const score = Math.round(Math.min(100, 50 + (SAFE_SPEED - speed) / SAFE_SPEED * 30 + fuel / fuelMax * 20));
        result = { score, landed: true };
        message = speed < 4 ? 'THE EAGLE HAS LANDED! PERFECT!' : 'TOUCHDOWN! WE MADE IT!';
      } else {
        result = { score: 0, landed: false };
        message = !onPad() ? 'TOO ROCKY! ABORT! ABORT!' : 'TOO FAST! ABORT! ABORT!';
      }
      vx = 0; vy = 0;
      endTimer = 1.8;
    }
  }
  function draw() {
    drawMoonStars(0);
    // the Earth in the sky
    ctx.fillStyle = '#2a5a9e'; ctx.fillRect(128, 14, 10, 10);
    ctx.fillStyle = '#3a8a4a'; ctx.fillRect(130, 16, 4, 3); ctx.fillRect(133, 20, 3, 2);
    // the Moon's surface
    for (let i = 0; i < W; i++) {
      ctx.fillStyle = '#8a8fb0'; ctx.fillRect(i, ground[i], 1, H - ground[i]);
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(i, ground[i], 1, 1);
    }
    // the landing pad, flashing
    ctx.fillStyle = Math.floor(performance.now() / 300) % 2 ? '#3ddc84' : '#1f8a50';
    ctx.fillRect(pad, 100, 22, 1);
    ctx.fillRect(pad, 98, 1, 2); ctx.fillRect(pad + 21, 98, 1, 2);
    const flame = running && endTimer <= 0 && fuel > 0 && moonHeld.up;
    drawLander(x, y, flame);
    // the fuel and speed meters
    const speed = Math.hypot(vx, vy);
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(6, 6, 50, 5);
    ctx.fillStyle = fuel / fuelMax > 0.25 ? '#ffd166' : '#ff6b6b'; ctx.fillRect(7, 7, Math.round(48 * fuel / fuelMax), 3);
    ctx.font = '6px "Press Start 2P", monospace';
    ctx.fillStyle = speed < SAFE_SPEED ? '#3ddc84' : '#ff6b6b';
    ctx.fillText('SPEED ' + Math.round(speed), 6, 20);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 78);
    ctx.textAlign = 'left';
    timerEl.textContent = 'FUEL ' + Math.ceil(fuel / fuelMax * 100) + '%';
    qualityEl.textContent = speed < SAFE_SPEED ? 'SPEED: SAFE' : 'SPEED: TOO FAST';
  }
  return { start, update, draw };
})();

// ---------- Mini game: MOON WALK ----------
const MoonWalk = (function () {
  const FLOOR = 96;
  const ROCKS = 6;
  const FLAG_X = 132;
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, x = 0, y = 0, vy = 0, air = 0, airMax = 0, rocks = [], got = 0, flag = false, endTimer = 0, message = '', facing = 1;

  // opts.person, opts.skill (1-5: more air), opts.onFinish(score, rocksCollected)
  function start(opts) {
    options = opts; running = false;
    showDialog('MOON WALK!',
      `<p class="gold">${opts.person.name} climbs down the ladder and steps onto the Moon!</p>` +
      howToPlay([
        'Walk with <b>left</b> and <b>right</b>. Press <b>UP</b> to jump: on the Moon you float!',
        `Collect the ${ROCKS} shiny <span class="sky">Moon rocks</span>. Some are up high, so jump for them!`,
        'Walk to the <span class="gold">flashing X</span> and press <b>DOWN</b> to plant your flag.',
        'Finish before your AIR runs out!',
      ], (c) => {
        c.fillStyle = '#8a8fb0'; c.fillRect(0, 20, 64, 4);
        c.fillStyle = '#e8e6ff'; c.fillRect(14, 8, 4, 7);
        c.fillStyle = '#9be7ff'; c.fillRect(30, 6, 3, 2); c.fillRect(40, 17, 3, 2);
        c.fillStyle = game.me.color; c.fillRect(54, 6, 6, 4); c.fillStyle = '#c9cde0'; c.fillRect(54, 6, 1, 14);
      }),
      [{ label: 'ONE SMALL STEP', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'MOON WALK';
    x = 22; y = FLOOR; vy = 0; got = 0; flag = false; endTimer = 0; facing = 1;
    airMax = 32 + (options.skill || 3) * 3; air = airMax;
    rocks = [];
    for (let i = 0; i < ROCKS; i++) {
      const high = i % 2 === 1;
      rocks.push({ x: 36 + i * 17 + Math.floor(Math.random() * 6), y: high ? FLOOR - 20 - Math.floor(Math.random() * 8) : FLOOR - 2, done: false });
    }
    message = 'COLLECT THE MOON ROCKS!';
    clearMoonKeys();
    running = true;
  }
  function finish() {
    running = false;
    const score = Math.round(got / ROCKS * 70 + (flag ? 30 : 0));
    options.onFinish(Math.min(100, score), got);
  }
  function update(dt) {
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) finish(); return; }
    air -= dt;
    const dir = (moonHeld.right ? 1 : 0) - (moonHeld.left ? 1 : 0);
    if (dir) facing = dir;
    x = Math.max(6, Math.min(W - 6, x + dir * 26 * dt));
    if (moonHeld.up && y >= FLOOR) vy = -38;           // a big floaty jump
    vy += 22 * dt;                                       // low gravity
    y = Math.min(FLOOR, y + vy * dt);
    if (y >= FLOOR) vy = 0;
    for (const r of rocks) {
      if (!r.done && Math.abs(r.x - x) < 5 && Math.abs(r.y - (y - 4)) < 7) {
        r.done = true; got += 1;
        message = got < ROCKS ? `MOON ROCK! ${got}/${ROCKS}` : 'ALL THE ROCKS! NOW THE FLAG!';
      }
    }
    if (!flag && moonHeld.down && Math.abs(x - FLAG_X) < 6 && y >= FLOOR) { flag = true; message = 'FLAG PLANTED! WHAT A VIEW!'; }
    if (flag && got === ROCKS) { endTimer = 1.5; message = 'MISSION DONE! BACK TO THE LANDER'; }
    else if (air <= 0) { air = 0; endTimer = 1.5; message = 'AIR LOW! BACK TO THE LANDER!'; }
  }
  function draw() {
    const t = performance.now() / 1000;
    drawMoonStars(0);
    ctx.fillStyle = '#2a5a9e'; ctx.fillRect(110, 10, 12, 12);
    ctx.fillStyle = '#3a8a4a'; ctx.fillRect(112, 12, 5, 4); ctx.fillRect(116, 17, 4, 3);
    // the ground with craters
    ctx.fillStyle = '#8a8fb0'; ctx.fillRect(0, FLOOR + 4, W, H - FLOOR - 4);
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(0, FLOOR + 4, W, 1);
    ctx.fillStyle = '#6a6f90';
    for (const cx of [30, 70, 104, 148]) { ctx.fillRect(cx, FLOOR + 8, 8, 2); ctx.fillRect(cx + 1, FLOOR + 10, 6, 1); }
    // the lander behind you
    drawLander(14, FLOOR + 2, false);
    // the flag spot
    if (!flag) {
      if (Math.floor(t * 3) % 2) { ctx.fillStyle = '#ffd166'; ctx.fillRect(FLAG_X - 2, FLOOR + 2, 1, 1); ctx.fillRect(FLAG_X + 2, FLOOR + 2, 1, 1); ctx.fillRect(FLAG_X, FLOOR + 3, 1, 1); ctx.fillRect(FLAG_X - 2, FLOOR + 4, 1, 1); ctx.fillRect(FLAG_X + 2, FLOOR + 4, 1, 1); ctx.fillRect(FLAG_X - 1, FLOOR + 3, 3, 1); }
    } else {
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(FLAG_X, FLOOR - 14, 1, 18);
      ctx.fillStyle = game.me.color; ctx.fillRect(FLAG_X + 1, FLOOR - 14, 9, 6);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(FLAG_X + 1, FLOOR - 12, 9, 1);
    }
    // the Moon rocks
    for (const r of rocks) {
      if (r.done) continue;
      ctx.fillStyle = '#9be7ff'; ctx.fillRect(r.x - 2, r.y - 1, 4, 3);
      if (Math.floor(t * 4 + r.x) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(r.x - 1, r.y - 1, 1, 1); }
    }
    // the astronaut in a white Moon suit
    const ax = Math.round(x), ay = Math.round(y);
    const back = facing > 0 ? ax - 6 : ax + 4;
    ctx.fillStyle = '#1a1426'; ctx.fillRect(back, ay - 9, 3, 7);                // backpack
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(back + 1, ay - 8, 1, 5);
    ctx.fillStyle = '#1a1426'; ctx.fillRect(ax - 4, ay - 11, 8, 12);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(ax - 3, ay - 10, 6, 10);
    ctx.fillStyle = '#d8dae8'; ctx.fillRect(facing > 0 ? ax - 3 : ax + 2, ay - 6, 1, 6);   // suit shadow
    ctx.fillStyle = '#ffd166'; ctx.fillRect(ax - 2 + (facing > 0 ? 1 : 0), ay - 9, 3, 3);   // gold visor
    ctx.fillStyle = '#fff3b0'; ctx.fillRect(ax - 2 + (facing > 0 ? 1 : 0), ay - 9, 1, 1);   // visor shine
    ctx.fillStyle = game.me.color; ctx.fillRect(ax - 3, ay - 5, 6, 1);
    ctx.fillStyle = '#8a8fb0'; ctx.fillRect(ax - 3, ay - 1, 2, 1); ctx.fillRect(ax + 1, ay - 1, 2, 1);   // boots
    // the air bar
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(6, 6, 50, 5);
    ctx.fillStyle = air / airMax > 0.3 ? '#9be7ff' : '#ff6b6b'; ctx.fillRect(7, 7, Math.round(48 * air / airMax), 3);
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 34);
    ctx.textAlign = 'left';
    timerEl.textContent = 'AIR ' + Math.max(0, Math.ceil(air));
    qualityEl.textContent = `ROCKS ${got}/${ROCKS}${flag ? ' FLAG ✓' : ''}`;
  }
  return { start, update, draw };
})();

// ---------- The Moon mission ----------
function moonUnlocked() {
  return !!(game.research.done.moonrocket && game.research.done.lander && (game.done.personInSpace || game.test));
}
function moonNeeds() {
  return [game.research.done.moonrocket ? '' : 'the MOON ROCKET', game.research.done.lander ? '' : 'the MOON LANDER',
    game.done.personInSpace || game.test ? '' : 'a person in space first'].filter(Boolean).join(', ');
}

function chooseMoonCrew() {
  const ready = game.crew.filter(crewReadyToFly);
  showDialog('WHO GOES TO THE MOON?',
    '<p>Pick a trained, fed and healthy crew member.</p>' +
    (ready.length ? '' : '<p class="red">Nobody is ready! Train someone with ASTRONAUT TRAINING, and make sure they are fed.</p>'),
    ready.map((c) => ({ label: `${c.name.replace('DR ', '').split(' ')[0]} ${starText(crewSkill(c))}`, onClick: () => { hideDialog(); moonMission(c); } }))
      .concat([{ label: 'CANCEL', onClick: hideDialog }]));
}

function moonMission(c) {
  game.ap -= 1;
  renderTopBar();
  setMode('flight');
  Launch.countdown(() => {
    setMode('fuelmix');
    FuelMix.start({
      title: 'MOON ROCKET LIFTOFF: FUEL MIX',
      onFinish: (liftoff) => {
        setMode('flight');
        Launch.start({
          liftoff, country: game.countryKey,
          fuelBonus: ((game.parts.engine.mk || 1) - 1) * 10,
          guidance: game.parts.guidance.quality + ((game.parts.guidance.mk || 1) - 1) * 15,
          tank: game.parts.tank.quality + ((game.parts.tank.mk || 1) - 1) * 15,
          onFinish: (outcome, stats) => {
            if (outcome !== 'orbit') { crewLaunchResult(outcome, stats, c); return; }   // the escape rocket brings them home
            moonCruise(c);
          },
        });
      },
    });
  });
}

function moonCruise(c) {
  const skill = crewSkill(c);
  setMode('cruise');
  MoonCruise.start({
    person: c, skill,
    onFinish: (cruise, madeIt) => {
      if (!madeIt) { moonComeHome(c, 'The ship was too badly dented by space rocks, so they turned back.'); return; }
      setMode('moonland');
      MoonLand.start({
        person: c, skill,
        onFinish: (land, landed) => {
          if (!landed) { moonComeHome(c, 'They aborted the landing and flew safely back to Earth.'); return; }
          setMode('moonwalk');
          MoonWalk.start({
            person: c, skill,
            onFinish: (walk, rocks) => {
              setMode('landing');
              Landing.start({ country: game.countryKey, animal: c, onFinish: (splash) => moonLanded(c, cruise, land, walk, splash, rocks) });
            },
          });
        },
      });
    },
  });
}

// The mission didn't land, but everyone gets home safely. Try again another time.
function moonComeHome(c, why) {
  const cost = 200;
  game.budget = Math.max(0, game.budget - cost);
  const lost = wearParts(1);
  logEvent('A Moon mission had to turn back. The crew got home safely.');
  setMode('base');
  renderTopBar();
  showDialog('MISSION ABORTED',
    `<p class="gold">${why}</p>` +
    `<p class="green">${c.name} splashed down safely. Everyone is fine.</p>` +
    `<p class="red">The mission cost ${game.me.money(cost)}.</p>` +
    (lost.length ? `<p class="red">Worn out: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : '') +
    '<p class="sky">Try the Moon again another time!</p>',
    [{ label: 'OK', onClick: hideDialog }]);
}

function moonLanded(c, cruise, land, walk, splash, rocks) {
  setMode('base');
  const first = !game.done.moonLanding;
  game.done.moonLanding = true;
  game.moonLandings = (game.moonLandings || 0) + 1;
  game.moonRocks = (game.moonRocks || 0) + rocks;
  c.flights = (c.flights || 0) + 1;
  c.full = Math.max(0, c.full - 30);
  const score = Math.round((cruise + land + walk + splash) / 4);
  const bonus = (first ? 1000 : 300) + score * 3;
  game.budget += bonus;
  game.progress = Math.min(100, game.progress + (first ? 20 : 4));
  for (const p of game.crew) p.mood = Math.min(100, p.mood + (first ? 30 : 8));
  for (const ally of Object.values(game.allies)) changeFriendship(ally, first ? 12 : 3);
  const lost = wearParts(1);
  // Moon rocks for the scientists: every 2 rocks = 1 season sooner (at least 1)
  const hadResearch = !!game.research.current;
  const saved = 1 + Math.floor(rocks / 2);
  const researchNote = cutResearch(saved);
  logEvent(`${c.name} walked on the Moon and brought home ${rocks} Moon rock${rocks === 1 ? '' : 's'}!`);
  const firstNote = practise(c, 'flying', score) + claimFirst('moon');
  renderTopBar();
  const name = c.name.replace('DR ', '');
  const headlines = first ? [`"${name} WALKS ON THE MOON!"`, `"${game.me.name} FLAG ON THE MOON!"`, '"THE WHOLE WORLD WATCHES!"']
    : [`"${name} BACK FROM THE MOON!"`];
  showDialog(first ? 'FIRST ON THE MOON!' : 'ANOTHER MOON LANDING!',
    '<div class="newspaper">' + headlines.map((h) => `<p>${h}</p>`).join('') + '</div>' +
    `<p>Trip ${cruise}% &middot; Landing ${land}% &middot; Moon walk ${walk}% &middot; Splashdown ${splash}%</p>` +
    `<p class="green">Leaders reward you with ${game.me.money(bonus)}!</p>` +
    (first ? '<p class="green">Your crew read the newspapers and cheer: everyone is much happier!</p>' +
      '<p class="sky">The whole world watched. Every friendly country likes you more (+12)!</p>' +
      '<p class="gold">&#9733; A big jump on the Mars bar!</p>' : '') +
    `<p class="sky">${rocks} Moon rock${rocks === 1 ? '' : 's'} for the scientists!</p>` +
    (researchNote ? `<p class="gold">${researchNote}</p>` : hadResearch ? `<p class="sky">Your research is ${saved} season${saved === 1 ? '' : 's'} sooner!</p>` : '') +
    (lost.length ? `<p class="red">Worn out after the flight: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : '') +
    firstNote,
    [{ label: 'HOORAY!', onClick: hideDialog }]);
}
