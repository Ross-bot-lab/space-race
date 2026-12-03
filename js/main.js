// main.js: the main game: picking a country, the space centre screen,
// turns, money, materials and the race to Mars.

// ---------- 1. The two countries ----------
// Each side plays a little differently: the USA has more money and
// electronics, the Soviet Union has more metal and fuel.
const COUNTRIES = {
  usa: {
    name: 'USA',
    people: 'American',                 // used in news headlines
    color: '#3b6dff',
    startBudget: 1200,                  // money is counted in thousands
    income: 300,                        // money you get every turn
    startMaterials: { metal: 3, fuel: 3, electronics: 5 },
    collect: { metal: [1, 2], fuel: [1, 3], electronics: [2, 4] },  // [smallest, biggest]
    money: (k) => '$' + formatThousands(k),
  },
  ussr: {
    name: 'SOVIET UNION',
    people: 'Soviet',
    color: '#d7263d',
    startBudget: 900,
    income: 240,
    startMaterials: { metal: 5, fuel: 5, electronics: 2 },
    collect: { metal: [2, 4], fuel: [2, 4], electronics: [0, 2] },
    money: (k) => formatThousands(k) + ' RUB',
  },
};

const ACTION_POINTS = 4;                // action points you get each turn
const ENGINE_COST = { money: 150, metal: 3, fuel: 2, electronics: 1 };
const SEASONS = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
const MATERIAL_NAMES = { metal: 'METAL', fuel: 'FUEL', electronics: 'ELECTRONICS' };

// News about your rival. {R} is replaced with "American" or "Soviet".
const RIVAL_NEWS = [
  '{R} engineers test a powerful new rocket engine.',
  '{R} leaders promise to reach space first.',
  '{R} scientists open a new rocket factory.',
  'Rumours say a {R} satellite launch is close.',
  '{R} pilots begin training for space flight.',
  '{R} team shows off a new guidance computer.',
];

// ---------- 2. The game's state (everything that changes) ----------
let mode = 'pick';      // 'pick', 'base' or 'fuelmix'
let game = null;        // filled in when you pick a country

function newGame(countryKey) {
  const me = COUNTRIES[countryKey];
  const rivalKey = countryKey === 'usa' ? 'ussr' : 'usa';
  game = {
    me: me,
    rival: COUNTRIES[rivalKey],
    turn: 0,                            // 0 = Spring 1957
    budget: me.startBudget,
    ap: ACTION_POINTS,
    materials: { ...me.startMaterials },
    engine: null,                       // your best engine, once built
    progress: 0,                        // your progress to Mars, 0 to 100
    rivalProgress: 0,                   // your rival's progress to Mars
    newsIndex: 0,
  };
  document.documentElement.style.setProperty('--you', me.color);
  document.documentElement.style.setProperty('--rival', game.rival.color);
}

// ---------- 3. Small helpers ----------
function formatThousands(k) {
  return k >= 1000 ? (k / 1000).toFixed(2) + 'M' : k + 'k';
}
function randomBetween(min, max) {       // a whole number from min to max
  return min + Math.floor(Math.random() * (max - min + 1));
}
function dateText() {
  return SEASONS[game.turn % 4] + ' ' + (1957 + Math.floor(game.turn / 4));
}

// The pop-up box. buttons = [{ label, onClick, disabled }]
const dialog = document.getElementById('dialog');
function showDialog(title, html, buttons) {
  document.getElementById('dTitle').textContent = title;
  document.getElementById('dBody').innerHTML = html;
  const box = document.getElementById('dButtons');
  box.innerHTML = '';
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.innerHTML = b.label;
    btn.disabled = !!b.disabled;
    btn.addEventListener('click', b.onClick);
    box.appendChild(btn);
  }
  dialog.hidden = false;
  const first = box.querySelector('button:not(:disabled)');
  if (first) first.focus();
}
function hideDialog() { dialog.hidden = true; }

// ---------- 4. Switching between screens ----------
function setMode(newMode) {
  mode = newMode;
  const inBase = mode === 'base';
  document.getElementById('topbar').hidden = mode === 'pick';
  document.getElementById('baseBar').hidden = !inBase;
  document.getElementById('hotspots').hidden = !inBase;
  document.getElementById('hud').hidden = mode !== 'fuelmix';
  document.getElementById('controls').hidden = mode !== 'fuelmix';
  if (game) renderTopBar();
}

