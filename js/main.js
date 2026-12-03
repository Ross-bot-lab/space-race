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
    'then build your first engine in the Workshop.</p>',
    [{ label: "LET'S GO", onClick: hideDialog }]);
}

// ---------- 6. The space centre and its buildings ----------
// Only the buildings you have are shown. More will appear as you progress.
const BUILDINGS = [
  { id: 'workshop', name: 'WORKSHOP', x: 12, y: 50, w: 42, h: 30, roof: '#3b6dff', open: openWorkshop },
  { id: 'depot',    name: 'SUPPLY DEPOT', x: 62, y: 56, w: 36, h: 24, roof: '#ff8c42', open: openDepot },
  { id: 'arcade',   name: 'ARCADE', x: 106, y: 50, w: 42, h: 30, roof: '#9b5cff', open: openArcade },
];

// Make a clickable button over each building
(function makeHotspots() {
  const holder = document.getElementById('hotspots');
  for (const b of BUILDINGS) {
    const btn = document.createElement('button');
    btn.className = 'hotspot';
    btn.style.left = (b.x / W * 100) + '%';
    btn.style.top = ((b.y - 8) / H * 100) + '%';
    btn.style.width = (b.w / W * 100) + '%';
    btn.style.height = ((b.h + 8) / H * 100) + '%';
    btn.innerHTML = `<span>${b.name}</span>`;
    btn.setAttribute('aria-label', 'Enter the ' + b.name.toLowerCase());
    btn.addEventListener('click', () => { if (dialog.hidden) b.open(); });
    holder.appendChild(btn);
  }
})();

// The ground, drawn once with a few random speckles
const ground = document.createElement('canvas');
ground.width = W;
ground.height = H;
(function drawGround() {
  const g = ground.getContext('2d');
  g.fillStyle = '#1c2433';
  g.fillRect(0, 36, W, H - 36);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = Math.random() < 0.5 ? '#232d40' : '#161c29';
    g.fillRect(Math.floor(Math.random() * W), 37 + Math.floor(Math.random() * (H - 37)), 1, 1);
  }
  g.fillStyle = '#2b3650';                     // the horizon line
  g.fillRect(0, 36, W, 1);
  g.fillStyle = '#3a4560';                     // a road along the front
  g.fillRect(0, 96, W, 6);
  g.fillStyle = '#ffd166';
  for (let x = 2; x < W; x += 8) g.fillRect(x, 99, 4, 1);
})();

function drawBuilding(b) {
  const doorX = b.x + Math.floor(b.w / 2) - 4;
  ctx.fillStyle = '#0b0f1a';                   // outline
  ctx.fillRect(b.x - 1, b.y - 7, b.w + 2, b.h + 8);
  ctx.fillStyle = '#5a6684';                   // walls
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#6d7a9c';                   // wall highlight
  ctx.fillRect(b.x, b.y, b.w, 2);
  ctx.fillStyle = b.roof;                      // roof
  ctx.fillRect(b.x, b.y - 6, b.w, 6);
  ctx.fillStyle = '#ffffff33';
  ctx.fillRect(b.x, b.y - 6, b.w, 1);
  ctx.fillStyle = '#ffd166';                   // lit windows
  for (let wx = b.x + 4; wx < b.x + b.w - 4; wx += 8) {
    if (wx + 4 > doorX && wx < doorX + 8) continue;
    ctx.fillRect(wx, b.y + 6, 4, 4);
  }
  ctx.fillStyle = '#0b0f1a';                   // doorway
  ctx.fillRect(doorX, b.y + b.h - 12, 8, 12);
  ctx.fillStyle = '#9be7ff';
  ctx.fillRect(doorX, b.y + b.h - 12, 8, 1);
  ctx.fillStyle = '#3a4560';                   // path to the road
  ctx.fillRect(doorX + 1, b.y + b.h, 6, 96 - (b.y + b.h));
}

function drawBase() {
  drawSpace();
  ctx.drawImage(ground, 0, 0);
  for (const b of BUILDINGS) drawBuilding(b);
  // A flag pole with your country's colour
  ctx.fillStyle = '#c9c9d9';
  ctx.fillRect(4, 104, 1, 14);
  ctx.fillStyle = game ? game.me.color : '#ffffff';
  ctx.fillRect(5, 104, 7, 5);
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
