// simulator.js: the ASTRONAUT TRAINING mini game, "Flight Simulator".
// A pretend capsule control panel. Warning lights flash on: FUEL, AIR,
// POWER and HEAT. Flip the matching switch (keys 1 2 3 4, click, or the
// buttons) before the light's timer runs out. Wrong switches cost points.
// It gets faster, and later two lights can be on at once. 25 seconds.

const Simulator = (function () {
  const TIME = 25;
  const SYSTEMS = [
    { name: 'FUEL',  color: '#ff8c42' },
    { name: 'AIR',   color: '#9be7ff' },
    { name: 'POWER', color: '#ffd166' },
    { name: 'HEAT',  color: '#ff4d5e' },
  ];
  const SPOTS = [{ x: 26 }, { x: 62 }, { x: 98 }, { x: 134 }];
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let options = {}, running = false;
  let time = 0, alarms = [], spawnTimer = 0, hits = 0, misses = 0, wrong = 0, window_ = 2;
  let flashes = [];            // little "OK!" or "X" marks

  function flip(i) {
    if (!running) return;
    const a = alarms.find((al) => al.i === i);
    if (a) {
      alarms = alarms.filter((al) => al !== a);
      hits += 1;
      flashes.push({ i, text: 'OK!', color: '#3ddc84', life: 0.6 });
    } else {
      wrong += 1;
      flashes.push({ i, text: 'X', color: '#ff6b6b', life: 0.6 });
    }
  }
  document.addEventListener('keydown', (e) => {
    const i = ['1', '2', '3', '4'].indexOf(e.key);
    if (i >= 0 && running) { e.preventDefault(); flip(i); }
  });
  document.querySelectorAll('#simControls button').forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); flip(i); });
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!running) return;
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width * W, y = (e.clientY - box.top) / box.height * H;
    if (y < 50 || y > 100) return;
    SPOTS.forEach((s, i) => { if (Math.abs(x - s.x) < 15) flip(i); });
  });

  // opts.person: who is training, opts.skill: 1-5 stars (more time per light)
  // opts.onFinish(score 0-100)
  function start(opts) {
    options = opts;
    running = false;
    showDialog('ASTRONAUT TRAINING',
      `<p><span class="gold">${opts.person ? opts.person.name : 'Your astronaut'}</span> climbs into the flight simulator.</p>` +
      howToPlay([
        'Warning lights flash on: <span class="gold">FUEL, AIR, POWER</span> and <span class="red">HEAT</span>.',
        'Flip the matching switch before its timer runs out: press <b>1 2 3 4</b>, click the switch, or use the buttons.',
        'Flipping the wrong switch costs points. It gets faster, and later two lights come on at once!',
        `Keep the capsule safe for ${TIME} seconds. 50% or more passes training.`,
      ], (c) => {
        SYSTEMS.forEach((s, i) => {
          c.fillStyle = i === 3 ? s.color : '#3a3352'; c.fillRect(6 + i * 15, 3, 9, 6);
          c.fillStyle = '#8a8fb0'; c.fillRect(9 + i * 15, 12, 3, 9);
          c.fillStyle = '#e8e6ff'; c.fillRect(9 + i * 15, i === 3 ? 12 : 17, 3, 4);
        });
      }) +
      (opts.skill ? `<p>Skill: <span class="gold">${starText(opts.skill)}</span> (more stars = more time to react)</p>` : ''),
      [{ label: 'START TRAINING', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'TRAINING: FLIGHT SIMULATOR';
    time = 0; alarms = []; flashes = []; spawnTimer = 0.8; hits = misses = wrong = 0;
    window_ = 1.4 + (options.skill || 3) * 0.2;      // seconds to react
    running = true;
  }

  function finish() {
    running = false;
    const tries = hits + misses + wrong;
    const score = tries ? Math.round(100 * hits / tries) : 0;
    setTimeout(() => options.onFinish(score), 600);
  }

  function update(dt) {
    for (const f of flashes) f.life -= dt;
    flashes = flashes.filter((f) => f.life > 0);
    if (!running) return;
    time += dt;
    const k = time / TIME;
    for (const a of alarms) a.left -= dt;
    for (const a of alarms.filter((al) => al.left <= 0)) {
      misses += 1;
      flashes.push({ i: a.i, text: 'MISS', color: '#ff6b6b', life: 0.7 });
    }
    alarms = alarms.filter((al) => al.left > 0);
    spawnTimer -= dt;
    const maxOn = k > 0.5 ? 2 : 1;
    if (spawnTimer <= 0 && alarms.length < maxOn) {
      const free = [0, 1, 2, 3].filter((i) => !alarms.some((al) => al.i === i));
      const i = free[Math.floor(Math.random() * free.length)];
      const life = window_ * (1 - k * 0.35);            // faster as it goes on
      alarms.push({ i, left: life, life });
      spawnTimer = 0.5 + Math.random() * (1.1 - k * 0.5);
    }
    if (time >= TIME) finish();
  }

  function draw() {
    const t = performance.now() / 1000;
    // the inside of a capsule
    ctx.fillStyle = '#1a1f33'; ctx.fillRect(0, 0, W, H);
    // a little window showing pretend Earth
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(60, 6, 40, 30);
    ctx.fillStyle = '#2a5a9e'; ctx.fillRect(62, 22, 36, 12);
    ctx.fillStyle = '#3a8a4a'; ctx.fillRect(66 + Math.floor(t * 4) % 24, 24, 8, 3);
    ctx.fillStyle = '#e8e6ff'; ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillText('SIM', 80, 16);
    // the control panel
    ctx.fillStyle = '#4a5470'; ctx.fillRect(4, 44, 152, 60);
    ctx.fillStyle = '#3a4560'; ctx.fillRect(4, 44, 152, 3);
    SYSTEMS.forEach((s, i) => {
      const x = SPOTS[i].x;
      const a = alarms.find((al) => al.i === i);
      const on = a && Math.floor(t * 8) % 2 === 0;
      ctx.fillStyle = '#1a1426'; ctx.fillRect(x - 13, 50, 26, 12);
      ctx.fillStyle = a ? (on ? '#ffffff' : s.color) : '#2a2440'; ctx.fillRect(x - 12, 51, 24, 10);
      ctx.fillStyle = a ? '#1a1426' : '#6a6480'; ctx.fillText(s.name, x, 59);
      if (a) {                                       // the timer bar under the light
        ctx.fillStyle = '#0b0f1a'; ctx.fillRect(x - 12, 64, 24, 3);
        ctx.fillStyle = a.left / a.life > 0.35 ? '#3ddc84' : '#ff6b6b';
        ctx.fillRect(x - 12, 64, Math.round(24 * a.left / a.life), 3);
      }
      // the switch
      ctx.fillStyle = '#1a1426'; ctx.fillRect(x - 4, 72, 8, 18);
      ctx.fillStyle = '#8a8fb0'; ctx.fillRect(x - 3, 73, 6, 16);
      ctx.fillStyle = '#e8e6ff'; ctx.fillRect(x - 3, a ? 74 : 82, 6, 6);
      ctx.fillStyle = '#c9cde0'; ctx.fillText(String(i + 1), x, 99);
    });
    for (const f of flashes) {
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, SPOTS[f.i].x, 46 - (0.7 - f.life) * 10);
    }
    ctx.textAlign = 'left';
    timerEl.textContent = Math.max(0, Math.ceil(TIME - time));
    qualityEl.textContent = `OK ${hits}  MISSED ${misses + wrong}`;
  }

  return { start, update, draw };
})();
