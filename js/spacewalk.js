// spacewalk.js: the SPACEWALK mini game.
// Your astronaut floats outside the capsule on a safety line!
// Use the jetpack (arrow keys, WASD, or the buttons) to fly to the
// three loose panels on the capsule and fix them, then get back to the
// hatch before your air runs out. In space you keep drifting, so go gently!

const Spacewalk = (function () {
  const HATCH = { x: 40, y: 60 };
  const LINE = 70;                         // how far the safety line reaches
  const PUSH = 34;                         // jetpack strength
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let options = {}, running = false;
  let x = 0, y = 0, vx = 0, vy = 0, air = 0, airMax = 0, panels = [], fixed = 0, stage = 'idle', endTimer = 0, message = '';
  const held = { up: false, down: false, left: false, right: false };

  const KEYS = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  document.addEventListener('keydown', (e) => {
    if (running && KEYS[e.key]) { held[KEYS[e.key]] = true; e.preventDefault(); }
  });
  document.addEventListener('keyup', (e) => { if (KEYS[e.key]) held[KEYS[e.key]] = false; });
  document.querySelectorAll('#walkControls button').forEach((btn) => {
    const dir = btn.dataset.dir;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); held[dir] = true; });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, () => { held[dir] = false; });
  });

  // opts.person, opts.skill (1-5: more air for better astronauts), opts.onFinish(score 0-100)
  function start(opts) {
    options = opts;
    running = false;
    showDialog('SPACEWALK!',
      `<p class="gold">${opts.person ? opts.person.name : 'Your astronaut'} opens the hatch and floats outside!</p>` +
      howToPlay([
        'Use the jetpack: <b>arrow keys</b>, <b>WASD</b>, or the buttons.',
        'In space you <span class="gold">keep drifting</span> after you push, so push gently and push the other way to stop.',
        'Fly to the three <span class="red">flashing loose panels</span> on the capsule to fix them.',
        'Then get back to the <span class="green">hatch</span> before your AIR runs out!',
      ], (c) => {
        c.fillStyle = '#c9cde0'; c.fillRect(4, 6, 26, 14);
        c.fillStyle = '#1a1426'; c.fillRect(8, 10, 5, 6);
        c.fillStyle = '#ff6b6b'; c.fillRect(22, 8, 4, 3);
        c.fillStyle = '#e8e6ff'; c.fillRect(44, 8, 6, 8);
        c.fillStyle = '#ffd166'; for (let i = 0; i < 12; i++) c.fillRect(12 + i * 3, 13 - Math.round(Math.sin(i / 2)), 2, 1);
      }),
      [{ label: 'OPEN THE HATCH', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'SPACEWALK';
    x = HATCH.x; y = HATCH.y; vx = 0; vy = 0;
    airMax = 30 + (options.skill || 3) * 3;
    air = airMax;
    panels = [
      { x: 70, y: 38, done: false },
      { x: 104, y: 74, done: false },
      { x: 132, y: 46, done: false },
    ].sort(() => Math.random() - 0.5);
    fixed = 0; stage = 'walk'; endTimer = 0; message = 'FIX THE 3 LOOSE PANELS!';
    for (const k of Object.keys(held)) held[k] = false;
    running = true;
  }

  function finish(back) {
    running = false;
    // fixing panels counts most; getting back in safely adds a bonus
    const score = Math.round(fixed / 3 * 70 + (back ? 15 + 15 * air / airMax : 0));
    options.onFinish(Math.min(100, score));
  }

  function update(dt) {
    if (!running) return;
    if (stage === 'done') { endTimer -= dt; if (endTimer <= 0) finish(message.startsWith('SAFE')); return; }
    air -= dt;
    vx += ((held.right ? 1 : 0) - (held.left ? 1 : 0)) * PUSH * dt;
    vy += ((held.down ? 1 : 0) - (held.up ? 1 : 0)) * PUSH * dt;
    vx *= 0.995; vy *= 0.995;                              // a tiny bit of slowing down
    x += vx * dt; y += vy * dt;
    // the safety line stops you floating away
    const dx = x - HATCH.x, dy = y - HATCH.y, dist = Math.hypot(dx, dy);
    if (dist > LINE * 1.6) { x = HATCH.x + dx / dist * LINE * 1.6; y = HATCH.y + dy / dist * LINE * 1.6; vx *= -0.3; vy *= -0.3; }
    x = Math.max(6, Math.min(154, x)); y = Math.max(10, Math.min(110, y));
    for (const p of panels) {
      if (!p.done && Math.hypot(p.x - x, p.y - y) < 8) { p.done = true; fixed += 1; message = fixed < 3 ? `PANEL FIXED! ${3 - fixed} TO GO` : 'ALL FIXED! BACK TO THE HATCH!'; }
    }
    if (fixed === 3 && Math.hypot(x - HATCH.x, y - HATCH.y) < 8) { stage = 'done'; endTimer = 1.2; message = 'SAFE INSIDE! GREAT WORK!'; }
    else if (air <= 0) {
      air = 0; stage = 'done'; endTimer = 1.5;
      message = 'LOW AIR! THE LINE PULLS YOU IN.';           // the safety line reels them back: they're fine
    }
  }

  function draw() {
    const t = performance.now() / 1000;
    ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
    // stars and the Earth below
    ctx.fillStyle = '#e8e6ff';
    for (let i = 0; i < 30; i++) ctx.fillRect((i * 97 + (i * i * 13) % 41) % W, (i * 61 + (i * i * 7) % 23) % 100, 1, 1);
    ctx.fillStyle = '#2a5a9e';
    for (let i = 0; i < W; i++) { const h = 14 - Math.round(Math.pow((i - 80) / 80, 2) * 8); ctx.fillRect(i, H - h, 1, h); }
    ctx.fillStyle = '#3a8a4a'; ctx.fillRect(30, 112, 20, 3); ctx.fillRect(96, 110, 26, 4);
    // the capsule: a big cone lying on its side
    ctx.fillStyle = '#1a1426'; ctx.fillRect(24, 30, 124, 56);
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(25, 31, 122, 54);
    ctx.fillStyle = '#8a8fb0'; for (let px = 30; px < 146; px += 12) ctx.fillRect(px, 31, 1, 54);
    // the hatch
    ctx.fillStyle = '#1a1426'; ctx.fillRect(HATCH.x - 7, HATCH.y - 8, 14, 16);
    ctx.fillStyle = fixed === 3 && Math.floor(t * 3) % 2 ? '#3ddc84' : '#2a3352'; ctx.fillRect(HATCH.x - 6, HATCH.y - 7, 12, 14);
    // the loose panels
    for (const p of panels) {
      if (p.done) { ctx.fillStyle = '#9be7ff'; ctx.fillRect(p.x - 4, p.y - 3, 8, 6); continue; }
      const wobble = Math.floor(t * 6) % 2;
      ctx.fillStyle = '#ff6b6b'; ctx.fillRect(p.x - 4 + wobble, p.y - 3 - wobble, 8, 6);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(p.x - 1, p.y - 7, 2, 2);
    }
    // the safety line (a gentle curve from the hatch to the astronaut)
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i <= 20; i++) {
      const k = i / 20;
      const lx = HATCH.x + (x - HATCH.x) * k, ly = HATCH.y + (y - HATCH.y) * k + Math.sin(k * Math.PI) * 6;
      ctx.fillRect(Math.round(lx), Math.round(ly), 1, 1);
    }
    // the astronaut in an orange suit with a jetpack
    const ax = Math.round(x), ay = Math.round(y);
    ctx.fillStyle = '#1a1426'; ctx.fillRect(ax - 4, ay - 6, 8, 12);
    ctx.fillStyle = '#ff8c42'; ctx.fillRect(ax - 3, ay - 5, 6, 10);          // a bright orange suit
    ctx.fillStyle = '#ffd166'; ctx.fillRect(ax - 2, ay - 4, 4, 3);       // gold visor
    ctx.fillStyle = '#8a8fb0'; ctx.fillRect(ax - 5, ay - 2, 1, 5);
    if (held.left || held.right || held.up || held.down) {               // jetpack puffs
      ctx.fillStyle = '#9be7ff';
      if (held.right) ctx.fillRect(ax - 7, ay, 2, 1);
      if (held.left) ctx.fillRect(ax + 5, ay, 2, 1);
      if (held.up) ctx.fillRect(ax, ay + 7, 1, 2);
      if (held.down) ctx.fillRect(ax, ay - 8, 1, 2);
    }
    // the air bar
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(8, 6, 60, 5);
    ctx.fillStyle = air / airMax > 0.3 ? '#9be7ff' : '#ff6b6b';
    ctx.fillRect(9, 7, Math.round(58 * air / airMax), 3);
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText(message, 86, 24);
    ctx.textAlign = 'left';
    timerEl.textContent = 'AIR ' + Math.max(0, Math.ceil(air));
    qualityEl.textContent = `PANELS ${fixed}/3`;
  }

  return { start, update, draw };
})();
