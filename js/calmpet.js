// calmpet.js: the CALM PET mini game, "The Spinning Chair".
// Space flight is shaky and loud, so animals train in a spinning chair
// (a centrifuge). The pod goes round and round, faster and faster.
// Each time it passes the green PAT ZONE at the bottom, press PAT
// (SPACE, click, or the button) to give your animal a pat and a treat.
// Good timing keeps them calm. Missing the zone, or patting at the wrong
// moment, makes them nervous. Stay calm for 20 seconds!

const CalmPet = (function () {
  const TIME = 20;
  const CX = 80, CY = 52, ARM = 30;            // the centre of the chair and the arm length
  const ZONE_ANGLE = Math.PI / 2;              // straight down
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let options = {}, running = false;
  let time = 0, angle = 0, speed = 0, calm = 70, zoneWidth = 0.42;
  let pattedThisPass = false, wasInZone = false;
  let popups = [];                             // little hearts and "!" marks that float up

  function inZone() {
    let d = ((angle - ZONE_ANGLE) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    return Math.abs(d) < zoneWidth;
  }
  function podPos() { return { x: CX + Math.cos(angle) * ARM, y: CY + Math.sin(angle) * ARM }; }
  function pop(text, color) { const p = podPos(); popups.push({ x: p.x, y: p.y - 8, text, color, life: 0.8 }); }

  function pat() {
    if (!running) return;
    if (inZone() && !pattedThisPass) {
      pattedThisPass = true;
      calm = Math.min(100, calm + 7);
      pop('♥', '#ff6b8a');
    } else {
      calm = Math.max(0, calm - 6);            // patting at the wrong moment startles them
      pop('!', '#ffd166');
    }
  }
  document.addEventListener('keydown', (e) => {
    if (running && e.key === ' ') { e.preventDefault(); if (!e.repeat) pat(); }
  });
  document.getElementById('patBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); pat(); });
  canvas.addEventListener('pointerdown', () => { if (running) pat(); });

  // opts.animal: the animal training, opts.hungry: hungry animals scare more easily
  // opts.onFinish(score): 0 to 100
  function start(opts) {
    options = opts;
    running = false;
    const a = opts.animal || { name: 'PIP', kind: 'mouse' };
    showDialog(opts.title || 'TRAINING: THE SPINNING CHAIR',
      `<p>Time for <span class="gold">${a.name}</span> to train for space!</p>` +
      howToPlay([
        'The spinning chair goes round and round, <span class="gold">faster and faster</span>.',
        'When the pod passes the <span class="green">green PAT ZONE</span> at the bottom, press <b>SPACE</b>, click, or press PAT.',
        'One pat each time round. Patting at the wrong moment, or missing a turn, makes your animal nervous.',
        `Keep the CALM bar up for ${TIME} seconds!`,
      ], (c) => {
        c.fillStyle = '#4a5470'; c.fillRect(30, 11, 2, 2);
        c.fillStyle = '#8a8fb0'; c.fillRect(31, 12, 14, 1);
        c.fillStyle = '#3ddc84'; c.fillRect(22, 20, 20, 2);
        c.fillStyle = '#c9cde0'; c.fillRect(43, 9, 7, 7);
        c.fillStyle = '#ff6b8a'; c.fillRect(46, 3, 2, 2); c.fillRect(48, 3, 2, 2); c.fillRect(47, 5, 2, 1);
      }) +
      (opts.hungry ? '<p class="red">This animal is hungry, so the pat zone is smaller!</p>' : ''),
      [{ label: 'START SPINNING', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'TRAINING: SPINNING CHAIR';
    time = 0; angle = -Math.PI / 2; speed = 1.6; calm = 70; popups = [];
    zoneWidth = options.hungry ? 0.3 : 0.42;
    pattedThisPass = false; wasInZone = false;
    running = true;
  }

  function finish() {
    running = false;
    // finishing the whole spin counts most; calm at the end decides the rest
    const score = time >= TIME ? Math.round(30 + calm * 0.7) : Math.round(time / TIME * 30);
    setTimeout(() => options.onFinish(Math.min(100, score)), 700);
  }

  function update(dt) {
    for (const p of popups) { p.life -= dt; p.y -= dt * 12; }
    popups = popups.filter((p) => p.life > 0);
    if (!running) return;
    time += dt;
    speed = 1.6 + time / TIME * 2.6;          // spins faster and faster
    angle += speed * dt;
    const now = inZone();
    if (wasInZone && !now) {                   // the pod just left the zone
      if (!pattedThisPass) { calm = Math.max(0, calm - 9); pop('!', '#ff6b6b'); }
      pattedThisPass = false;
    }
    wasInZone = now;
    if (calm <= 0) { calm = 0; finish(); }     // too scared: the trainers stop the chair (the animal is fine!)
    else if (time >= TIME) finish();
  }

  function draw() {
    const t = performance.now() / 1000;
    // the training room
    ctx.fillStyle = '#1c2238'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#222842'; for (let x = 0; x < W; x += 16) ctx.fillRect(x, 0, 1, 100);
    ctx.fillStyle = '#2e3449'; ctx.fillRect(0, 100, W, 20);
    // the pat zone, a green arc under the chair
    ctx.fillStyle = '#3ddc84';
    for (let a = ZONE_ANGLE - zoneWidth; a <= ZONE_ANGLE + zoneWidth; a += 0.02) {
      ctx.fillRect(Math.round(CX + Math.cos(a) * (ARM + 9)), Math.round(CY + Math.sin(a) * (ARM + 9)), 2, 2);
    }
    // the circle the pod travels
    ctx.fillStyle = '#333b5c';
    for (let a = 0; a < Math.PI * 2; a += 0.05) ctx.fillRect(Math.round(CX + Math.cos(a) * ARM), Math.round(CY + Math.sin(a) * ARM), 1, 1);
    // the central post and arm
    ctx.fillStyle = '#4a5470'; ctx.fillRect(CX - 3, CY, 6, 100 - CY);
    const p = podPos();
    ctx.fillStyle = '#8a8fb0';
    for (let i = 0; i <= ARM; i += 1) ctx.fillRect(Math.round(CX + Math.cos(angle) * i), Math.round(CY + Math.sin(angle) * i), 2, 2);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(CX - 2, CY - 2, 4, 4);
    // the pod with the animal inside
    const a = options.animal || { kind: 'mouse' };
    ctx.fillStyle = '#1a1426'; ctx.fillRect(Math.round(p.x) - 9, Math.round(p.y) - 8, 18, 16);
    ctx.fillStyle = inZone() && running ? '#c8ffe0' : '#c9cde0'; ctx.fillRect(Math.round(p.x) - 8, Math.round(p.y) - 7, 16, 14);
    const sp = ANIMAL_SPRITES[a.kind];
    const shiver = calm < 35 && Math.floor(t * 12) % 2 ? 1 : 0;   // a nervous animal shivers
    drawAnimal(ctx, a.kind, Math.round(p.x) - Math.floor(sp.rows[0].length / 2) + shiver, Math.round(p.y) - Math.floor(sp.rows.length / 2), 1);
    // popups
    ctx.font = '8px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    for (const q of popups) { ctx.fillStyle = q.color; ctx.fillText(q.text, Math.round(q.x), Math.round(q.y)); }
    // the calm bar
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(10, 106, 140, 8);
    ctx.fillStyle = calm > 60 ? '#3ddc84' : calm > 30 ? '#ffd166' : '#ff6b6b';
    ctx.fillRect(11, 107, Math.round(138 * calm / 100), 6);
    ctx.textAlign = 'left';
    timerEl.textContent = Math.max(0, Math.ceil(TIME - time));
    qualityEl.textContent = `CALM ${Math.round(calm)}%`;
  }

  return { start, update, draw };
})();
