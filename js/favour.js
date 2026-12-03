// favour.js: the FAVOUR mini game, "Radio Signal".
// A friendly country sends a radio signal: the lights flash in a pattern.
// Repeat the pattern back by pressing the lights in the same order
// (click them, use keys 1 2 3 4, or the buttons). Each round adds one more.
// One mistake and the signal is lost. Get through 6 rounds for a perfect score.

const Favour = (function () {
  const ROUNDS_TO_WIN = 6;
  const START_LENGTH = 3;
  const LIGHTS = [
    { name: 'RED',    on: '#ff4d5e', off: '#5a1a22', tone: 330 },
    { name: 'YELLOW', on: '#ffd166', off: '#5a4a1a', tone: 392 },
    { name: 'GREEN',  on: '#3ddc84', off: '#1a4a2e', tone: 494 },
    { name: 'BLUE',   on: '#4da3ff', off: '#1a2e5a', tone: 587 },
  ];
  // where each light is drawn on the radio (x, y, size)
  const SPOTS = [{ x: 30, y: 58 }, { x: 60, y: 58 }, { x: 90, y: 58 }, { x: 120, y: 58 }];
  const SIZE = 18;

  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let options = {}, running = false;
  let pattern = [], step = 0, round = 0;
  let phase = 'idle';           // 'show' (watch the lights), 'input' (your turn), 'pause', 'done'
  let phaseTime = 0, showIndex = 0, lit = -1, litTime = 0, message = '';
  let audio = null;

  // ---------- Sound: a little beep for each light ----------
  function beep(freq, length = 0.18) {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.value = 0.05;
      osc.connect(gain); gain.connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + length);
    } catch (e) { /* no sound available: that's fine */ }
  }
  function flash(i) { lit = i; litTime = 0.35; beep(LIGHTS[i].tone); }

  // ---------- Controls ----------
  function press(i) {
    if (!running || phase !== 'input') return;
    flash(i);
    if (i !== pattern[step]) {                  // wrong light: the signal is lost
      beep(110, 0.5);
      message = 'SIGNAL LOST!';
      phase = 'done'; phaseTime = 0;
      return;
    }
    step += 1;
    if (step === pattern.length) {              // the whole pattern: next round
      round += 1;
      if (round >= ROUNDS_TO_WIN) { message = 'PERFECT SIGNAL!'; phase = 'done'; phaseTime = 0; return; }
      message = 'GOOD!';
      phase = 'pause'; phaseTime = 0;
    }
  }
  document.addEventListener('keydown', (e) => {
    const i = ['1', '2', '3', '4'].indexOf(e.key);
    if (i >= 0 && running) { e.preventDefault(); press(i); }
  });
  document.querySelectorAll('#radioControls button').forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i); });
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!running) return;
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width * W, y = (e.clientY - box.top) / box.height * H;
    SPOTS.forEach((s, i) => {
      if (x >= s.x - SIZE / 2 - 2 && x <= s.x + SIZE / 2 + 2 && y >= s.y - SIZE / 2 - 2 && y <= s.y + SIZE / 2 + 2) press(i);
    });
  });

  // ---------- Start / finish ----------
  // opts.country: the friend's name, e.g. 'FRANCE'
  // opts.onFinish(score): 0 to 100
  function start(opts) {
    options = opts;
    running = false;
    showDialog(opts.title || 'FAVOUR: RADIO SIGNAL',
      `<p>${opts.country ? opts.country + ' needs' : 'Your friends need'} help testing a radio link!</p>` +
      howToPlay([
        'Watch the lights flash in a pattern (and listen to the beeps).',
        'Then press the lights in the <span class="gold">same order</span>. Click them, press <b>1 2 3 4</b>, or use the buttons.',
        'Each round the pattern gets one longer. <span class="red">One mistake and the signal is lost.</span>',
        `Get through <b>${ROUNDS_TO_WIN} rounds</b> for a perfect signal!`,
      ], (c) => {
        c.fillStyle = '#2a3352'; c.fillRect(2, 4, 60, 16);
        LIGHTS.forEach((l, i) => { c.fillStyle = i === 1 ? l.on : l.off; c.fillRect(8 + i * 14, 8, 8, 8); });
        c.fillStyle = '#ffffff'; c.fillRect(25, 6, 2, 2);
      }),
      [{ label: 'START', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'FAVOUR: RADIO SIGNAL';
    pattern = [];
    for (let i = 0; i < START_LENGTH; i++) pattern.push(Math.floor(Math.random() * 4));
    round = 0;
    running = true;
    newRound(false);
  }

  function newRound(addOne) {
    if (addOne) pattern.push(Math.floor(Math.random() * 4));
    step = 0; showIndex = 0;
    phase = 'show'; phaseTime = -0.6;           // a short wait before the lights start
    message = 'WATCH...';
  }

  function finish() {
    running = false;
    options.onFinish(Math.round(round / ROUNDS_TO_WIN * 100));
  }

  // ---------- Update ----------
  function update(dt) {
    if (litTime > 0) { litTime -= dt; if (litTime <= 0) lit = -1; }
    if (!running) return;
    phaseTime += dt;
    if (phase === 'show') {
      // flash one light every 0.55 seconds (a little faster each round)
      const gap = Math.max(0.35, 0.55 - round * 0.03);
      if (phaseTime >= gap) {
        phaseTime = 0;
        if (showIndex < pattern.length) { flash(pattern[showIndex]); showIndex += 1; }
        else { phase = 'input'; message = 'YOUR TURN!'; }
      }
    } else if (phase === 'pause') {
      if (phaseTime >= 0.8) newRound(true);
    } else if (phase === 'done') {
      if (phaseTime >= 1.2) finish();
    }
  }

  // ---------- Draw ----------
  function draw() {
    const t = performance.now() / 1000;
    // A radio room wall
    ctx.fillStyle = '#1c2238'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#222842'; for (let x = 0; x < W; x += 16) ctx.fillRect(x, 0, 1, H);
    // The big radio set
    ctx.fillStyle = '#1a1426'; ctx.fillRect(9, 25, 142, 72);
    ctx.fillStyle = '#5a6684'; ctx.fillRect(10, 26, 140, 70);
    ctx.fillStyle = '#4a5470'; ctx.fillRect(10, 86, 140, 10);
    // the aerial on top, with radio waves
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(130, 8, 2, 18);
    ctx.fillStyle = (Math.floor(t * 3) % 2) ? '#9be7ff' : '#4a5470';
    ctx.fillRect(135, 10, 1, 4); ctx.fillRect(138, 8, 1, 8); ctx.fillRect(125, 10, 1, 4); ctx.fillRect(122, 8, 1, 8);
    // a little screen with the message
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(20, 30, 120, 12);
    ctx.fillStyle = phase === 'done' && round < ROUNDS_TO_WIN ? '#ff6b6b' : '#3ddc84';
    ctx.font = '6px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(message, 80, 39);
    // the four lights, with their numbers
    SPOTS.forEach((s, i) => {
      const l = LIGHTS[i];
      ctx.fillStyle = '#1a1426'; ctx.fillRect(s.x - SIZE / 2 - 1, s.y - SIZE / 2 - 1, SIZE + 2, SIZE + 2);
      ctx.fillStyle = lit === i ? l.on : l.off; ctx.fillRect(s.x - SIZE / 2, s.y - SIZE / 2, SIZE, SIZE);
      if (lit === i) { ctx.fillStyle = '#ffffff'; ctx.fillRect(s.x - 6, s.y - 6, 4, 3); }
      ctx.fillStyle = '#e8e6ff';
      ctx.fillText(String(i + 1), s.x, s.y + 19);
    });
    // dials along the bottom
    ctx.fillStyle = '#1a1426';
    for (const dx of [30, 50, 110, 130]) { ctx.fillRect(dx - 3, 88, 7, 6); }
    ctx.textAlign = 'left';

    timerEl.textContent = '';
    qualityEl.textContent = `ROUND ${Math.min(round + 1, ROUNDS_TO_WIN)} OF ${ROUNDS_TO_WIN}`;
  }

  return { start, update, draw };
})();