function renderTopBar() {
  document.getElementById('date').textContent = dateText();
  document.getElementById('budget').textContent = game.me.money(game.budget);
  document.getElementById('ap').textContent =
    'ACTIONS ' + '■'.repeat(game.ap) + '□'.repeat(ACTION_POINTS - game.ap);
  document.getElementById('materials').innerHTML = Object.keys(MATERIAL_NAMES)
    .map((m) => `<span>${MATERIAL_NAMES[m]} <b>${game.materials[m]}</b></span>`).join('');
  // The bar: your ship and your rival's colour, from 0% to 100% of the way to Mars
  document.getElementById('ship').style.left = `calc(${game.progress}% - ${game.progress / 100 * 20}px)`;
  document.getElementById('rivalFill').style.width = game.rivalProgress + '%';
}

// ---------- 5. Picking your country ----------
function showCountryPicker() {
  setMode('pick');
  showDialog('SPACE RACE',
    '<p>It is spring 1957. The race to space has begun.</p>' +
    '<p class="sky">Which space agency will you lead?</p>',
    [
      { label: '<span class="flag usa"></span>USA', onClick: () => startGame('usa') },
      { label: '<span class="flag ussr"></span>SOVIET UNION', onClick: () => startGame('ussr') },
    ]);
}

function startGame(countryKey) {
  newGame(countryKey);
  setMode('base');
  showDialog('WELCOME, DIRECTOR',
    `<p>You lead the <span class="gold">${game.me.name}</span> space program.</p>` +
    `<p>Your rival is the <span class="red">${game.rival.name}</span>.</p>` +
    '<p class="sky">Each season you get 4 actions. Visit the Supply Depot for materials, ' +
    'then build your first engine at the Workshop bench.</p>',
    [{ label: "LET'S GO", onClick: hideDialog }]);
}

// ---------- 6. The space centre: one big room with stations ----------
// Only the stations you have are shown. More will appear as you progress.
// x, y, w, h is the clickable area on the 160 x 120 canvas.
const STATIONS = [
  { id: 'workshop', name: 'WORKSHOP', x: 6, y: 46, w: 52, h: 50, open: openWorkshop },
  { id: 'depot',    name: 'SUPPLY DEPOT', x: 64, y: 56, w: 36, h: 40, open: openDepot },
  { id: 'arcade',   name: 'ARCADE', x: 110, y: 40, w: 30, h: 56, open: openArcade },
];

// Make a clickable button over each station
(function makeHotspots() {
  const holder = document.getElementById('hotspots');
  for (const s of STATIONS) {
    const btn = document.createElement('button');
    btn.className = 'hotspot';
    btn.style.left = (s.x / W * 100) + '%';
    btn.style.top = (s.y / H * 100) + '%';
    btn.style.width = (s.w / W * 100) + '%';
    btn.style.height = (s.h / H * 100) + '%';
    btn.innerHTML = `<span>${s.name}</span>`;
    btn.setAttribute('aria-label', 'Go to the ' + s.name.toLowerCase());
    btn.addEventListener('click', () => { if (dialog.hidden) s.open(); });
    holder.appendChild(btn);
  }
})();

// A wooden crate sprite
const CRATE = [
  'OOOOOOOOOO',
  'OBBBBBBBBO',
  'OBOBBBBOBO',
  'OBBOBBOBBO',
  'OBBBOOBBBO',
  'OBBOBBOBBO',
  'OBOBBBBOBO',
  'OOOOOOOOOO',
];
const CRATE_COLORS = { O: '#5a3a1e', B: '#a0682f' };

// A small spanner sprite for the tool wall
const SPANNER = [
  'L.L',
  'LLL',
  '.L.',
  '.L.',
  '.L.',
  'LLL',
];
const TOOL_COLORS = { L: '#c9cde0' };

