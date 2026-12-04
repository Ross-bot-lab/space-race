// decor.js: brighter rooms, fun objects, and SECRET easter eggs to find.
// Each room gets extra things drawn on top of its picture. Some of them can be
// clicked: find all the secrets! The first time you find one you get a small reward.

// ---------- The secrets ----------
const SECRET_LIST = ['flag', 'duck', 'cookies', 'ball', 'globe', 'alien', 'ufo'];
let eggAnim = { key: null, until: 0 };          // which secret is doing its little animation

function secretsFound() {
  game.secrets = game.secrets || {};
  return SECRET_LIST.filter((k) => (k === 'flag' ? game.done.foundFlag : game.secrets[k])).length;
}

// Show a secret's message. The first find gives a reward.
function findSecret(key, title, text, reward) {
  game.secrets = game.secrets || {};
  eggAnim = { key, until: performance.now() / 1000 + 1.2 };
  let extra = '';
  if (!game.secrets[key]) {
    game.secrets[key] = true;
    const what = reward();
    renderTopBar();
    extra = `<p class="gold">&#11088; SECRET FOUND! ${what}</p>`;
    if (typeof Sound !== 'undefined') Sound.sfx.first();
  }
  extra += `<p class="sky">Secrets found: ${secretsFound()} of ${SECRET_LIST.length}</p>`;
  showDialog(title, `<p>${text}</p>` + extra, [{ label: 'HEHE!', onClick: hideDialog }]);
}
const happierCrew = (n) => { for (const c of game.crew) c.mood = Math.min(100, c.mood + n); };

// ---------- Little drawing helpers ----------
const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
function bunting(y, cols) {                     // a string of little triangle flags
  R(0, y, W, 1, '#c9cde0');
  for (let x = 2, i = 0; x < W; x += 8, i++) {
    const col = cols[i % cols.length];
    R(x, y + 1, 5, 1, col); R(x + 1, y + 2, 3, 1, col); R(x + 2, y + 3, 1, 1, col);
  }
}
function pottedPlant(x, y) {                    // x, y = bottom-left of the pot
  R(x + 1, y - 6, 8, 6, '#c8642a'); R(x, y - 7, 10, 2, '#e07a3a');
  R(x + 4, y - 16, 2, 9, '#2f8a4a');
  for (const [dx, dy] of [[0, -14], [6, -12], [1, -10], [6, -17], [2, -19]]) R(x + dx, y + dy, 4, 3, '#3ddc84');
}
function wallClock(cx, cy, t) {
  R(cx - 5, cy - 5, 11, 11, '#1a1426'); R(cx - 4, cy - 4, 9, 9, '#fff3b0');
  R(cx, cy - 3, 1, 4, '#1a1426');               // hour hand
  const a = t * 0.8;                            // the minute hand goes round
  for (let i = 1; i <= 3; i++) R(cx + Math.round(Math.cos(a) * i), cy + Math.round(Math.sin(a) * i), 1, 1, '#d7263d');
}

