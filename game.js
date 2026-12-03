// game.js: the "brains" of the game.
// This is the first mini game, FUEL MIX, where you build your Mk1 engine.
// The engine shakes and pushes the needle around. Keep it in the green zone!

// ---------- 1. Setup ----------
const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const W = canvas.width;   // 160 pixels wide
const H = canvas.height;  // 120 pixels tall

const timerEl = document.getElementById('timer');
const qualityEl = document.getElementById('quality');
const panel = document.getElementById('panel');
const resultEl = document.getElementById('result');
const startBtn = document.getElementById('start');

// Numbers you can tweak to make the game easier or harder
const TEST_LENGTH = 30;      // seconds the engine test lasts
const SECTIONS = 10;         // the bar is split into this many sections
const FIRST_REPEAT = 0.35;   // when you hold a button: wait this long before the 2nd step
const HOLD_REPEAT = 0.18;    // ...then step again this often (seconds)
const ZONE_MOVE_START = 1.6; // seconds between green zone moves at the start
const ZONE_MOVE_END = 1.1;   // ...and at the end (it speeds up a little)
const KICK_START = 5.0;      // seconds between engine "kicks" that bump the needle
const KICK_END = 3.0;        // ...and at the end

// Colours, chosen to feel "spacey"
const COLORS = {
  space: '#07041a',
  nebula1: '#2a1060',
  nebula2: '#0e2a5c',
  stars: ['#ffffff', '#9be7ff', '#ffd166', '#c9b6ff'],
  gaugeBack: '#1b1240',
  gaugeEdge: '#6a4cff',
  green: '#3ddc84',
  needle: '#ffd166',
};

// ---------- 2. The game's state (everything that changes) ----------
let state = 'menu';   // 'menu', 'playing' or 'done'
let time = 0;         // seconds since the test started
let needle = 4;       // which section the needle is in: 0 (all fuel) to 9 (all oxygen)
let zone = 5;         // which section is green
let zoneTimer = 0;    // counts down to the green zone's next move
let kickTimer = 0;    // counts down to the engine's next kick
let greenTime = 0;    // seconds spent inside the green zone
let fuelHeld = false;
let oxyHeld = false;
let fuelTimer = -2;   // counts down to the next step while FUEL is held
let oxyTimer = -2;     // same for OXYGEN

// ---------- 3. Stars and nebula for the background ----------
const stars = [];
for (let i = 0; i < 70; i++) {
  stars.push({
    x: Math.random() * W,
    y: Math.random() * H,
    speed: 2 + Math.random() * 10,          // pixels per second
    color: COLORS.stars[Math.floor(Math.random() * COLORS.stars.length)],
    twinkle: Math.random() * Math.PI * 2,
  });
}

// We draw the nebula once onto a hidden canvas, then copy it every frame.
const nebula = document.createElement('canvas');
nebula.width = W;
nebula.height = H;
(function drawNebula() {
  const n = nebula.getContext('2d');
  const blobs = [
    { x: 30, y: 30, r: 34, c: COLORS.nebula1 },
    { x: 130, y: 85, r: 40, c: COLORS.nebula2 },
    { x: 110, y: 20, r: 22, c: COLORS.nebula1 },
  ];
  // Dithering: we only fill some pixels, in a checker pattern,
  // which gives that retro 8-bit shading.
  for (const b of blobs) {
    for (let y = -b.r; y <= b.r; y++) {
      for (let x = -b.r; x <= b.r; x++) {
        const d = Math.sqrt(x * x + y * y) / b.r;
        const px = Math.round(b.x + x), py = Math.round(b.y + y);
        const checker = (px + py) % 2 === 0;
        if (d < 0.55 || (d < 1 && checker && Math.random() > d)) {
          n.fillStyle = b.c;
          n.fillRect(px, py, 1, 1);
        }
      }
    }
  }
})();

// ---------- 4. The engine sprite (pixel art) ----------
// Each letter is one pixel. '.' means empty.
const ENGINE = [
  '....OOOOOOOO....',
  '....OLLLLLLO....',
  '....OLOOOOLO....',
  '....OLLLLLLO....',
  '.....OOOOOO.....',
  '......ODDO......',
  '......ODDO......',
  '.....ODDDDO.....',
  '....ODDLDDDO....',
  '...ODDDLDDDDO...',
  '..ODDDDLDDDDDO..',
  '.ODDDDDLDDDDDDO.',
  'OOOOOOOOOOOOOOOO',
];
const ENGINE_COLORS = { O: '#8a8fb0', L: '#d9dcf0', D: '#4a4f72' };
const PIXEL = 2; // each sprite pixel is drawn 2 x 2 canvas pixels

function drawSprite(sprite, colors, left, top, size) {
  for (let row = 0; row < sprite.length; row++) {
    for (let col = 0; col < sprite[row].length; col++) {
      const ch = sprite[row][col];
      if (ch === '.') continue;
      ctx.fillStyle = colors[ch];
      ctx.fillRect(left + col * size, top + row * size, size, size);
    }
  }
}