// The room's walls and floor are drawn once onto a hidden canvas.
// We leave a big window in the wall so we can see space behind it.
const room = document.createElement('canvas');
room.width = W;
room.height = H;
const WINDOW = { x: 44, y: 10, w: 72, h: 30 };
(function drawRoom() {
  const r = room.getContext('2d');
  // Ceiling
  r.fillStyle = '#121527';
  r.fillRect(0, 0, W, 6);
  // Back wall, with a cut-out for the window
  r.fillStyle = '#2a2f48';
  r.fillRect(0, 6, W, 68);
  r.clearRect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
  // Wall panels: thin darker lines every 20 pixels
  r.fillStyle = '#23283e';
  for (let x = 0; x < W; x += 20) {
    if (x > WINDOW.x - 2 && x < WINDOW.x + WINDOW.w + 2) continue;
    r.fillRect(x, 6, 1, 68);
  }
  // Window frame and cross bars
  r.fillStyle = '#5a6684';
  r.fillRect(WINDOW.x - 2, WINDOW.y - 2, WINDOW.w + 4, 2);
  r.fillRect(WINDOW.x - 2, WINDOW.y + WINDOW.h, WINDOW.w + 4, 3);
  r.fillRect(WINDOW.x - 2, WINDOW.y, 2, WINDOW.h);
  r.fillRect(WINDOW.x + WINDOW.w, WINDOW.y, 2, WINDOW.h);
  r.fillRect(WINDOW.x + WINDOW.w / 2 - 1, WINDOW.y, 2, WINDOW.h);
  // Skirting board where the wall meets the floor
  r.fillStyle = '#3b2d7a';
  r.fillRect(0, 72, W, 2);
  // Floor: checker tiles
  for (let y = 74; y < H; y += 8) {
    for (let x = 0; x < W; x += 8) {
      r.fillStyle = ((x + y) / 8) % 2 === 0 ? '#262b3d' : '#2e3449';
      r.fillRect(x, y, 8, 8);
    }
  }
  // Mars poster on the right of the wall: the goal!
  r.fillStyle = '#0b0f1a';
  r.fillRect(126, 12, 26, 30);
  r.fillStyle = '#1b1240';
  r.fillRect(127, 13, 24, 28);
  for (let y = -7; y <= 7; y++) {
    for (let x = -7; x <= 7; x++) {
      if (x * x + y * y <= 49) {
        r.fillStyle = (x + y) % 3 === 0 ? '#b5482a' : '#d9653b';
        r.fillRect(139 + x, 24 + y, 1, 1);
      }
    }
  }
  r.fillStyle = '#ffd166';
  r.fillRect(131, 35, 16, 2);              // a little title line under Mars
  // Tool wall behind the workbench
  r.fillStyle = '#4a3a2a';
  r.fillRect(10, 48, 44, 20);
  r.fillStyle = '#5c4a36';
  for (let y = 50; y < 68; y += 4) for (let x = 12; x < 54; x += 4) r.fillRect(x, y, 1, 1);
})();

