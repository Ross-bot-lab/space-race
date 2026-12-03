// landing.js: the LANDING mini game, "Safe Home".
// After an animal flight the capsule falls back to Earth.
// 1. It falls fast. Open the parachute when the height meter is in the GREEN band.
// 2. Then the wind pushes the capsule about. Steer (A/D, arrows or buttons)
//    to land on the target: a landing field (Soviet side) or a ship at sea (USA).
// The animal always comes home safe. A good landing just means a happier,
// healthier animal and better results.

const Landing = (function () {
  const GROUND = 100;
  const CHUTE_HIGH = 60, CHUTE_LOW = 40;       // the green band on the height meter
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let options = {}, running = false, stage = 'idle';
  let alt = 100, x = 80, targetX = 80, wind = 0, windTimer = 0, chuteScore = 0;
  let leftHeld = false, rightHeld = false, endTimer = 0, message = '';

  function openChute() {
    if (!running || stage !== 'falling') return;
    stage = 'drifting';
    if (alt <= CHUTE_HIGH && alt >= CHUTE_LOW) { chuteScore = 40; message = 'PERFECT CHUTE!'; }
    else if (alt > CHUTE_HIGH) { chuteScore = 20; message = 'A BIT EARLY...'; }
    else { chuteScore = Math.max(0, Math.round(40 * (alt - 20) / 20)); message = 'LATE CHUTE!'; }
  }
  document.addEventListener('keydown', (e) => {
    if (!running) return;
    if (e.key === ' ') { e.preventDefault(); openChute(); }
    if (['a', 'A', 'ArrowLeft'].includes(e.key)) { leftHeld = true; e.preventDefault(); }
    if (['d', 'D', 'ArrowRight'].includes(e.key)) { rightHeld = true; e.preventDefault(); }
  });
  document.addEventListener('keyup', (e) => {
    if (['a', 'A', 'ArrowLeft'].includes(e.key)) leftHeld = false;
    if (['d', 'D', 'ArrowRight'].includes(e.key)) rightHeld = false;
  });
  const hold = (id, set) => {
    const b = document.getElementById(id);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => set(false));
  };
  hold('landLeft', (v) => { leftHeld = v; });
  hold('landRight', (v) => { rightHeld = v; });
  document.getElementById('landChute').addEventListener('pointerdown', (e) => { e.preventDefault(); openChute(); });

  // opts.country, opts.animal, opts.onFinish(score 0-100)
  function start(opts) {
    options = opts;
    running = false;
    const sea = opts.country === 'usa';
    showDialog('SAFE HOME: LANDING',
      `<p>${opts.animal ? opts.animal.name : 'Your animal'} is coming home! Bring the capsule down gently.</p>` +
      howToPlay([
        'The capsule falls fast. Press <b>SPACE</b> or OPEN CHUTE when the height meter is in the <span class="green">green band</span>.',
        'Then steer with <b>A</b> and <b>D</b>, the arrow keys, or the buttons. The wind will push you about!',
        `Land on the ${sea ? 'recovery ship' : 'landing field'} (the flashing target).`,
        'A good chute plus a landing on target = a perfect landing.',
      ], (c) => {
        c.fillStyle = sea ? '#2a5a9e' : '#7f8a50'; c.fillRect(0, 20, 64, 4);
        c.fillStyle = '#ffd166'; c.fillRect(40, 19, 10, 2);
        c.fillStyle = '#ff6b6b'; c.fillRect(20, 2, 12, 3);
        c.fillStyle = '#c9cde0'; c.fillRect(22, 5, 1, 4); c.fillRect(29, 5, 1, 4); c.fillRect(23, 9, 6, 5);
        c.fillStyle = '#3ddc84'; c.fillRect(58, 6, 3, 6);
      }),
      [{ label: 'START LANDING', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'SAFE HOME: LANDING';
    stage = 'falling'; running = true;
    alt = 100; x = 30 + Math.random() * 90; targetX = 25 + Math.random() * 95;
    wind = 0; windTimer = 0; chuteScore = 0; endTimer = 0; message = 'OPEN THE CHUTE IN THE GREEN!';
    leftHeld = rightHeld = false;
  }

  function finish() {
    running = false;
    const miss = Math.abs(x - targetX);
    const aimScore = Math.max(0, Math.round(60 * (1 - miss / 50)));
    options.onFinish(Math.min(100, chuteScore + aimScore));
  }

  function update(dt) {
    if (!running) return;
    if (stage === 'falling') {
      alt -= 8 * dt;
      if (alt <= 20) { openChute(); message = 'THE CHUTE OPENED BY ITSELF!'; }
    } else if (stage === 'drifting') {
      alt -= 3.5 * dt;
      windTimer -= dt;
      if (windTimer <= 0) { wind = (Math.random() * 2 - 1) * 14; windTimer = 1.5 + Math.random() * 1.5; }
      x += (wind + (rightHeld ? 26 : 0) - (leftHeld ? 26 : 0)) * dt;
      x = Math.max(8, Math.min(138, x));     // stay left of the height meter
      if (alt <= 0) {
        alt = 0; stage = 'landed'; endTimer = 1.4;
        const miss = Math.abs(x - targetX);
        message = miss < 8 ? 'BULLSEYE! SAFE HOME!' : miss < 25 ? 'SAFE HOME!' : 'SAFE, BUT A LONG WAY OFF!';
      }
    } else if (stage === 'landed') {
      endTimer -= dt;
      if (endTimer <= 0) finish();
    }
  }

  function draw() {
    const t = performance.now() / 1000;
    const sea = options.country === 'usa';
    // sky, getting lighter lower down
    for (let y = 0; y < GROUND; y += 4) {
      const k = y / GROUND;
      ctx.fillStyle = `rgb(${Math.round(40 + k * 60)},${Math.round(70 + k * 90)},${Math.round(140 + k * 80)})`;
      ctx.fillRect(0, y, W, 4);
    }
    // the ground or the sea
    ctx.fillStyle = sea ? '#2a5a9e' : '#7f8a50'; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = sea ? '#4da3ff' : '#9aa56a';
    for (let i = 0; i < W; i += 10) ctx.fillRect((i + Math.floor(t * (sea ? 6 : 0))) % W, GROUND + 3, 4, 1);
    // the target: a recovery ship, or a landing field with a flag
    const blink = Math.floor(t * 3) % 2;
    if (sea) {
      ctx.fillStyle = '#4a5470'; ctx.fillRect(targetX - 10, GROUND - 3, 20, 4);
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(targetX - 4, GROUND - 7, 8, 4);
    } else {
      ctx.fillStyle = '#c9a15a'; ctx.fillRect(targetX - 10, GROUND, 20, 2);
      ctx.fillStyle = '#e8e6ff'; ctx.fillRect(targetX + 8, GROUND - 8, 1, 8);
      ctx.fillStyle = '#d7263d'; ctx.fillRect(targetX + 9, GROUND - 8, 4, 3);
    }
    if (blink) { ctx.fillStyle = '#ffd166'; ctx.fillRect(targetX - 1, GROUND - 14, 2, 4); }
    // the capsule: y follows height
    const cy = Math.round(8 + (100 - alt) / 100 * (GROUND - 18));
    const cx = Math.round(x);
    if (stage !== 'falling') {                 // the parachute
      ctx.fillStyle = '#ff6b6b'; ctx.fillRect(cx - 9, cy - 16, 18, 4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 3, cy - 16, 6, 4);
      ctx.fillStyle = '#e8e6ff'; ctx.fillRect(cx - 8, cy - 12, 1, 6); ctx.fillRect(cx + 7, cy - 12, 1, 6);
    } else if (Math.floor(t * 10) % 2) {       // hot from coming back through the air
      ctx.fillStyle = '#ff8c42'; ctx.fillRect(cx - 4, cy + 7, 8, 2);
    }
    ctx.fillStyle = '#1a1426'; ctx.fillRect(cx - 6, cy - 6, 12, 13);
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(cx - 5, cy - 5, 10, 11);
    ctx.fillStyle = '#4da3ff'; ctx.fillRect(cx - 2, cy - 2, 4, 3);
    // height meter with the green band
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(150, 8, 6, 82);
    const band = (a) => Math.round(8 + (100 - a) / 100 * 82);
    ctx.fillStyle = '#3ddc84'; ctx.fillRect(151, band(CHUTE_HIGH), 4, band(CHUTE_LOW) - band(CHUTE_HIGH));
    ctx.fillStyle = '#ffd166'; ctx.fillRect(148, band(alt) - 1, 10, 2);
    // wind arrow
    if (stage === 'drifting' && Math.abs(wind) > 3) {
      ctx.fillStyle = '#e8e6ff';
      const dir = Math.sign(wind);
      ctx.fillRect(12, 12, 12, 1);
      ctx.fillRect(dir > 0 ? 22 : 12, 11, 2, 3);
    }
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText(message, 74, 30);
    ctx.textAlign = 'left';
    timerEl.textContent = '';
    qualityEl.textContent = `HEIGHT ${Math.max(0, Math.round(alt * 100))} M`;
  }

  return { start, update, draw };
})();