// ---------- 5. Controls: keyboard and touch buttons ----------
document.addEventListener('keydown', (e) => {
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') fuelHeld = true;
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') oxyHeld = true;
});
document.addEventListener('keyup', (e) => {
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') fuelHeld = false;
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') oxyHeld = false;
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

startBtn.addEventListener('click', startTest);

function startTest() {
  state = 'playing';
  time = 0;
  needle = 4;
  zone = 5;
  zoneTimer = ZONE_MOVE_START;
  kickTimer = KICK_START;
  greenTime = 0;
  panel.classList.add('hidden');
}

// ---------- 6. Update: move everything forward by "dt" seconds ----------
function update(dt) {
  // Stars always drift down, so it feels like we're rising
  for (const s of stars) {
    s.y += s.speed * dt;
    s.twinkle += dt * 3;
    if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
  }

  if (state !== 'playing') return;

  time += dt;
  const progress = Math.min(time / TEST_LENGTH, 1);

  // The green zone hops one section left or right every few seconds
  zoneTimer -= dt;
  if (zoneTimer <= 0) {
    zone += Math.random() < 0.5 ? -1 : 1;
    if (zone < 0) zone = 1;                 // bounce off the ends
    if (zone > SECTIONS - 1) zone = SECTIONS - 2;
    zoneTimer = ZONE_MOVE_START + (ZONE_MOVE_END - ZONE_MOVE_START) * progress;
  }

  // Now and then the engine kicks and bumps the needle one section to the RIGHT.
  // If it's already on the last section, it jumps back to the far left.
  kickTimer -= dt;
  if (kickTimer <= 0) {
    needle = needle >= SECTIONS - 1 ? 0 : needle + 1;
    kickTimer = KICK_START + (KICK_END - KICK_START) * progress;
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

  if (time >= TEST_LENGTH) finishTest();
}

function finishTest() {
  state = 'done';
  const quality = Math.round((greenTime / TEST_LENGTH) * 100);
  // Better quality = the part lasts more launches before it needs repair
  const launches = 1 + Math.floor(quality / 20);
  let verdict;
  if (quality >= 80) verdict = 'Superb engine!';
  else if (quality >= 50) verdict = 'Solid engine.';
  else verdict = 'Rough engine. It may fail early!';

  resultEl.innerHTML =
    `ENGINE MK1 BUILT<br>QUALITY ${quality}%<br>${verdict}<br>` +
    `Lasts about ${launches} launch${launches === 1 ? '' : 'es'}.`;
  startBtn.textContent = 'TRY AGAIN';
  panel.classList.remove('hidden');
}

// ---------- 7. Draw: paint the picture ----------
function draw() {
  // Space and nebula
  ctx.fillStyle = COLORS.space;
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(nebula, 0, 0);

  // Stars (some twinkle)
  for (const s of stars) {
    if (Math.sin(s.twinkle) > -0.6) {
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
    }
  }

  // How well are we doing right now? (0 = bad, 1 = perfect)
  const off = Math.abs(needle - zone);      // how many sections away from green
  const good = state === 'playing' ? Math.max(0, 1 - off / 3) : 0.6;

  // Engine (shakes a pixel or two while running)
  const shakeX = state === 'playing' ? Math.round((Math.random() - 0.5) * 2) : 0;
  const engineLeft = W / 2 - (ENGINE[0].length * PIXEL) / 2 + shakeX;
  const engineTop = 44;
  const flameTop = engineTop + ENGINE.length * PIXEL;

  // Flame: long and blue-white when the mix is good, short and red when bad
  if (state === 'playing') {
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

  // Gauge at the top: dark bar, green zone, yellow needle
  const gx = 20, gy = 22, gw = 120, gh = 8;
  ctx.fillStyle = COLORS.gaugeEdge;
  ctx.fillRect(gx - 1, gy - 1, gw + 2, gh + 2);
  ctx.fillStyle = COLORS.gaugeBack;
  ctx.fillRect(gx, gy, gw, gh);
  const cell = gw / SECTIONS;               // 12 pixels per section
  ctx.fillStyle = COLORS.green;
  ctx.fillRect(gx + zone * cell, gy, cell, gh);
  ctx.fillStyle = COLORS.gaugeEdge;         // little lines between sections
  for (let i = 1; i < SECTIONS; i++) ctx.fillRect(gx + i * cell, gy, 1, gh);
  const nx = Math.round(gx + needle * cell + cell / 2);
  ctx.fillStyle = COLORS.needle;
  ctx.fillRect(nx - 1, gy - 3, 2, gh + 6);
  ctx.fillRect(nx - 2, gy - 4, 4, 1);

  // Labels under the gauge ends: F for fuel, O for oxygen (as tiny pixel blocks)
  ctx.fillStyle = '#ff8c42';
  ctx.fillRect(gx, gy + gh + 3, 3, 3);
  ctx.fillStyle = '#9be7ff';
  ctx.fillRect(gx + gw - 3, gy + gh + 3, 3, 3);

  // Words on top
  const left = state === 'playing' ? Math.ceil(TEST_LENGTH - time) : TEST_LENGTH;
  timerEl.textContent = left;
  const sofar = time > 0 ? Math.round((greenTime / Math.min(time, TEST_LENGTH)) * 100) : 0;
  qualityEl.textContent = `MIX ${sofar}%`;
}

// ---------- 8. The game loop: update, draw, repeat about 60 times a second ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05); // seconds since last frame
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