function drawRoomFurniture() {
  // ---- Workshop: tools on the wall, a bench, an engine on the bench ----
  drawSprite(SPANNER, TOOL_COLORS, 14, 51, 1);
  drawSprite(SPANNER, TOOL_COLORS, 20, 51, 1);
  ctx.fillStyle = '#e05d5d';               // a hammer
  ctx.fillRect(46, 51, 5, 2);
  ctx.fillStyle = '#8a6a4a';
  ctx.fillRect(48, 53, 1, 6);
  ctx.fillStyle = '#ffd166';               // a blueprint pinned up
  ctx.fillRect(27, 51, 14, 10);
  ctx.fillStyle = '#3b6dff';
  ctx.fillRect(28, 52, 12, 8);
  ctx.fillStyle = '#9be7ff';
  ctx.fillRect(30, 54, 8, 1);
  ctx.fillRect(33, 55, 2, 4);
  // bench top and legs
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(8, 78, 48, 4);
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(8, 82, 48, 1);
  ctx.fillRect(10, 83, 3, 12);
  ctx.fillRect(51, 83, 3, 12);
  // the engine on the bench (grey if you haven't built one yet)
  if (game && game.engine) {
    drawSprite(ENGINE, ENGINE_COLORS, 24, 65, 1);
  } else {
    ctx.fillStyle = '#3a4560';             // an empty stand
    ctx.fillRect(26, 74, 12, 4);
  }

  // ---- Supply depot: a desk with stacked crates and a clipboard ----
  drawSprite(CRATE, CRATE_COLORS, 66, 70, 1);
  drawSprite(CRATE, CRATE_COLORS, 77, 70, 1);
  drawSprite(CRATE, CRATE_COLORS, 71, 62, 1);
  ctx.fillStyle = '#6d7a9c';               // desk
  ctx.fillRect(64, 78, 36, 4);
  ctx.fillStyle = '#4a5470';
  ctx.fillRect(64, 82, 36, 13);
  ctx.fillStyle = '#3a4560';
  ctx.fillRect(66, 85, 14, 1);
  ctx.fillRect(84, 85, 14, 1);
  ctx.fillStyle = '#e8e6ff';               // clipboard
  ctx.fillRect(89, 73, 7, 5);
  ctx.fillStyle = '#8a8fb0';
  ctx.fillRect(90, 74, 5, 1);
  ctx.fillRect(90, 76, 4, 1);

  // ---- Arcade: a tall cabinet with a glowing screen ----
  ctx.fillStyle = '#0b0f1a';
  ctx.fillRect(113, 41, 24, 55);
  ctx.fillStyle = '#5b2fb0';
  ctx.fillRect(114, 42, 22, 53);
  ctx.fillStyle = '#9b5cff';
  ctx.fillRect(114, 42, 22, 5);            // light-up sign on top
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(118, 44, 14, 1);
  ctx.fillStyle = '#07041a';               // the screen
  ctx.fillRect(116, 50, 18, 14);
  // a tiny Fuel Mix bar playing on the screen
  const t = performance.now() / 1000;
  const zone = Math.floor((Math.sin(t * 0.8) + 1) * 3.5);
  ctx.fillStyle = '#1b1240';
  ctx.fillRect(117, 56, 16, 3);
  ctx.fillStyle = '#3ddc84';
  ctx.fillRect(117 + zone * 2, 56, 2, 3);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(117 + Math.floor((Math.sin(t * 0.8 + 0.4) + 1) * 3.5) * 2, 55, 1, 5);
  ctx.fillStyle = '#3b2d7a';               // control panel
  ctx.fillRect(114, 67, 22, 6);
  ctx.fillStyle = '#e05d5d';               // joystick and buttons
  ctx.fillRect(118, 65, 2, 3);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(126, 69, 2, 2);
  ctx.fillStyle = '#9be7ff';
  ctx.fillRect(130, 69, 2, 2);

  // ---- Your country's banner on the wall ----
  ctx.fillStyle = '#c9c9d9';
  ctx.fillRect(8, 12, 22, 1);
  ctx.fillStyle = game ? game.me.color : '#ffffff';
  ctx.fillRect(10, 13, 18, 20);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(17, 20, 4, 4);              // a gold emblem
  ctx.fillRect(10, 33, 3, 3);
  ctx.fillRect(25, 33, 3, 3);

  // ---- Ceiling lights ----
  ctx.fillStyle = '#fff3b0';
  for (const x of [24, 80, 136]) ctx.fillRect(x - 6, 6, 12, 1);
}

function drawBase() {
  drawSpace();                 // space shows through the window
  ctx.drawImage(room, 0, 0);
  drawRoomFurniture();
}

// ---------- 7. Inside the rooms ----------
function hasMaterials(cost) {
  return game.materials.metal >= cost.metal &&
         game.materials.fuel >= cost.fuel &&
         game.materials.electronics >= cost.electronics;
}
function costLine(have, need, text) {
  return `<span class="${have >= need ? 'green' : 'red'}">${text}</span>`;
}

function openWorkshop() {
  const c = ENGINE_COST;
  const engineText = game.engine
    ? `<p>Your engine: <span class="gold">MK1, quality ${game.engine.quality}%</span>, ` +
      `lasts about ${game.engine.launches} launches.</p>`
    : '<p>You have no engine yet.</p>';
  const canBuild = game.ap >= 1 && game.budget >= c.money && hasMaterials(c);
  showDialog('WORKSHOP',
    engineText +
    '<p>Building an engine is a big moment: you test it with <span class="sky">FUEL MIX</span>. ' +
    'A better score means a longer-lasting engine and more funding.</p>' +
    '<p>Cost: ' + [
      costLine(game.ap, 1, '1 ACTION'),
      costLine(game.budget, c.money, game.me.money(c.money)),
      costLine(game.materials.metal, c.metal, c.metal + ' METAL'),
      costLine(game.materials.fuel, c.fuel, c.fuel + ' FUEL'),
      costLine(game.materials.electronics, c.electronics, c.electronics + ' ELECTRONICS'),
    ].join(', ') + '</p>',
    [
      { label: game.engine ? 'BUILD NEW ENGINE' : 'BUILD ENGINE MK1', disabled: !canBuild, onClick: buildEngine },
      { label: 'LEAVE', onClick: hideDialog },
    ]);
}