// ---------- Extra things in each room ----------
const ROOM_DECOR = {
  workshop(t) {
    // yellow and black safety stripes along the floor
    for (let x = 0; x < W; x += 6) R(x, 97, 3, 2, '#ffd166');
    // a bright rocket poster
    R(96, 8, 20, 28, '#1a1426'); R(97, 9, 18, 26, '#ff8c42');
    R(98, 10, 16, 24, '#1b1240');
    for (let i = 0; i < 12; i += 3) R(99 + (i * 7) % 14, 11 + i, 1, 1, '#ffffff');
    R(105, 14, 2, 2, '#d7263d'); R(104, 16, 4, 10, '#e8e6ff'); R(103, 23, 1, 3, '#d7263d'); R(108, 23, 1, 3, '#d7263d');
    R(105, 26 + (Math.floor(t * 8) % 2), 2, 3, '#ffd166');
    // a little shelf with a lucky rubber duck (SECRET!)
    R(96, 46, 22, 2, '#7a5230');
    const hop = eggAnim.key === 'duck' && t < eggAnim.until ? -3 : 0;
    R(101, 40 + hop, 6, 5, '#ffd166'); R(104, 37 + hop, 4, 4, '#ffd166');
    R(108, 38 + hop, 2, 1, '#ff8c42'); R(106, 38 + hop, 1, 1, '#1a1426');
    if (hop) { R(112, 34, 4, 1, '#ffffff'); R(113, 32, 3, 1, '#ffffff'); }
    // an oil can
    R(86, 66, 6, 8, '#3b6dff'); R(89, 63, 1, 3, '#8a8fb0'); R(90, 62, 3, 1, '#8a8fb0');
  },
  canteen(t) {
    bunting(3, ['#d7263d', '#ffd166', '#3ddc84', '#4da3ff', '#ff6bd6']);
    wallClock(38, 18, t);
    // the menu board
    R(112, 10, 34, 24, '#5a3a1e'); R(113, 11, 32, 22, '#1f3a2a');
    for (let i = 0; i < 4; i++) R(116, 15 + i * 4, 8 + ((i * 7) % 16), 1, '#e8e6ff');
    R(138, 15, 4, 4, '#ff6b8a');                // a little drawing of a cake
    // a cookie jar on the counter (SECRET!)
    const wob = eggAnim.key === 'cookies' && t < eggAnim.until ? (Math.floor(t * 12) % 2 ? 1 : -1) : 0;
    R(78 + wob, 64, 10, 10, '#9be7ff'); R(79 + wob, 65, 8, 8, '#c9eefc');
    R(80 + wob, 62, 6, 2, '#d7263d');
    for (const [dx, dy] of [[1, 3], [4, 4], [2, 6], [5, 6]]) R(79 + wob + dx, 65 + dy, 2, 2, '#c8884a');
    // a fruit bowl
    R(96, 70, 12, 4, '#e8e6ff'); R(97, 67, 3, 3, '#d7263d'); R(100, 66, 3, 3, '#ffd166'); R(103, 67, 3, 3, '#3ddc84');
  },
  kennel(t) {
    // paw prints on the wall
    for (const [x, y] of [[108, 10], [124, 18], [140, 8], [150, 26], [116, 34], [8, 12], [26, 24], [44, 8]]) {
      R(x, y + 2, 3, 3, '#4a6a40'); R(x - 1, y, 1, 1, '#4a6a40'); R(x + 1, y - 1, 1, 1, '#4a6a40'); R(x + 3, y, 1, 1, '#4a6a40');
    }
    // a bright bone sign
    R(110, 40, 26, 8, '#ffd166'); R(108, 39, 4, 4, '#ffd166'); R(108, 45, 4, 4, '#ffd166'); R(134, 39, 4, 4, '#ffd166'); R(134, 45, 4, 4, '#ffd166');
    R(114, 43, 18, 1, '#a0682f');
    // a squeaky ball (SECRET!)
    const bounce = eggAnim.key === 'ball' && t < eggAnim.until ? Math.abs(Math.sin((eggAnim.until - t) * 8)) * 10 : 0;
    R(148, 101 - bounce, 6, 6, '#d7263d'); R(149, 102 - bounce, 2, 2, '#ff8c8c'); R(148, 104 - bounce, 6, 1, '#ffd166');
  },
  embassy(t) {
    // a red carpet with gold edges
    R(30, 100, 64, 18, '#a0182e'); R(30, 100, 64, 1, '#ffd166'); R(30, 117, 64, 1, '#ffd166');
    pottedPlant(146, 96);
    // a spinning globe on a stand (SECRET!)
    const fast = eggAnim.key === 'globe' && t < eggAnim.until;
    const spin = Math.floor(t * (fast ? 20 : 2));
    R(129, 64, 2, 30, '#8a6a4a'); R(122, 94, 16, 2, '#8a6a4a');
    R(122, 46, 16, 16, '#1a1426'); R(123, 47, 14, 14, '#2a5a9e');
    for (let i = 0; i < 3; i++) {
      const lx = 123 + ((spin + i * 5) % 14);
      R(lx, 49 + i * 4, Math.min(4, 137 - lx), 3, '#3a8a4a');
    }
    R(121, 44, 18, 1, '#ffd166'); R(121, 63, 18, 1, '#ffd166');
  },
};

function drawLabDecor(t) {
  // a glowing atom poster
  R(4, 10, 22, 26, '#1a1426'); R(5, 11, 20, 24, '#2a1f5c');
  R(14, 22, 2, 2, '#ff6bd6');
  for (let k = 0; k < 3; k++) {
    const a = t * 2 + k * 2.1;
    R(14 + Math.round(Math.cos(a) * 7), 22 + Math.round(Math.sin(a + k) * 6), 2, 2, '#9be7ff');
  }
  // a big microscope on the right
  R(140, 30, 10, 3, '#8a8fb0'); R(144, 14, 3, 16, '#c9cde0'); R(142, 12, 7, 3, '#4a4f72'); R(140, 28, 12, 2, '#4a4f72');
  // a jar with a tiny alien in it (SECRET!)
  const happy = eggAnim.key === 'alien' && t < eggAnim.until;
  R(62, 60, 11, 14, '#c9cde0'); R(63, 61, 9, 12, '#123a2a');
  R(64, 58, 7, 2, '#8a8fb0');
  const bob = Math.floor(t * 2) % 2;
  R(65, 65 + bob, 5, 6, '#3ddc84'); R(66, 63 + bob, 1, 2, '#3ddc84'); R(68, 63 + bob, 1, 2, '#3ddc84');
  R(66, 66 + bob, 1, 1, '#1a1426'); R(68, 66 + bob, 1, 1, '#1a1426');
  if (happy) R(66, 68 + bob, 3, 1, '#1a1426');
  if (happy && Math.floor(t * 6) % 2) { R(60, 56, 2, 2, '#3ddc84'); R(74, 55, 2, 2, '#3ddc84'); }
}

