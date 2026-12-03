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
    parts: {},                          // the ship parts you've built, e.g. parts.engine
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
  document.getElementById('hud').hidden = mode !== 'fuelmix' && mode !== 'wire';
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
    'then build your rocket\'s engine and guidance computer at the Workshop bench.</p>',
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
  // the engine on the bench (an empty stand if you haven't built one yet)
  if (game && game.parts.engine) {
    drawSprite(ENGINE, ENGINE_COLORS, 14, 65, 1);
  } else {
    ctx.fillStyle = '#3a4560';
    ctx.fillRect(16, 74, 12, 4);
  }
  // the guidance computer: a box with blinking lights
  if (game && game.parts.guidance) {
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(36, 68, 16, 10);
    ctx.fillStyle = '#4a5470';
    ctx.fillRect(37, 69, 14, 9);
    const blink = Math.floor(performance.now() / 400) % 3;
    ctx.fillStyle = blink === 0 ? '#3ddc84' : '#1f5c3d';
    ctx.fillRect(39, 71, 2, 2);
    ctx.fillStyle = blink === 1 ? '#ffd166' : '#6b5520';
    ctx.fillRect(43, 71, 2, 2);
    ctx.fillStyle = blink === 2 ? '#9be7ff' : '#2a5a6b';
    ctx.fillRect(47, 71, 2, 2);
    ctx.fillStyle = '#16402f';
    ctx.fillRect(39, 75, 10, 1);
  } else {
    ctx.fillStyle = '#3a4560';
    ctx.fillRect(38, 74, 12, 4);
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

// The parts you can build in the workshop. Each one has its own mini game.
// "mode" is the screen the mini game uses; "game" is the mini game itself.
const PARTS = {
  engine: {
    name: 'ENGINE MK1', gameName: 'FUEL MIX', mode: 'fuelmix', game: FuelMix,
    cost: { money: 150, metal: 3, fuel: 2, electronics: 1 },
  },
  guidance: {
    name: 'GUIDANCE MK1', gameName: 'WIRE THE BRAIN', mode: 'wire', game: WireBrain,
    cost: { money: 120, metal: 1, fuel: 0, electronics: 3 },
  },
};

function canAfford(cost) {
  return game.ap >= 1 && game.budget >= cost.money && hasMaterials(cost);
}
function costText(c) {
  const bits = [costLine(game.ap, 1, '1 ACTION'), costLine(game.budget, c.money, game.me.money(c.money))];
  for (const m of Object.keys(MATERIAL_NAMES)) {
    if (c[m] > 0) bits.push(costLine(game.materials[m], c[m], c[m] + ' ' + MATERIAL_NAMES[m]));
  }
  return bits.join(', ');
}

function openWorkshop() {
  let html = '<p class="sky">Building a part is a big moment: you play its mini game, ' +
    'and a better score means a longer-lasting part and more funding.</p>';
  const buttons = [];
  for (const key of Object.keys(PARTS)) {
    const p = PARTS[key];
    const built = game.parts[key];
    html += `<p><span class="gold">${p.name}</span> (${p.gameName}): ` +
      (built ? `quality ${built.quality}%, lasts about ${built.launches} launches.` : 'not built yet.') +
      `<br>Cost: ${costText(p.cost)}</p>`;
    buttons.push({
      label: (built ? 'REBUILD ' : 'BUILD ') + p.name.split(' ')[0],
      disabled: !canAfford(p.cost),
      onClick: () => buildPart(key),
    });
  }
  buttons.push({ label: 'LEAVE', onClick: hideDialog });
  showDialog('WORKSHOP', html, buttons);
}

function buildPart(key) {
  const p = PARTS[key];
  const c = p.cost;
  game.ap -= 1;
  game.budget -= c.money;
  for (const m of Object.keys(MATERIAL_NAMES)) game.materials[m] -= c[m];
  setMode(p.mode);
  p.game.start({
    title: 'BUILD ' + p.name,
    onFinish: (quality) => {
      const launches = 1 + Math.floor(quality / 20);
      const bonus = quality * 2;                     // up to 200k extra funding
      game.parts[key] = { quality, launches };
      game.budget += bonus;
      // Each part moves your ship along the Mars bar. It never moves back.
      let total = 0;
      for (const k of Object.keys(game.parts)) total += 1 + game.parts[k].quality / 100 * 4;
      game.progress = Math.max(game.progress, total);
      const verdict = quality >= 80 ? 'Superb work!' : quality >= 50 ? 'Solid work.' : 'Rough work. It may fail early!';
      setMode('base');
      showDialog(p.name + ' BUILT',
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
  const buttons = Object.keys(PARTS).map((key) => ({
    label: 'PLAY ' + PARTS[key].gameName,
    onClick: () => playArcade(key),
  }));
  buttons.push({ label: 'LEAVE', onClick: hideDialog });
  showDialog('ARCADE',
    '<p>Replay mini games you have unlocked, just for fun.</p>' +
    '<p class="sky">Free to play. No actions used, no rewards.</p>',
    buttons);
}

function playArcade(key) {
  const p = PARTS[key];
  setMode(p.mode);
  p.game.start({
    title: 'ARCADE: ' + p.gameName,
    onFinish: (quality) => {
      setMode('base');
      showDialog('PRACTICE DONE',
        `<p>Your score: <span class="gold">${quality}%</span></p>`,
        [{ label: 'PLAY AGAIN', onClick: () => playArcade(key) }, { label: 'BACK TO BASE', onClick: hideDialog }]);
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
  } else if (mode === 'wire') {
    WireBrain.update(dt);
    WireBrain.draw();
  } else {
    updateStars(dt, false);
    drawBase();
  }
  requestAnimationFrame(loop);
}

showCountryPicker();
requestAnimationFrame(loop);