function buildEngine() {
  const c = ENGINE_COST;
  game.ap -= 1;
  game.budget -= c.money;
  game.materials.metal -= c.metal;
  game.materials.fuel -= c.fuel;
  game.materials.electronics -= c.electronics;
  setMode('fuelmix');
  FuelMix.start({
    title: 'BUILD ENGINE MK1',
    onFinish: (quality) => {
      const launches = 1 + Math.floor(quality / 20);
      const bonus = quality * 2;                     // up to 200k extra funding
      game.engine = { quality, launches };
      game.budget += bonus;
      // Your ship only moves forward on the Mars bar, never back
      game.progress = Math.max(game.progress, 1 + quality / 100 * 4);
      let verdict = quality >= 80 ? 'Superb engine!' : quality >= 50 ? 'Solid engine.' : 'Rough engine. It may fail early!';
      setMode('base');
      showDialog('ENGINE MK1 BUILT',
        `<p>Quality <span class="gold">${quality}%</span>. ${verdict}</p>` +
        `<p>It should last about ${launches} launch${launches === 1 ? '' : 'es'}.</p>` +
        `<p class="green">Impressed leaders give you ${game.me.money(bonus)} extra funding.</p>`,
        [{ label: 'BACK TO BASE', onClick: hideDialog }]);
    },
  });
}

function openDepot() {
  showDialog('SUPPLY DEPOT',
    '<p>Send trucks around the country to gather materials.</p>' +
    `<p class="sky">The ${game.me.name} is rich in ` +
    (game.me.collect.electronics[1] > 2 ? 'electronics.' : 'metal and fuel.') + '</p>' +
    '<p>Cost: ' + costLine(game.ap, 1, '1 ACTION') + '</p>',
    [
      { label: 'COLLECT MATERIALS', disabled: game.ap < 1, onClick: collectMaterials },
      { label: 'LEAVE', onClick: hideDialog },
    ]);
}

function collectMaterials() {
  game.ap -= 1;
  const got = {};
  for (const m of Object.keys(MATERIAL_NAMES)) {
    const [min, max] = game.me.collect[m];
    got[m] = randomBetween(min, max);
    game.materials[m] += got[m];
  }
  renderTopBar();
  showDialog('MATERIALS COLLECTED',
    '<p>' + Object.keys(got).map((m) => `<span class="gold">+${got[m]}</span> ${MATERIAL_NAMES[m]}`).join('<br>') + '</p>',
    [{ label: 'OK', onClick: hideDialog }]);
}

function openArcade() {
  showDialog('ARCADE',
    '<p>Replay mini games you have unlocked, just for fun.</p>' +
    '<p class="sky">Free to play. No actions used, no rewards.</p>',
    [
      { label: 'PLAY FUEL MIX', onClick: playArcadeFuelMix },
      { label: 'LEAVE', onClick: hideDialog },
    ]);
}

function playArcadeFuelMix() {
  setMode('fuelmix');
  FuelMix.start({
    title: 'ARCADE: FUEL MIX',
    onFinish: (quality) => {
      setMode('base');
      showDialog('PRACTICE DONE',
        `<p>Your score: <span class="gold">${quality}%</span></p>`,
        [{ label: 'PLAY AGAIN', onClick: playArcadeFuelMix }, { label: 'BACK TO BASE', onClick: hideDialog }]);
    },
  });
}

// ---------- 8. Ending a turn ----------
document.getElementById('endTurn').addEventListener('click', () => {
  if (!dialog.hidden || mode !== 'base') return;
  game.turn += 1;
  game.ap = ACTION_POINTS;
  game.budget += game.me.income;
  game.rivalProgress = Math.min(100, game.rivalProgress + 0.4 + Math.random() * 0.6);
  const news = RIVAL_NEWS[game.newsIndex % RIVAL_NEWS.length].replace('{R}', game.rival.people);
  game.newsIndex += 1;
  renderTopBar();
  showDialog('SPACE NEWS',
    `<p class="sky">${dateText()}</p>` +
    `<p>"${news}"</p>` +
    `<p class="green">Your government gives you ${game.me.money(game.me.income)} for the new season.</p>`,
    [{ label: 'CONTINUE', onClick: hideDialog }]);
});

// ---------- 9. The game loop: update, draw, repeat ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (mode === 'fuelmix') {
    FuelMix.update(dt);
    FuelMix.draw();
  } else {
    updateStars(dt, false);
    drawBase();
  }
  requestAnimationFrame(loop);
}

showCountryPicker();
requestAnimationFrame(loop);