// A UFO that zooms past the hallway window every so often (SECRET!)
function ufoX(t) {
  const phase = t % 25;                         // every 25 seconds...
  return phase < 5 ? 64 + phase * 8.4 : null;   // ...it crosses the window in 5 seconds
}
function drawHallUfo(t) {
  const x = ufoX(t);
  if (x === null || x > 106) return;
  const y = 14 + Math.round(Math.sin(t * 4) * 2);
  R(x, y + 2, 9, 2, '#8a8fb0'); R(x + 2, y, 5, 2, '#9be7ff'); R(x + 1, y + 4, 7, 1, '#4a4f72');
  R(x + 1 + (Math.floor(t * 8) % 3) * 3, y + 3, 1, 1, Math.floor(t * 8) % 2 ? '#ffd166' : '#ff6b6b');
}

// ---------- Hooking it into the game ----------
const drawRoomSceneFirst = drawRoomScene;
drawRoomScene = function () {
  drawRoomSceneFirst();
  if (ROOM_DECOR[currentRoom]) ROOM_DECOR[currentRoom](performance.now() / 1000);
};
const drawLabFirst = drawLab;
drawLab = function () { drawLabFirst(); drawLabDecor(performance.now() / 1000); };
const drawRoomFurnitureDecor = drawRoomFurniture;
drawRoomFurniture = function () { drawRoomFurnitureDecor(); drawHallUfo(performance.now() / 1000); };

// Clickable secrets inside rooms: [room, x, y, w, h, what happens]
const ROOM_SECRETS = [
  ['workshop', 98, 34, 14, 12, () => findSecret('duck', 'SQUEAK!',
    'The engineer\'s lucky rubber duck! Engineers explain their problems to the duck, and somehow the answer pops into their head.',
    () => { happierCrew(5); game.budget += 20; return `The crew giggle (+5 mood) and you find ${game.me.money(20)} under the duck.`; })],
  ['canteen', 77, 61, 12, 14, () => findSecret('cookies', 'THE SECRET COOKIE JAR',
    'The chef\'s secret stash of cookies! Everybody sneaks one when nobody is looking.',
    () => { happierCrew(8); return 'Everyone has a cookie: the whole crew is happier (+8 mood).'; })],
  ['kennel', 145, 92, 12, 16, () => findSecret('ball', 'SQUEAKY BALL!',
    'Boing! The animals go wild and do zoomies around the kennel. Best. Day. Ever.',
    () => { game.budget += 20; return `A fan sends a letter for the animals with ${game.me.money(20)} inside!`; })],
  ['embassy', 120, 44, 20, 20, () => findSecret('globe', 'WHEEEE!',
    'You spin the globe as fast as it will go. Fun fact: the Earth spins at about 1,600 km per hour at the equator, and you can\'t even feel it!',
    () => { for (const a of Object.values(game.allies)) a.friendship = Math.min(100, a.friendship + 3); return 'Every friendly country likes you a little more (+3).'; })],
];
const LAB_SECRET = [60, 56, 14, 18, () => findSecret('alien', 'GLORP!',
  'The tiny alien in the jar waves at you. Your scientists say it\'s just a jelly sweet... but it winked. It definitely winked.',
  () => { game.budget += 30; return `A science magazine pays ${game.me.money(30)} for a photo of it!`; })];

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
}
function secretUnder(x, y) {
  const inside = (s) => x >= s[0] && x < s[0] + s[2] && y >= s[1] && y < s[1] + s[3];
  if (mode === 'lab') return inside(LAB_SECRET) ? LAB_SECRET[4] : null;
  if (mode !== 'room') return null;
  const hit = ROOM_SECRETS.find((s) => s[0] === currentRoom && inside(s.slice(1)));
  return hit ? hit[5] : null;
}
canvas.addEventListener('click', (e) => {
  if (!dialog.hidden) return;
  const f = secretUnder(...canvasPoint(e));
  if (f) f();
});
canvas.addEventListener('mousemove', (e) => {
  canvas.style.cursor = secretUnder(...canvasPoint(e)) ? 'pointer' : '';
});

// The UFO: a hidden button over the hallway window, which only works while the UFO is there
(function makeUfoHotspot() {
  const btn = document.createElement('button');
  btn.className = 'hotspot secret';
  btn.style.left = (60 / W * 100) + '%'; btn.style.top = (7 / H * 100) + '%';
  btn.style.width = (48 / W * 100) + '%'; btn.style.height = (22 / H * 100) + '%';
  btn.setAttribute('aria-label', 'The window');
  btn.addEventListener('click', () => {
    if (!dialog.hidden || ufoX(performance.now() / 1000) === null) return;
    findSecret('ufo', 'UFO SPOTTED!',
      'A flying saucer zooms past the window! ... Your scientists say it was only a weather balloon. A weather balloon with flashing lights. Sure.',
      () => { game.budget += 50; return `A newspaper buys your photo for ${game.me.money(50)}!`; });
  });
  document.getElementById('hotspots').appendChild(btn);
})();
