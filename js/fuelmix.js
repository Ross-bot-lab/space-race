// fuelmix.js: the FUEL MIX mini game.
// The green section moves around. Keep the needle in it!
// Other code starts it with FuelMix.start(...) and gets the score back.

const FuelMix = (function () {
  // Numbers you can tweak to make the game easier or harder
  const TEST_LENGTH = 30;      // seconds the engine test lasts
  const SECTIONS = 10;         // the bar is split into this many sections
  const FIRST_REPEAT = 0.35;   // when you hold a button: wait this long before the 2nd step
  const HOLD_REPEAT = 0.18;    // ...then step again this often (seconds)
  const ZONE_MOVE_START = 1.6; // seconds between green zone moves at the start
  const ZONE_MOVE_END = 1.1;   // ...and at the end (it speeds up a little)

  const PIXEL = 2;

  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  // ---------- State ----------
  let running = false;
  let time = 0, needle = 4, zone = 5, zoneTimer = 0, greenTime = 0;
  let fuelHeld = false, oxyHeld = false, fuelTimer = -2, oxyTimer = -2;
  let options = {};   // what the caller asked for (title, what to do at the end)

  // ---------- Controls ----------
  function isFuelKey(e) { return e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft'; }
  function isOxyKey(e) { return e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight'; }
  document.addEventListener('keydown', (e) => {
    if (isFuelKey(e)) fuelHeld = true;
    if (isOxyKey(e)) oxyHeld = true;
  });
  document.addEventListener('keyup', (e) => {
    if (isFuelKey(e)) fuelHeld = false;
    if (isOxyKey(e)) oxyHeld = false;
  });
  function holdButton(id, setHeld) {
    const btn = document.getElementById(id);
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); setHeld(true); });
    btn.addEventListener('pointerup', () => setHeld(false));
    btn.addEventListener('pointerleave', () => setHeld(false));
    btn.addEventListener('pointercancel', () => setHeld(false));
  }
  holdButton('fuelBtn', (v) => { fuelHeld = v; });
  holdButton('oxyBtn', (v) => { oxyHeld = v; });

  // ---------- Start: show the instructions, then run the test ----------
  // opts.title  : words at the top, e.g. 'BUILD ENGINE MK1'
  // opts.onFinish(quality) : called with a score from 0 to 100
  function start(opts) {
    options = opts;
    running = false;
    time = 0;
    showDialog(opts.title || 'FUEL MIX',
      howToPlay([
        'The <span class="green">GREEN</span> section is the perfect fuel mix. It moves around!',
        'Press <b>A</b> or <b>FUEL</b> to move the needle left. Press <b>D</b> or <b>OXYGEN</b> to move it right. Hold to keep moving.',
        'Keep the needle in the green for as long as you can. More time in the green = a better engine.',
      ], (c) => {
        for (let i = 0; i < 10; i++) {               // the 10-section bar
          c.fillStyle = i === 5 || i === 6 ? '#3ddc84' : '#2a3352';
          c.fillRect(2 + i * 6, 8, 5, 8);
        }
        c.fillStyle = '#ffffff';                     // the needle, inside the green
        c.fillRect(37, 5, 2, 14);
        c.fillStyle = '#ffd166';                     // arrows: left and right
        c.fillRect(24, 20, 6, 1); c.fillRect(25, 19, 1, 3);
        c.fillRect(46, 20, 6, 1); c.fillRect(50, 19, 1, 3);
      }) +
      (opts.hungry ? '<p class="red">Your engineer is hungry or unhappy and works slower: the green zone moves faster!</p>' : ''),
      [{ label: 'START TEST', onClick: begin }]);
  }

  let speed = 1;          // 1 = normal; bigger = the green zone moves faster
  function begin() {
    hideDialog();
    speed = (options.hungry ? 1.35 : 1) * (1.15 - (options.skill || 3) * 0.05);   // better builders: a slower zone
    document.getElementById('hudTitle').textContent = 'ENGINE TEST: FUEL MIX';
    running = true;
    time = 0;
    needle = 4;
    zone = 5;
    zoneTimer = ZONE_MOVE_START;
    greenTime = 0;
    fuelTimer = -2;
    oxyTimer = -2;
  }

  // ---------- Update: move everything forward by "dt" seconds ----------
  function update(dt) {
    updateStars(dt, true);
    if (!running) return;

    time += dt;
    const progress = Math.min(time / TEST_LENGTH, 1);

    // The green zone hops one section left or right every so often
    zoneTimer -= dt;
    if (zoneTimer <= 0) {
      zone += Math.random() < 0.5 ? -1 : 1;
      if (zone < 0) zone = 1;                 // bounce off the ends
      if (zone > SECTIONS - 1) zone = SECTIONS - 2;
      zoneTimer = (ZONE_MOVE_START + (ZONE_MOVE_END - ZONE_MOVE_START) * progress) / speed;
    }

    // Your buttons: a tap moves one section, holding keeps stepping
    if (fuelHeld) {
      fuelTimer -= dt;
      if (fuelTimer <= 0) { needle -= 1; fuelTimer = fuelTimer < -1 ? FIRST_REPEAT : HOLD_REPEAT; }
    } else fuelTimer = -2;                    // -2 means "just pressed": step straight away
    if (oxyHeld) {
      oxyTimer -= dt;
      if (oxyTimer <= 0) { needle += 1; oxyTimer = oxyTimer < -1 ? FIRST_REPEAT : HOLD_REPEAT; }
    } else oxyTimer = -2;
    needle = Math.max(0, Math.min(SECTIONS - 1, needle));

    if (needle === zone) greenTime += dt;
    if (time >= TEST_LENGTH) finish();
  }

  function finish() {
    running = false;
    const quality = Math.round((greenTime / TEST_LENGTH) * 100);
    options.onFinish(quality);
  }

  // ---------- Draw ----------
  function draw() {
    drawSpace();

    const off = Math.abs(needle - zone);      // how many sections away from green
    const good = running ? Math.max(0, 1 - off / 3) : 0.6;

    // Engine (wobbles a pixel while running, just for looks)
    const shakeX = running ? Math.round((Math.random() - 0.5) * 2) : 0;
    const engineLeft = W / 2 - (ENGINE[0].length * PIXEL) / 2 + shakeX;
    const engineTop = 44;
    const flameTop = engineTop + ENGINE.length * PIXEL;

    // Flame: long and blue-white when the mix is good, short and red when bad
    if (running) {
      const length = 6 + Math.floor(good * 34 + Math.random() * 4);
      for (let y = 0; y < length; y++) {
        const t = y / length;
        const width = Math.max(2, Math.round((1 - t) * 26 * (0.6 + good * 0.4)));
        let color;
        if (good > 0.7) color = t < 0.3 ? '#ffffff' : t < 0.6 ? '#9be7ff' : '#6a4cff';
        else if (good > 0.35) color = t < 0.3 ? '#fff3b0' : t < 0.6 ? '#ffd166' : '#ff8c42';
        else color = t < 0.4 ? '#ff8c42' : '#d7263d';
        ctx.fillStyle = color;
        const jitter = Math.round((Math.random() - 0.5) * 2);
        ctx.fillRect(Math.round(W / 2 - width / 2) + jitter, flameTop + y, width, 1);
      }
    }
    drawSprite(ENGINE, ENGINE_COLORS, engineLeft, engineTop, PIXEL);

    // Gauge: dark bar split into sections, one green section, yellow needle
    const gx = 20, gy = 22, gw = 120, gh = 8;
    const cell = gw / SECTIONS;
    ctx.fillStyle = '#6a4cff';
    ctx.fillRect(gx - 1, gy - 1, gw + 2, gh + 2);
    ctx.fillStyle = '#1b1240';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.fillStyle = '#3ddc84';
    ctx.fillRect(gx + zone * cell, gy, cell, gh);
    ctx.fillStyle = '#6a4cff';
    for (let i = 1; i < SECTIONS; i++) ctx.fillRect(gx + i * cell, gy, 1, gh);
    const nx = Math.round(gx + needle * cell + cell / 2);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(nx - 1, gy - 3, 2, gh + 6);
    ctx.fillRect(nx - 2, gy - 4, 4, 1);

    // Words on top
    timerEl.textContent = running ? Math.ceil(TEST_LENGTH - time) : TEST_LENGTH;
    const sofar = time > 0 ? Math.round((greenTime / Math.min(time, TEST_LENGTH)) * 100) : 0;
    qualityEl.textContent = `MIX ${sofar}%`;
  }

  return { start, update, draw };
})();
