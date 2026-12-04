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
    strengths: 'More money every season. Lots of ELECTRONICS, so guidance computers are easy to build.',
    rich: 'ELECTRONICS',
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
    strengths: 'Lots of METAL and FUEL, so engines and fuel tanks are easy to build. Less money each season.',
    rich: 'METAL and FUEL',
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
let mode = 'pick';      // 'pick', 'base', 'hangar', or a mini game: 'fuelmix', 'wire', 'chef'
let game = null;        // filled in when you pick a country

function newGame(countryKey) {
  const me = COUNTRIES[countryKey];
  const rivalKey = countryKey === 'usa' ? 'ussr' : 'usa';
  game = {
    me: me,
    countryKey: countryKey,
    rival: COUNTRIES[rivalKey],
    turn: 0,                            // 0 = Spring 1957
    budget: me.startBudget,
    ap: ACTION_POINTS,
    materials: { ...me.startMaterials },
    parts: {},                          // the ship parts you've built, e.g. parts.engine
    progress: 0,                        // your progress to Mars, 0 to 100
    rivalProgress: 0,                   // your rival's progress to Mars
    newsIndex: 0,
    crew: makeCrew(countryKey),         // your six crew members
    food: [],                           // meals ready to eat
    satellites: 0,                      // satellites you have put in orbit
    allies: makeAllies(),               // friendly countries and how much they like you
    done: {},                           // achievements you have unlocked
    stats: { collected: 0, meals: 0 },  // running totals for achievements
    research: { current: null, done: {} },   // the Research Lab: what's being worked on, and what's finished
    difficulty: chosenDifficulty,       // EASY / NORMAL / HARD, picked on the start screen (polish.js)
    animals: makeAnimals(countryKey),   // space animals in the Kennel
  };
  document.documentElement.style.setProperty('--you', me.color);
  document.documentElement.style.setProperty('--rival', game.rival.color);
  newAllyMessage();                     // a friendly country calls on day one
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
function hideDialog() {
  dialog.hidden = true;
  if (mode === 'room') refreshRoom();     // numbers in the room's panel may have changed
}

// ---------- 4. Switching between screens ----------
function setMode(newMode) {
  mode = newMode;
  const inBase = mode === 'base';
  document.getElementById('topbar').hidden = mode === 'pick';
  document.getElementById('baseBar').hidden = !inBase;
  document.getElementById('hotspots').hidden = !inBase;
  document.getElementById('hud').hidden = !['fuelmix', 'wire', 'chef', 'seam', 'flight', 'supply', 'favour', 'calm', 'landing', 'sim', 'orbit', 'walk', 'cruise', 'moonland', 'moonwalk', 'checkup', 'dock', 'storm', 'greenhouse', 'marsland', 'marsbase', 'rover'].includes(mode);
  document.getElementById('simControls').hidden = mode !== 'sim';
  document.getElementById('snapControls').hidden = mode !== 'orbit';
  document.getElementById('beatControls').hidden = mode !== 'checkup';
  document.getElementById('walkControls').hidden = !['walk', 'cruise', 'moonland', 'moonwalk', 'dock', 'storm', 'marsland', 'rover'].includes(mode);
  document.getElementById('greenControls').hidden = mode !== 'greenhouse';
  document.getElementById('calmControls').hidden = mode !== 'calm';
  document.getElementById('landControls').hidden = mode !== 'landing';
  document.getElementById('radioControls').hidden = mode !== 'favour';
  document.getElementById('driveControls').hidden = mode !== 'supply';
  document.getElementById('flightControls').hidden = mode !== 'flight';
  document.getElementById('seamControls').hidden = mode !== 'seam';
  document.getElementById('controls').hidden = mode !== 'fuelmix';
  document.getElementById('chefControls').hidden = mode !== 'chef';
  document.getElementById('hangarPanel').hidden = mode !== 'hangar';
  document.getElementById('crewSpots').hidden = mode !== 'hangar';
  document.getElementById('labPanel').hidden = mode !== 'lab';
  document.getElementById('roomPanel').hidden = mode !== 'room';
  document.getElementById('backArrow').hidden = !['hangar', 'lab', 'room'].includes(mode);
  if (!inBase) document.getElementById('chatSpot').hidden = true;
  document.getElementById('skipBtn').hidden = !(game && game.test && SKIPS.some((k) => k.mode === mode));   // skip.js
  if (game && game.test && mode === 'base') game.ap = ACTION_POINTS;   // test mode: actions never run out
  if (game) renderTopBar();
}

function renderTopBar() {
  document.getElementById('date').innerHTML = (game.players === 2 ?
    `<span class="playerTag">${game.playerNum === 1 ? '&#9664; P1' : 'P2 &#9654;'}</span> ` : '') + dateText();
  document.getElementById('budget').textContent = game.me.money(game.budget);
  document.getElementById('ap').textContent =
    'ACTIONS ' + '■'.repeat(game.ap) + '□'.repeat(ACTION_POINTS - game.ap);
  document.getElementById('materials').innerHTML = Object.keys(MATERIAL_NAMES)
    .map((m) => `<span>${MATERIAL_NAMES[m]} <b>${game.materials[m]}</b></span>`).join('') +
    `<span>FOOD <b>${game.food.length}</b></span>`;
  // The bar: your ship and your rival's colour, from 0% to 100% of the way to Mars
  document.getElementById('ship').style.left = `calc(${game.progress}% - ${game.progress / 100 * 20}px)`;
  document.getElementById('rivalFill').style.width = game.rivalProgress + '%';
  // Colour behind your rocket: green if you're ahead of your rival, red if you're behind
  const myFill = document.getElementById('myFill');
  myFill.style.width = `calc(${game.progress}% - ${game.progress / 100 * 20}px + 10px)`;
  myFill.classList.toggle('behind', game.progress < game.rivalProgress);
}

// ---------- 5. Picking 1 or 2 players, then your country ----------
function showCountryPicker() {
  setMode('pick');
  const saved = readSave();
  const buttons = [
    { label: '1 PLAYER', onClick: showOnePlayerPicker },
    { label: '2 PLAYERS', onClick: showTwoPlayerPicker },
    { label: 'TEST MODE', onClick: showTestPicker },
    { label: 'HOW TO PLAY', onClick: () => showGuide() },
  ];
  if (saved) buttons.unshift({ label: '&#128190; CONTINUE SAVED GAME', onClick: () => loadGame(saved) });
  let savedText = '';
  if (saved) {
    const g = saved.duo ? saved.players[0] : saved;
    savedText = `<p class="gold">You have a saved game: ` +
      (saved.duo ? `2 players, ${COUNTRIES[saved.players[0].countryKey].name} v ${COUNTRIES[saved.players[1].countryKey].name}` : COUNTRIES[saved.countryKey].name) +
      `, ${SEASONS[g.turn % 4]} ${1957 + Math.floor(g.turn / 4)}.</p>`;
  }
  showDialog('SPACE RACE',
    (typeof titleHtml === 'function' ? titleHtml() : '') +
    '<p>It is spring 1957. The race to space has begun.</p>' + savedText +
    '<p class="sky">How many players?</p>' +
    '<p><span class="gold">1 PLAYER:</span> race against a computer country.</p>' +
    '<p><span class="gold">2 PLAYERS:</span> two people take turns on this computer, one country each.</p>',
    buttons);
}
function countryCardsHtml() {
  return Object.values(COUNTRIES).map((c) =>
      `<div class="countryCard"><b style="color:${c.color === '#3b6dff' ? '#7aa6ff' : '#ff6b7a'}">${c.name}</b>` +
      `<span>Starts with ${c.money(c.startBudget)}, plus ${c.money(c.income)} a season.</span>` +
      `<span>Plenty of: <span class="gold">${c.rich}</span></span>` +
      `<span class="sky">${c.strengths}</span></div>`).join('');
}
function showOnePlayerPicker() {
  showDialog('1 PLAYER',
    '<p class="sky">Which space agency will you lead?</p>' + countryCardsHtml(),
    [
      { label: '<span class="flag usa"></span>USA', onClick: () => startGame('usa') },
      { label: '<span class="flag ussr"></span>SOVIET UNION', onClick: () => startGame('ussr') },
      { label: 'BACK', onClick: showCountryPicker },
    ]);
  addGameDifficulty();
}

// ---------- Saving and loading ----------
// The save lives in this web browser, so it is there next time you open the game here.
const SAVE_KEY = 'spaceRaceSave';
function readSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (data && data.duo) return data.players && data.players.every((g) => COUNTRIES[g.countryKey]) ? data : null;
    return data && COUNTRIES[data.countryKey] ? data : null;
  } catch (e) { return null; }
}
function clearSave() {                  // restarting wipes the old save
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing saved: fine */ }
}
function saveGame() {
  // "me" and "rival" hold functions, so we save just the country key and rebuild them on load
  const strip = (g) => { const { me, rival, ...rest } = g; return rest; };
  const data = duo ? { duo: true, current: duo.current, players: duo.players.map(strip) } : strip(game);
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    showDialog('GAME SAVED',
      `<p class="green">Saved: ${dateText()}.</p>` +
      '<p class="sky">Next time you open the game, pick CONTINUE SAVED GAME to carry on from here.</p>' +
      '<p style="opacity:0.7">The save is kept in this web browser on this device.</p>',
      [{ label: 'OK', onClick: hideDialog }]);
  } catch (e) {
    showDialog('COULD NOT SAVE',
      '<p class="red">This browser would not let the game save (it may be in private mode).</p>',
      [{ label: 'OK', onClick: hideDialog }]);
  }
}
function loadGame(saved) {
  if (saved.duo) { loadTwoPlayer(saved); return; }
  duo = null;
  rebuildSaved(saved);
  RoomCrew.reset();
  setMode('base');
  hideDialog();
}
function rebuildSaved(saved) {        // turns a saved game back into a playable one
  newGame(saved.countryKey);
  Object.assign(game, saved);
  game.research = game.research || { current: null, done: {} };   // saves from before the Research Lab
  game.animals = game.animals || makeAnimals(game.countryKey);     // saves from before the Kennel
  return game;
}
document.getElementById('saveBtn').addEventListener('click', () => {
  if (!dialog.hidden || mode !== 'base') return;
  saveGame();
});

// TEST MODE: for trying things out quickly. You start with every part built,
// lots of money and materials, food, and a well-fed, happy crew.
function showTestPicker() {
  showDialog('TEST MODE',
    '<p>Start with everything ready: all rocket parts built, lots of money and materials, and plenty of food.</p>' +
    '<p class="sky">Good for testing launch day or anything else. Which country?</p>',
    [
      { label: '<span class="flag usa"></span>USA', onClick: () => startTestGame('usa') },
      { label: '<span class="flag ussr"></span>SOVIET UNION', onClick: () => startTestGame('ussr') },
      { label: 'BACK', onClick: showCountryPicker },
    ]);
}
function startTestGame(countryKey) {
  duo = null;
  newGame(countryKey);
  game.test = true;
  game.budget = 9000;
  game.materials = { metal: 30, fuel: 30, electronics: 30 };
  for (const k of ['engine', 'guidance', 'tank']) { game.parts[k] = { quality: 75, launches: 9 }; game.done['build_' + k] = true; }
  game.progress = 15;
  game.research.done = { engine2: true };   // test mode: Mk2 engine already researched
  for (const a of game.animals) { a.full = 100; a.training = 60; }   // test mode: animals ready to fly
  game.research.done.capsule = true; game.done.animalFlight = true;   // test mode: crewed flights unlocked
  crewMember('pilot').trained = 60;                                   // test mode: the pilot is trained
  game.research.done.moonrocket = true; game.research.done.lander = true;   // test mode: Moon missions unlocked
  game.research.done.station = true;                                        // test mode: space station unlocked
  for (const k of ['nuclear', 'marsship', 'marslander', 'basekit']) game.research.done[k] = true;   // test mode: Mars unlocked
  crewMember('astronaut1').trained = 60; crewMember('astronaut2').trained = 60;
  crewMember('astronaut1').longStay = true;                                 // test mode: someone has done a long stay
  for (let i = 0; i < 6; i++) game.food.push({ made: 0 });
  setMode('base');
  hideDialog();
}

function startGame(countryKey) {
  duo = null;
  newGame(countryKey);
  setMode('base');
  showDialog('WELCOME, DIRECTOR',
    `<p>You lead the <span class="gold">${game.me.name}</span> space program.</p>` +
    `<p>Your rival is the <span class="red">${game.rival.name}</span>.</p>` +
    '<p class="gold">You are the Director: you give the orders, and your crew do the jobs.</p>' +
    '<p class="sky">Each season you get 4 actions. Visit the Supply Depot for materials, ' +
    'then build your rocket\'s engine and guidance computer at the Workshop bench.</p>' +
    '<p>Your crew of six gets hungry as they work. Cook and feed them at the Canteen, ' +
    'and check on them in the Hangar.</p>',
    [{ label: "LET'S GO", onClick: hideDialog }]);
}

// ---------- 6. The space centre: one big room with stations ----------
// Only the stations you have are shown. More will appear as you progress.
// x, y, w, h is the clickable area on the 160 x 120 canvas.
const STATIONS = [
  { id: 'embassy',  name: 'EMBASSY', x: 1, y: 31, w: 20, h: 42, open: openEmbassy },
  { id: 'workshop', name: 'WORKSHOP', x: 21, y: 31, w: 20, h: 42, open: openWorkshop, low: true },
  { id: 'lab',      name: 'LAB', x: 42, y: 31, w: 18, h: 42, open: openLab },
  { id: 'canteen',  name: 'CANTEEN', x: 61, y: 33, w: 20, h: 40, open: openCanteen },
  { id: 'kennel',   name: 'KENNEL', x: 83, y: 33, w: 20, h: 40, open: openKennel, low: true },
  { id: 'depot',    name: 'SUPPLY DEPOT', x: 85, y: 74, w: 24, h: 22, open: openDepot },
  { id: 'goals',    name: 'GOALS', x: 111, y: 8, w: 20, h: 28, open: openGoals },
  { id: 'arcade',   name: 'ARCADE', x: 110, y: 40, w: 22, h: 56, open: () => openArcade() },
  { id: 'hangar',   name: 'HANGAR', x: 134, y: 14, w: 24, h: 58, open: openHangar },
  { id: 'flag',     name: '', x: 5, y: 12, w: 24, h: 17, open: openFlag, secret: true },   // a secret!
];

// Make a clickable button over each station
(function makeHotspots() {
  const holder = document.getElementById('hotspots');
  for (const s of STATIONS) {
    const btn = document.createElement('button');
    btn.className = 'hotspot' + (s.low ? ' low' : '');   // 'low' labels sit lower so they don't overlap their neighbours
    if (s.secret) btn.className += ' secret';           // no label and no outline: you have to find it
    btn.style.left = (s.x / W * 100) + '%';
    btn.style.top = (s.y / H * 100) + '%';
    btn.style.width = (s.w / W * 100) + '%';
    btn.style.height = (s.h / H * 100) + '%';
    btn.innerHTML = `<span>${s.name}</span>`;
    btn.setAttribute('aria-label', s.secret ? 'Your flag' : 'Go to the ' + s.name.toLowerCase());
    btn.addEventListener('click', () => { if (dialog.hidden) s.open(); });
    holder.appendChild(btn);
  }
})();

// ---------- Easter egg: click your flag for a message from your leaders ----------
const FLAG_MESSAGES = {
  usa: [
    ['THE WHITE HOUSE', 'The President says: "The whole nation is cheering for you, Director. Keep reaching for the stars!"'],
    ['CONGRESS', '"Both sides of Congress agree on one thing: our space program is the best in the world!"'],
    ['THE WHITE HOUSE', '"The President watched your last test on television and gave a big thumbs up!"'],
    ['A SCHOOL CLASS', '"Our whole class wants to be astronauts when we grow up. Thank you!"'],
    ['THE GOVERNOR', '"Our state is proud to help build your rockets. Keep up the great work!"'],
    ['THE WHITE HOUSE', '"We choose to keep going, not because it is easy, but because it is hard!"'],
  ],
  ussr: [
    ['THE KREMLIN', 'The Premier says: "The whole Soviet Union is proud of you, Comrade Director!"'],
    ['MOSCOW RADIO', '"Tonight\'s news: our brave space workers lead the way to the stars!"'],
    ['THE KREMLIN', '"The Premier watched your last test and cheered loudly. Keep going!"'],
    ['A SCHOOL CLASS', '"Our whole class wants to be cosmonauts when we grow up. Thank you!"'],
    ['THE FACTORY WORKERS', '"Our factory works day and night to build your rockets. Good luck, comrades!"'],
    ['THE KREMLIN', '"The stars are waiting for us. Onward, Comrade Director!"'],
  ],
};
function openFlag() {
  const list = FLAG_MESSAGES[game.countryKey];
  const [from, text] = list[Math.floor(Math.random() * list.length)];
  let secret = '';
  if (!game.done.foundFlag) {                // the first time you find it: a little reward
    game.done.foundFlag = true;
    game.budget += 50;
    for (const c of game.crew) c.mood = Math.min(100, c.mood + 5);
    renderTopBar();
    secret = `<p class="gold">&#11088; You found a secret! Your leaders send ${game.me.money(50)} and your crew feel a bit happier.</p>`;
  }
  showDialog('A MESSAGE FROM ' + from, `<p>${text}</p>` + secret, [{ label: 'THANK YOU!', onClick: hideDialog }]);
}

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
const WINDOW = { x: 64, y: 10, w: 42, h: 19 };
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
  // Window frame and cross bar
  r.fillStyle = '#5a6684';
  r.fillRect(WINDOW.x - 2, WINDOW.y - 2, WINDOW.w + 4, 2);
  r.fillRect(WINDOW.x - 2, WINDOW.y + WINDOW.h, WINDOW.w + 4, 3);
  r.fillRect(WINDOW.x - 2, WINDOW.y, 2, WINDOW.h);
  r.fillRect(WINDOW.x + WINDOW.w, WINDOW.y, 2, WINDOW.h);
  r.fillRect(WINDOW.x + WINDOW.w / 2 - 1, WINDOW.y, 2, WINDOW.h);
  // The Research Lab door (the same height as the other doors), with a little round window and a sign
  r.fillStyle = '#1a1426'; r.fillRect(42, 31, 18, 41);
  r.fillStyle = '#c9cde0'; r.fillRect(43, 32, 16, 40);
  r.fillStyle = '#e8e6ff'; r.fillRect(44, 33, 14, 39);
  r.fillStyle = '#1a1426'; r.fillRect(47, 42, 8, 8);
  r.fillStyle = '#4da3ff'; r.fillRect(48, 43, 6, 6);
  r.fillStyle = '#9be7ff'; r.fillRect(48, 43, 2, 2);
  r.fillStyle = '#8a8fb0'; r.fillRect(55, 54, 2, 4);          // handle
  r.fillStyle = '#3ddc84'; r.fillRect(45, 34, 12, 6);           // green LAB sign
  r.fillStyle = '#0b3d22';
  // tiny L A B letters
  r.fillRect(46, 35, 1, 4); r.fillRect(46, 38, 2, 1);
  r.fillRect(49, 35, 2, 1); r.fillRect(49, 35, 1, 4); r.fillRect(51, 36, 1, 3); r.fillRect(49, 37, 3, 1);
  r.fillRect(53, 35, 1, 4); r.fillRect(54, 35, 1, 1); r.fillRect(54, 37, 1, 1); r.fillRect(54, 38, 1, 1); r.fillRect(55, 36, 1, 1);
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
  // Mars poster above the arcade: the goal!
  r.fillStyle = '#0b0f1a';
  r.fillRect(111, 8, 20, 28);
  r.fillStyle = '#1b1240';
  r.fillRect(112, 9, 18, 26);
  for (let y = -6; y <= 6; y++) {
    for (let x = -6; x <= 6; x++) {
      if (x * x + y * y <= 36) {
        r.fillStyle = (x + y) % 3 === 0 ? '#b5482a' : '#d9653b';
        r.fillRect(121 + x, 19 + y, 1, 1);
      }
    }
  }
  r.fillStyle = '#ffd166';
  r.fillRect(115, 29, 12, 2);
  // Doors to the Embassy, Workshop, Canteen and Kennel (see rooms.js)
  drawDoors(r);
  // The big hangar door on the right
  r.fillStyle = '#0b0f1a';
  r.fillRect(133, 13, 26, 61);
  r.fillStyle = '#4a5470';
  r.fillRect(135, 19, 22, 53);
  r.fillStyle = '#3a4560';
  for (let y = 22; y < 72; y += 4) r.fillRect(135, y, 22, 1);
  for (let x = 135; x < 157; x += 4) {     // yellow and black warning stripes
    r.fillStyle = (x / 4) % 2 === 0 ? '#ffd166' : '#0b0f1a';
    r.fillRect(x, 14, 4, 4);
  }
})();

function drawRoomFurniture() {
  const t = performance.now() / 1000;

  // ---- Hangar door light: blinks green ----
  ctx.fillStyle = Math.floor(t * 1.5) % 2 ? '#3ddc84' : '#1f5c3d';
  ctx.fillRect(153, 22, 2, 2);

  // ---- Your country's flag on the wall ----
  ctx.fillStyle = '#c9c9d9';               // the rail it hangs from
  ctx.fillRect(5, 12, 24, 1);
  if (game) drawFlag(game.countryKey, 6, 14);

  // ---- Ceiling lights ----
  ctx.fillStyle = '#fff3b0';
  for (const x of [18, 69, 121]) ctx.fillRect(x - 6, 6, 12, 1);
}

// The Supply Depot and the Arcade are drawn AFTER the crew,
// so the crew walk behind them instead of hiding them.
function drawFrontFurniture() {
  const t = performance.now() / 1000;
  // ---- Supply depot: a desk with stacked crates and a clipboard ----
  drawSprite(CRATE, CRATE_COLORS, 88, 76, 1);
  drawSprite(CRATE, CRATE_COLORS, 98, 76, 1);
  ctx.fillStyle = '#6d7a9c';
  ctx.fillRect(87, 84, 22, 3);
  ctx.fillStyle = '#4a5470';
  ctx.fillRect(87, 87, 22, 9);
  ctx.fillStyle = '#3a4560';
  ctx.fillRect(89, 90, 8, 1);
  ctx.fillRect(99, 90, 8, 1);
  ctx.fillStyle = '#e8e6ff';
  ctx.fillRect(102, 79, 6, 5);
  ctx.fillStyle = '#8a8fb0';
  ctx.fillRect(103, 80, 4, 1);
  ctx.fillRect(103, 82, 3, 1);

  // ---- Arcade: a tall cabinet with a glowing screen ----
  ctx.fillStyle = '#0b0f1a';
  ctx.fillRect(111, 41, 20, 55);
  ctx.fillStyle = '#5b2fb0';
  ctx.fillRect(112, 42, 18, 53);
  ctx.fillStyle = '#9b5cff';
  ctx.fillRect(112, 42, 18, 5);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(115, 44, 12, 1);
  ctx.fillStyle = '#07041a';
  ctx.fillRect(114, 50, 14, 12);
  const zone = Math.floor((Math.sin(t * 0.8) + 1) * 2.5);
  ctx.fillStyle = '#1b1240';
  ctx.fillRect(115, 55, 12, 3);
  ctx.fillStyle = '#3ddc84';
  ctx.fillRect(115 + zone * 2, 55, 2, 3);
  ctx.fillStyle = '#3b2d7a';
  ctx.fillRect(112, 65, 18, 6);
  ctx.fillStyle = '#e05d5d';
  ctx.fillRect(115, 63, 2, 3);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(122, 67, 2, 2);
  ctx.fillStyle = '#9be7ff';
  ctx.fillRect(126, 67, 2, 2);
}

// Pixel flags, 22 x 14 pixels. Also used in the hangar.
function drawFlag(countryKey, x, y) {
  ctx.fillStyle = '#0b0f1a';
  ctx.fillRect(x - 1, y - 1, 24, 16);
  if (countryKey === 'usa') {
    for (let i = 0; i < 7; i++) {          // 7 red and white stripes, 2 pixels each
      ctx.fillStyle = i % 2 === 0 ? '#c8102e' : '#ffffff';
      ctx.fillRect(x, y + i * 2, 22, 2);
    }
    ctx.fillStyle = '#2a3f9e';             // blue corner with white stars
    ctx.fillRect(x, y, 10, 8);
    ctx.fillStyle = '#ffffff';
    for (let sy = 1; sy < 8; sy += 2) for (let sx = (sy % 4 === 1 ? 1 : 2); sx < 10; sx += 2) ctx.fillRect(x + sx, y + sy, 1, 1);
  } else {
    ctx.fillStyle = '#cc0000';             // red flag
    ctx.fillRect(x, y, 22, 14);
    ctx.fillStyle = '#ffd700';             // gold star outline in the top corner
    ctx.fillRect(x + 4, y + 1, 1, 1);
    ctx.fillRect(x + 3, y + 2, 3, 1);
    ctx.fillRect(x + 2, y + 3, 5, 1);
    ctx.fillRect(x + 3, y + 4, 1, 1);
    ctx.fillRect(x + 5, y + 4, 1, 1);
    ctx.fillRect(x + 3, y + 6, 4, 1);      // a little hammer and sickle shape below it
    ctx.fillRect(x + 4, y + 7, 1, 3);
    ctx.fillRect(x + 2, y + 8, 1, 2);
    ctx.fillRect(x + 3, y + 10, 3, 1);
  }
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
  tank: {
    name: 'FUEL TANK MK1', gameName: 'STEADY SEAM', mode: 'seam', game: SteadySeam,
    cost: { money: 100, metal: 4, fuel: 0, electronics: 0 },
    chooseWorker: true,           // you pick who welds it (or try your luck!)
  },
};

// What a part costs at a given Mk: Mk2 costs 1.5 times as much, Mk3 twice as much
function partCost(key, mk) {
  const base = PARTS[key].cost, times = 1 + (mk - 1) * 0.5, c = {};
  for (const k of Object.keys(base)) c[k] = Math.round(base[k] * times);
  return c;
}
function builtName(key) {
  const part = game.parts[key];
  return partName(key, part && part.mk ? part.mk : 1);
}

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
    const mk = techMk(key), cost = partCost(key, mk);
    const upgrade = built && (built.mk || 1) < mk;
    html += `<p><span class="gold">${partName(key, mk)}</span> (${p.gameName}): ` +
      (built ? `you have a ${builtName(key)}, quality ${built.quality}%, lasts about ${built.launches} launches.` : 'not built yet.') +
      (upgrade ? ' <span class="green">Mk' + mk + ' is ready to build!</span>' : '') +
      `<br>Cost: ${costText(cost)}</p>`;
    buttons.push({
      label: (upgrade ? 'UPGRADE ' : built ? 'REBUILD ' : 'BUILD ') + PART_WORDS[key].split(' ').pop() + (mk > 1 ? ' MK' + mk : ''),
      disabled: !canAfford(cost),
      onClick: () => (p.chooseWorker ? chooseWelder(key) : buildPart(key)),
    });
  }
  html += stationWorkshopHtml();            // station.js: space station pieces
  showRoom('workshop', 'WORKSHOP', html, buttons.concat(stationWorkshopButtons()));
}

// ---- Who welds the fuel tank? The engineer, or try your luck with someone else ----
const starText = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
function chooseWelder(key) {
  const eng = crewMember('engineer');
  showDialog('WHO WELDS THE TANK?',
    `<p>Your engineer <span class="gold">${eng.name}</span> builds at <span class="gold">${starText(skillOf(eng, 'building'))}</span></p>` +
    '<p class="sky">Or try your luck! Pick someone else and see how good they turn out to be. ' +
    'They might be worse than the engineer... or even better.</p>',
    [
      { label: 'ENGINEER', onClick: () => buildPart(key, eng) },
      { label: 'TRY YOUR LUCK', onClick: () => pickLucky(key) },
      { label: 'BACK', onClick: openWorkshop },
    ]);
}
function pickLucky(key) {
  tryYourLuck('welding', game.crew.filter((c) => c.role !== 'engineer'), () => chooseWelder(key),
    (c, skill) => buildPart(key, c, skill), 'START WELDING');
}

// TRY YOUR LUCK: pick a crew member, then spin to see how good they are (1 to 5 stars).
// 3 stars is as good as the normal person for the job.
function tryYourLuck(jobWord, people, onBack, onStart, startLabel) {
  showDialog('TRY YOUR LUCK',
    `<p>Who should have a go at ${jobWord}?</p>` +
    '<p class="sky">People who have tried before show their stars. New people spin to find out!</p>',
    people.map((c) => {
      const lv = skillOf(c, JOB_SKILL[jobWord]);
      return { label: c.name.replace('DR ', '').split(' ')[0] + (lv ? ' ' + starText(lv) : ' ?'),
        onClick: () => (lv ? onStart(c, lv) : spinLuck(c, onStart, startLabel, JOB_SKILL[jobWord])) };
    })
      .concat([{ label: 'BACK', onClick: onBack }]));
}
function spinLuck(c, onStart, startLabel, skill) {
  // most people land in the middle, a few are amazing
  const roll = Math.random();
  const result = roll < 0.15 ? 1 : roll < 0.4 ? 2 : roll < 0.65 ? 3 : roll < 0.85 ? 4 : 5;
  showDialog('TRY YOUR LUCK', `<p>${c.name} has a go...</p><p class="gold" id="luckStars" style="font-size:1.6em">${starText(1)}</p>`, []);
  let spins = 0;
  const timer = setInterval(() => {
    spins += 1;
    const el = document.getElementById('luckStars');
    if (spins < 14) { if (el) el.textContent = starText(1 + (spins % 5)); return; }
    clearInterval(timer);
    if (skill) ensureSkills(c).skills[skill] = result;   // remember how good they are (skills.js)
    const verdict = result >= 4 ? '<p class="green">A natural! Better than usual!</p>' :
      result === 3 ? '<p>Just as good as usual.</p>' : '<p class="red">Not great... this will be harder.</p>';
    showDialog('TRY YOUR LUCK',
      `<p>${c.name} has a go...</p><p class="gold" style="font-size:1.6em">${starText(result)}</p>` + verdict,
      [{ label: startLabel, onClick: () => onStart(c, result) }]);
  }, 110);
}

// worker: the crew member who does the job (the engineer unless you chose someone)
// skill: 1 to 5 stars (only used by mini games that care about it)
function buildPart(key, worker = crewMember('engineer'), skill = skillOf(worker, 'building') || 3) {
  const p = PARTS[key];
  const mk = techMk(key);
  const name = partName(key, mk);
  const c = partCost(key, mk);
  game.ap -= 1;
  game.budget -= c.money;
  for (const m of Object.keys(MATERIAL_NAMES)) game.materials[m] -= c[m];
  const engineer = worker;
  const hungry = struggling(engineer);     // a hungry or unhappy worker works slower
  setMode(p.mode);
  p.game.start({
    title: 'BUILD ' + name,
    hungry,
    skill,
    onFinish: (quality) => {
      work(worker.role, 25);               // building is hard work!
      const levelUp = practise(worker, 'building', quality);
      const launches = 1 + Math.floor(quality / 20) + (mk - 1) * 2;   // better Mks last longer
      const bonus = quality * 2;                     // up to 200k extra funding
      game.parts[key] = { quality, launches, mk };
      logEvent(`Built a new ${name} (quality ${quality}%).`);
      game.done['build_' + key] = true;
      game.budget += bonus;
      // Each part moves your ship along the Mars bar. It never moves back.
      let total = 0;
      for (const k of Object.keys(game.parts)) total += 1 + game.parts[k].quality / 100 * 4 + ((game.parts[k].mk || 1) - 1) * 2;
      game.progress = Math.max(game.progress, total);
      const verdict = quality >= 80 ? 'Superb work!' : quality >= 50 ? 'Solid work.' : 'Rough work. It may fail early!';
      setMode('room');
      showDialog(name + ' BUILT',
        `<p>Quality <span class="gold">${quality}%</span>. ${verdict}</p>` +
        `<p>It should last about ${launches} launch${launches === 1 ? '' : 'es'}.</p>` +
        (key === 'tank' ? `<p>${quality >= 80 ? 'Strong seams: it should hardly leak on launch day.' : quality >= 50 ? 'A few weak seams: it might leak a little on launch day.' : 'Weak seams: expect leaks on launch day!'}</p>` : '') +
        `<p class="green">Impressed leaders give you ${game.me.money(bonus)} extra funding.</p>` +
        `<p class="sky">${engineer.name} is getting hungry after all that work.</p>` + levelUp,
        [{ label: 'CHOOSE REWARD', onClick: chooseReward }]);
    },
  });
}

function openDepot() {
  showDialog('SUPPLY DEPOT',
    '<p>Drive the supply truck around the country to collect materials.</p>' +
    `<p class="sky">The ${game.me.name} is rich in ` +
    (game.me.collect.electronics[1] > 2 ? 'electronics.' : 'metal and fuel.') + '</p>' +
    '<p>Your two astronauts usually drive. Or try your luck with someone else!</p>' +
    '<p>Cost: ' + costLine(game.ap, 1, '1 ACTION') + '</p>',
    [
      { label: 'ASTRONAUTS DRIVE', disabled: game.ap < 1, onClick: () => startSupplyRun(null) },
      { label: 'TRY YOUR LUCK', disabled: game.ap < 1,
        onClick: () => tryYourLuck('driving', game.crew.filter((c) => !c.role.startsWith('astronaut')), openDepot,
          (c, skill) => startSupplyRun(c, skill), 'START DRIVING') },
      { label: 'LEAVE', onClick: hideDialog },
    ]);
}

// driver: a crew member, or null for the two astronauts. skill: 1 to 5 stars.
function startSupplyRun(driver, skill) {
  game.ap -= 1;
  const drivers = driver ? [driver] : [crewMember('astronaut1'), crewMember('astronaut2')];
  if (!skill) skill = Math.max(...drivers.map((c) => skillOf(c, 'driving')), 1);   // the better driver takes the wheel
  const slow = drivers.some(struggling);               // hungry or unhappy drivers drive slower
  const weights = {};
  for (const m of Object.keys(MATERIAL_NAMES)) weights[m] = game.me.collect[m][1] + 1;
  setMode('supply');
  SupplyRun.start({
    title: 'SUPPLY RUN', weights, slow,
    speed: (0.7 + skill * 0.1) * (slow ? 0.75 : 1),
    onFinish: (got) => {
      for (const c of drivers) work(c.role, 15);
      const levelUps = drivers.map((c) => practise(c, 'driving', (got.metal + got.fuel + got.electronics) * 8)).join('');
      for (const m of Object.keys(MATERIAL_NAMES)) game.materials[m] += got[m];
      game.stats.collected += got.metal + got.fuel + got.electronics;
      logEvent(`Collected ${got.metal + got.fuel + got.electronics} materials on a supply run.`);
      setMode('base');
      const total = got.metal + got.fuel + got.electronics;
      showDialog('MATERIALS COLLECTED',
        '<p>' + Object.keys(got).map((m) => `<span class="gold">+${got[m]}</span> ${MATERIAL_NAMES[m]}`).join('<br>') + '</p>' +
        (total === 0 ? '<p class="red">Nothing delivered! Remember to drive back to the depot to unload.</p>' : '') +
        (slow ? '<p class="red">Hungry drivers drove slower. Feed them at the Canteen!</p>' : '') + levelUps,
        [{ label: 'OK', onClick: hideDialog }]);
    },
  });
}

function openArcade() {
  const buttons = Object.keys(PARTS).map((key) => ({
    label: 'PLAY ' + PARTS[key].gameName,
    onClick: () => playArcade(key),
  }));
  buttons.push({ label: 'PLAY QUICK CHEF', onClick: playArcadeChef });
  buttons.push({ label: 'PLAY SUPPLY RUN', onClick: playArcadeSupply });
  buttons.push({ label: 'LEAVE', onClick: hideDialog });
  showDialog('ARCADE',
    '<p>Replay mini games you have unlocked, just for fun.</p>' +
    '<p class="sky">Free to play. No actions used, no rewards.</p>',
    buttons);
}

function playArcadeSupply() {
  setMode('supply');
  SupplyRun.start({
    title: 'ARCADE: SUPPLY RUN',
    onFinish: (got) => {
      setMode('base');
      showDialog('PRACTICE DONE',
        `<p>You delivered <span class="gold">${got.metal + got.fuel + got.electronics}</span> materials.</p>`,
        [{ label: 'PLAY AGAIN', onClick: playArcadeSupply }, { label: 'BACK TO BASE', onClick: hideDialog }]);
    },
  });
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

// ---------- 7b. Crew and food ----------
// Your crew. Each person has a role, a name, how full they are (0 to 100)
// and their mood: how they feel about you (0 to 100).
const CREW_NAMES = {
  usa:  { pilot: 'JACK HARLAN', astronaut1: 'ED WHITLOCK', astronaut2: 'MAE PORTER',
          engineer: 'JUNE DELANEY', doctor: 'DR RUTH CALDER', chef: 'SAL MORENO' },
  ussr: { pilot: 'PYOTR VOLKOV', astronaut1: 'ALEXEI MOROZOV', astronaut2: 'VALYA SOKOLOVA',
          engineer: 'NINA ORLOVA', doctor: 'DR IRINA PETROVA', chef: 'BORIS KUZNETSOV' },
};
const ROLES = {
  pilot: { title: 'PILOT', suit: '#e8e6ff', job: 'Will fly your rocket on launch day.' },
  astronaut1: { title: 'ASTRONAUT', suit: '#ff8c42', job: 'Drives the supply trucks and will fly on missions.' },
  astronaut2: { title: 'ASTRONAUT', suit: '#ff8c42', job: 'Drives the supply trucks and will fly on missions.' },
  engineer: { title: 'ENGINEER', suit: '#ffd166', job: 'Builds ship parts in the Workshop.' },
  doctor: { title: 'DOCTOR', suit: '#9be7ff', job: 'Keeps the crew healthy and treats injuries.' },
  chef: { title: 'CHEF', suit: '#f5f0e6', job: 'Cooks meals for everyone in the Canteen.' },
};
// How someone feels about you, from their mood
function relationship(mood) {
  if (mood >= 80) return ['LOYAL', 'green', 'Trusts you completely.'];
  if (mood >= 60) return ['FRIENDLY', 'green', 'Happy to work for you.'];
  if (mood >= 40) return ['UNSURE', 'gold', 'Starting to doubt you.'];
  if (mood >= 20) return ['UPSET', 'red', 'Unhappy with how they are treated.'];
  return ['ANGRY', 'red', 'Very unhappy. Feed them and treat them well!'];
}
const HUNGRY_BELOW = 30;       // below this, a crew member is hungry and works slower
const MEAL_FILLS = 40;         // how much one meal fills someone up
const FOOD_GOES_OFF = 2;       // meals go off after this many seasons
const SEASON_HUNGER = 15;      // everyone gets this much hungrier each season

// What each crew member looks like: skin colour and hair colour
const CREW_LOOKS = {
  'JACK HARLAN': ['#f0c8a0', '#5a3a1e'], 'ED WHITLOCK': ['#e0b088', '#d9a441'], 'MAE PORTER': ['#8d5a3b', '#3a2418'],
  'JUNE DELANEY': ['#f0c8a0', '#a0522d'], 'DR RUTH CALDER': ['#f5d0b0', '#e8c35a'], 'SAL MORENO': ['#c99068', '#2a1a10'],
  'PYOTR VOLKOV': ['#f0c8a0', '#3a2a20'], 'ALEXEI MOROZOV': ['#f5d0b0', '#c9a060'], 'VALYA SOKOLOVA': ['#e8c0a0', '#7a3a20'],
  'NINA ORLOVA': ['#f0c8a0', '#3a2418'], 'DR IRINA PETROVA': ['#f5d0b0', '#d9c080'], 'BORIS KUZNETSOV': ['#e0b090', '#5a4a3a'],
};
// The look to pass to Sprites.drawPerson for a crew member
function crewLook(c, suit = false) {
  const [skin, hair] = CREW_LOOKS[c.name];
  const job = c.role.startsWith('astronaut') ? 'astronaut' : c.role;
  return { job, skin, hair, country: game.countryKey, suit, long: c.woman };
}

// Who is a woman in each crew (everyone else is a man)
const WOMEN = ['MAE PORTER', 'JUNE DELANEY', 'DR RUTH CALDER', 'VALYA SOKOLOVA', 'NINA ORLOVA', 'DR IRINA PETROVA'];
function makeCrew(countryKey) {
  return Object.keys(ROLES).map((role) => ({
    role, name: CREW_NAMES[countryKey][role], full: 100, mood: 100, jobs: 0,
    woman: WOMEN.includes(CREW_NAMES[countryKey][role]),
  }));
}
function crewMember(role) { return game.crew.find((c) => c.role === role); }
function isHungry(c) { return c.full < HUNGRY_BELOW; }
// Doing a job makes someone hungry. Harder jobs make them hungrier.
function work(role, hunger) {
  const c = crewMember(role);
  c.full = Math.max(0, c.full - hunger);
  c.jobs += 1;
}

// ---- Canteen ----
function openCanteen() {
  const chef = crewMember('chef');
  const goingOff = game.food.filter((f) => game.turn - f.made >= FOOD_GOES_OFF - 1).length;
  const hungry = game.crew.filter(isHungry).length;
  showRoom('canteen', 'CANTEEN',
    `<p>Meals ready: <span class="gold">${game.food.length}</span>` +
    (goingOff ? ` <span class="red">(${goingOff} will go off at the end of this season!)</span>` : '') + '</p>' +
    `<p>Hungry crew: <span class="${hungry ? 'red' : 'green'}">${hungry}</span> of ${game.crew.length}</p>` +
    `<p class="sky">${chef.name} can cook meals in QUICK CHEF. Meals go off after ${FOOD_GOES_OFF} seasons, so use them quickly.</p>` +
    '<p>Cook: ' + costLine(game.ap, 1, '1 ACTION') + '. Feeding the crew is free.</p>',
    [
      { label: 'COOK MEALS', disabled: game.ap < 1, onClick: cookMeals },
      { label: 'FEED CREW', disabled: game.food.length === 0, onClick: feedCrew },
      { label: 'LEAVE', onClick: hideDialog },
    ]);
}

function cookMeals() {
  game.ap -= 1;
  const chef = crewMember('chef');
  const hungry = struggling(chef);
  setMode('chef');
  QuickChef.start({
    title: 'QUICK CHEF',
    hungry,
    skill: skillOf(chef, 'cooking') || 3,
    onFinish: (meals) => {
      work('chef', 20);
      const levelUp = practise(chef, 'cooking', meals * 15);
      for (let i = 0; i < meals; i++) game.food.push({ made: game.turn });
      game.stats.meals += meals;
      setMode('room');
      showDialog('MEALS COOKED',
        `<p>${chef.name} cooked <span class="gold">${meals}</span> meal${meals === 1 ? '' : 's'}.</p>` +
        '<p class="sky">Feed your crew at the Canteen before the food goes off.</p>' + levelUp,
        [{ label: 'FEED CREW NOW', disabled: game.food.length === 0, onClick: feedCrew },
         { label: 'BACK TO BASE', onClick: hideDialog }]);
    },
  });
}

// Feed the hungriest people first, using the oldest meals first
function feedCrew() {
  const fed = [];
  const queue = [...game.crew].sort((a, b) => a.full - b.full);
  for (const c of queue) {
    if (game.food.length === 0) break;
    if (c.full >= 90) continue;
    game.food.shift();
    c.full = Math.min(100, c.full + MEAL_FILLS);
    c.mood = Math.min(100, c.mood + 5);
    fed.push(c.name);
  }
  renderTopBar();
  showDialog('DINNER TIME',
    fed.length ? `<p>Fed: <span class="gold">${fed.join(', ')}</span></p>` : '<p>Everyone is already full!</p>',
    [{ label: 'OK', onClick: hideDialog }]);
}

// ---- Hangar: your rocket and your crew ----
function openHangar() {
  setMode('hangar');
  // The big LAUNCH button: needs all three parts and 1 action
  const missing = ['engine', 'guidance', 'tank'].filter((k) => !game.parts[k]).map((k) => ({ engine: 'engine', guidance: 'guidance computer', tank: 'fuel tank' })[k]);
  const launchBtn = document.getElementById('launchBtn');
  launchBtn.disabled = missing.length > 0 || game.ap < 1;
  document.getElementById('launchNote').textContent =
    missing.length ? `Build the ${missing.join(', ').replace(/, ([^,]*)$/, ' and $1')} in the Workshop to launch.` :
    game.ap < 1 ? 'No actions left this season. End the turn first.' :
    'Ready! Launch a satellite or an animal flight (1 action).';
  document.getElementById('stationBtn').hidden = !stationUnlocked();
  const rows = game.crew.map((c) => {
    const status = crewHurt(c) ? '<span class="red">HURT: RESTING</span>' :
      isHungry(c) ? '<span class="red">HUNGRY: WORKS SLOWER</span>' :
      c.mood < 40 ? '<span class="red">UNHAPPY: WORKS WORSE</span>' :
      crewTrained(c) ? '<span class="green">READY &#127891;</span>' : '<span class="green">READY</span>';
    const hearts = '♥'.repeat(Math.ceil(c.mood / 20)) + '♡'.repeat(5 - Math.ceil(c.mood / 20));
    return `<div class="crewRow"><span class="gold">${c.name}</span> <span class="sky">${ROLES[c.role].title}</span>` +
      `<span class="bar"><i style="width:${c.full}%;background:${isHungry(c) ? 'var(--red)' : 'var(--green)'}"></i></span>` +
      `<span class="hearts">${hearts}</span>${status}</div>`;
  }).join('');
  document.getElementById('crewList').innerHTML =
    '<div class="crewHead"><span>CREW</span><span>FOOD</span><span>MOOD</span></div>' + rows;

  // A name label and a clickable spot over each crew member in the picture
  const spots = document.getElementById('crewSpots');
  spots.innerHTML = '';
  game.crew.forEach((c, i) => {
    const pos = crewPosition(i);
    const btn = document.createElement('button');
    btn.className = 'crewSpot';
    btn.style.left = ((pos.x - 2) / W * 100) + '%';
    btn.style.top = ((pos.y - 6) / H * 100) + '%';
    btn.style.width = (16 / W * 100) + '%';
    btn.style.height = (27 / H * 100) + '%';
    btn.innerHTML = `<span>${c.name.replace('DR ', '').split(' ')[0]}</span>`;
    btn.setAttribute('aria-label', 'About ' + c.name);
    btn.addEventListener('click', () => { if (dialog.hidden) showCrewCard(c); });
    spots.appendChild(btn);
  });
}

// Where each crew member stands in the hangar picture
function crewPosition(i) {
  return { x: 98 + (i % 3) * 20, y: i < 3 ? 46 : 76 };
}

// The card that pops up when you click a crew member
function showCrewCard(c) {
  const [rel, relColor, relText] = relationship(c.mood);
  const status = isHungry(c) ? '<span class="red">HUNGRY: works slower</span>' :
    c.mood < 40 ? '<span class="red">UNHAPPY: works worse (cheer them up!)</span>' :
    c.full < 60 ? '<span class="gold">PECKISH: will need food soon</span>' : '<span class="green">WELL FED: working well</span>';
  showDialog(c.name,
    `<p class="sky">${ROLES[c.role].title} &middot; ${c.woman ? 'WOMAN' : 'MAN'}</p>` +
    `<p>${ROLES[c.role].job}</p>` +
    `<p>FOOD <span class="gold">${c.full}%</span> &middot; MOOD <span class="gold">${c.mood}%</span> &middot; JOBS DONE <span class="gold">${c.jobs}</span></p>` +
    `<p>ASTRONAUT TRAINING <span class="gold">${c.trained || 0}%</span>${crewTrained(c) ? ' <span class="green">(can fly!)</span>' : ''}` +
    (crewHurt(c) ? ` &middot; <span class="red">HURT: resting for ${c.hurt} more season${c.hurt === 1 ? '' : 's'}</span>` : '') + '</p>' +
    `<p>${status}</p>` + skillsHtml(c) +
    `<p>Relationship with you, the Director: <span class="${relColor}">${rel}</span>. ${relText}</p>`,
    [{ label: 'CLOSE', onClick: hideDialog }]);
}
document.getElementById('leaveHangar').addEventListener('click', () => setMode('base'));

// ---- Launch day! Countdown, Fuel Mix for liftoff, then fly to orbit ----
document.getElementById('launchBtn').addEventListener('click', () => {
  if (!dialog.hidden) return;
  const ready = game.animals.filter(animalReady);
  showDialog('WHAT ARE WE LAUNCHING?',
    '<p><span class="gold">SATELLITE:</span> put a satellite in orbit.</p>' +
    '<p><span class="gold">ANIMAL FLIGHT:</span> a trained, fed animal flies to space and comes home by parachute. ' +
    'An animal must fly before a person can.</p>' +
    (ready.length ? '' : '<p class="red">No animals are ready to fly yet. Feed and train them at the Kennel.</p>') +
    '<p><span class="gold">CREWED FLIGHT:</span> send a trained person into space! ' +
    (crewedUnlocked() ? '<span class="green">Ready to go.</span>' :
      `<span class="red">Needs ${[game.research.done.capsule ? '' : 'the CREWED CAPSULE (Research Lab)', game.done.animalFlight ? '' : 'a successful animal flight'].filter(Boolean).join(' and ')}.</span>`) + '</p>' +
    (game.research.done.station ? '<p><span class="gold">MARS MISSION:</span> the big one! A crew of 3 flies to Mars and back. ' +
      (marsUnlocked() ? '<span class="green">Ready to go.</span>' : `<span class="red">Needs ${marsNeeds()}.</span>`) + '</p>' : '') +
    (game.research.done.capsule ? '<p><span class="gold">MOON MISSION:</span> fly to the Moon, land and walk on it! ' +
      (moonUnlocked() ? '<span class="green">Ready to go.</span>' : `<span class="red">Needs ${moonNeeds()}.</span>`) + '</p>' : ''),
    [{ label: '&#128752; SATELLITE', onClick: () => { hideDialog(); doLaunch(null); } }]
      .concat(ready.map((a) => ({ label: 'FLY ' + a.name, onClick: () => { hideDialog(); doLaunch(a); } })))
      .concat(crewedUnlocked() ? [{ label: '&#128104;&#8205;&#128640; CREWED FLIGHT', onClick: chooseFlyer }] : [])
      .concat(moonUnlocked() ? [{ label: '&#127765; MOON MISSION', onClick: chooseMoonCrew }] : [])
      .concat(marsUnlocked() ? [{ label: '&#128308; MARS MISSION', onClick: chooseMarsCrew }] : [])
      .concat(stationUnlocked() && ensureStation().ready ? [{ label: '&#128752; STATION PIECE', onClick: () => { hideDialog(); stationLaunch(); } }] : [])
      .concat([{ label: 'CANCEL', onClick: hideDialog }]));
});
function doLaunch(animal) {
  game.ap -= 1;
  renderTopBar();
  setMode('flight');
  Launch.countdown(() => {
    setMode('fuelmix');
    FuelMix.start({
      title: 'LIFTOFF: FUEL MIX',
      onFinish: (liftoff) => {
        setMode('flight');
        Launch.start({
          liftoff, country: game.countryKey,
          // researched parts help: more fuel, sharper steering, fewer leaks
          fuelBonus: ((game.parts.engine.mk || 1) - 1) * 10,
          guidance: game.parts.guidance.quality + ((game.parts.guidance.mk || 1) - 1) * 15,
          tank: game.parts.tank.quality + ((game.parts.tank.mk || 1) - 1) * 15,
          onFinish: (outcome, stats) => (animal ? animalLaunchResult(outcome, stats, animal) : launchResult(outcome, stats)),
        });
      },
    });
  });
}

// ---- Animal flights: in this game the animals always come home safe ----
function animalLaunchResult(outcome, stats, animal) {
  if (outcome !== 'orbit') {
    // the capsule's escape rocket pulls it clear and it floats down on its parachute
    const cost = outcome === 'abort' ? 100 : 150;
    game.budget = Math.max(0, game.budget - cost);
    const lost = wearParts(outcome === 'abort' ? 1 : 0.4);
    animal.training = Math.max(0, animal.training - 10);
    setMode('base');
    showDialog(outcome === 'abort' ? 'FLIGHT ABORTED' : 'ROCKET CRASHED!',
      `<p class="green">The capsule popped free and floated down on its parachute. ${animal.name} is safe!</p>` +
      `<p>${animal.name} had a fright, so their training drops a little.</p>` +
      `<p class="red">The recovery costs ${game.me.money(cost)}.</p>` +
      (lost.length ? `<p class="red">Lost: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : ''),
      [{ label: 'OK', onClick: hideDialog }]);
    return;
  }
  setMode('landing');
  Landing.start({ country: game.countryKey, animal, onFinish: (score) => animalLanded(score, animal) });
}
function animalLanded(score, animal) {
  setMode('base');
  const first = !game.done.animalFlight;
  game.done.animalFlight = true;
  animal.flights += 1;
  logEvent(`${animal.name} the ${KIND_WORDS[animal.kind].toLowerCase()} flew to space and back!`);
  animal.full = Math.max(0, animal.full - 30);
  const bonus = (first ? 250 : 100) + Math.round(score);
  game.budget += bonus;
  game.progress = Math.min(100, game.progress + (first ? 8 : 2));
  for (const c of game.crew) c.mood = Math.min(100, c.mood + (first ? 15 : 5));
  const lost = wearParts(1);
  const hadResearch = !!game.research.current;
  const researchNote = cutResearch(1);
  const firstNote = claimFirst('animal');
  renderTopBar();
  showDialog(first ? 'FIRST ANIMAL IN SPACE!' : 'SAFE HOME!',
    `<p class="gold">${animal.name} the ${KIND_WORDS[animal.kind].toLowerCase()} is home safe` +
    (score >= 80 ? ', and the landing was perfect!' : score >= 40 ? ' after a good landing.' : ' after a bumpy landing.') + '</p>' +
    (first ? `<p>"${animal.name} goes to space and back!" say newspapers around the world. ` +
      'Now everyone knows space travel can be safe.</p>' : '') +
    `<p>Landing score: ${score}%.</p>` +
    `<p class="green">Leaders reward you with ${game.me.money(bonus)}. The crew cheer for ${animal.name}!</p>` +
    (lost.length ? `<p class="red">Worn out after the flight: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : '') +
    (researchNote ? `<p class="gold">${researchNote}</p>` : hadResearch ? '<p class="sky">Inspired scientists: your research is 1 season sooner!</p>' : '') +
    firstNote +
    `<p style="opacity:0.7">${animal.name} is very hungry after the trip. Feed them at the Kennel.</p>`,
    [{ label: 'HOORAY!', onClick: hideDialog }]);
}

// Each launch wears the parts out a little. A worn-out part must be rebuilt.
function wearParts(keepChance) {
  const lost = [];
  for (const k of ['engine', 'guidance', 'tank']) {
    const part = game.parts[k];
    if (!part) continue;
    part.launches -= 1;
    if (part.launches <= 0 || Math.random() > keepChance) { lost.push(builtName(k)); delete game.parts[k]; }
  }
  return lost;
}

function launchResult(outcome, stats) {
  setMode('base');
  if (outcome === 'orbit') {
    const first = game.satellites === 0;
    game.satellites += 1;
    logEvent(first ? 'Launched their first satellite into orbit!' : 'Launched another satellite.');
    const bonus = first ? 400 : 150;
    game.budget += bonus;
    game.progress = Math.min(100, game.progress + (first ? 10 : 3));
    for (const c of game.crew) c.mood = Math.min(100, c.mood + (first ? 15 : 5));
    const lost = wearParts(1);
    const hadResearch = !!game.research.current;
    const researchNote = cutResearch(1);       // a success inspires the scientists: research 1 season sooner
    const firstNote = claimFirst('satellite');
    renderTopBar();
    showDialog(first ? 'SATELLITE IN ORBIT!' : 'ANOTHER SATELLITE UP!',
      (first ? `<p class="gold">"${game.me.name} satellite circles the Earth!" say newspapers around the world.</p>` +
        `<p>Your rival, the ${game.rival.name}, is stunned.</p>` :
        '<p>Another satellite joins the first one in orbit.</p>') +
      `<p class="green">Leaders reward you with ${game.me.money(bonus)}. Your crew cheer!</p>` +
      `<p>Fuel left: ${stats.fuel}%. Hull: ${'♥'.repeat(stats.hull)}</p>` +
      (lost.length ? `<p class="red">Worn out after the flight: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : '') +
      (researchNote ? `<p class="gold">${researchNote}</p>` : hadResearch ? '<p class="sky">Inspired scientists: your research is 1 season sooner!</p>' : '') +
      firstNote,
      [{ label: 'HOORAY!', onClick: hideDialog }]);
  } else if (outcome === 'abort') {
    const cost = 100;
    game.budget = Math.max(0, game.budget - cost);
    const lost = wearParts(1);
    logEvent('Aborted a satellite launch. The rocket came down safely.');
    renderTopBar();
    showDialog('LAUNCH ABORTED',
      '<p>The rocket floats down safely on its parachute.</p>' +
      `<p class="red">The rescue costs ${game.me.money(cost)}.</p>` +
      (lost.length ? `<p class="red">Worn out: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : '<p class="green">All your parts were saved. Try again!</p>'),
      [{ label: 'OK', onClick: hideDialog }]);
  } else {
    const cost = 150;
    game.budget = Math.max(0, game.budget - cost);
    const lost = wearParts(0.4);           // you can only salvage some parts from the wreck
    for (const c of game.crew) c.mood = Math.max(0, c.mood - 5);
    logEvent('A rocket crashed! They are clearing up the mess.');
    renderTopBar();
    showDialog('ROCKET CRASHED!',
      `<p class="red">${stats.fuel <= 0 ? 'It ran out of fuel' : 'It was too badly damaged'} and fell back to Earth.</p>` +
      `<p class="red">Clearing up costs ${game.me.money(cost)}. Your crew are disappointed.</p>` +
      (lost.length ? `<p>Destroyed: ${lost.join(', ')}.</p>` : '') +
      (lost.length < 3 ? '<p class="green">You salvaged some parts from the wreck!</p>' : '') +
      '<p class="sky">Rebuild what you lost in the Workshop and try again.</p>',
      [{ label: 'OK', onClick: hideDialog }]);
  }
}
document.getElementById('backArrow').addEventListener('click', () => { hideDialog(); setMode('base'); });

function drawHangar() {
  const t = performance.now() / 1000;
  // Walls and floor
  ctx.fillStyle = '#1a1f33';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#222842';
  for (let x = 0; x < W; x += 16) ctx.fillRect(x, 0, 1, 100);
  ctx.fillStyle = '#2e3449';
  ctx.fillRect(0, 100, W, 20);
  ctx.fillStyle = '#ffd166';
  for (let x = 0; x < W; x += 8) ctx.fillRect(x, 100, 4, 1);
  // Launch gantry (a tower of girders)
  const gx = game.research.done.moonrocket ? 84 : 74;   // moves aside when the rocket gets side boosters
  ctx.fillStyle = '#d7263d';
  ctx.fillRect(gx, 30, 2, 70);
  ctx.fillRect(gx + 8, 30, 2, 70);
  for (let y = 32; y < 100; y += 8) ctx.fillRect(gx, y, 10, 1);
  // The rocket: USA and Soviet rockets look different.
  // Dashed outlines show parts you haven't built yet.
  const mkOf = (k) => (game.parts[k] ? game.parts[k].mk || 1 : 0);   // 0 = not built
  Sprites.drawRocket(ctx, game.countryKey, 42, 37, { engine: mkOf('engine'), guidance: mkOf('guidance'), tank: mkOf('tank') });
  if (typeof drawRocketUpgrades === 'function') drawRocketUpgrades(42, 37, t);   // the rocket grows as you research
  if (game.parts.guidance) {                                 // blinking lights on the computer
    ctx.fillStyle = Math.floor(t / 0.4) % 2 ? '#3ddc84' : '#ffd166';
    ctx.fillRect(game.countryKey === 'usa' ? 56 : 59, 53, 2, 2);
  }
  // The crew lined up on the right, in their work clothes
  game.crew.forEach((c, i) => {
    const { x: px, y: py } = crewPosition(i);
    const blink = (t + i * 0.7) % 3.2 > 3.05;
    Sprites.drawPerson(ctx, crewLook(c), px, py + (isHungry(c) ? 1 : 0), 1, { blink });   // hungry crew droop a little
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(px + 1, py - 4, 10, 2);
    ctx.fillStyle = isHungry(c) ? '#d7263d' : '#3ddc84';
    ctx.fillRect(px + 1, py - 4, Math.round(c.full / 10), 2);
  });
}

// ---- Rewards: choose 1 of 3 after building a part ----
const REWARDS = [
  { label: '+3 METAL', give: () => { game.materials.metal += 3; } },
  { label: '+3 FUEL', give: () => { game.materials.fuel += 3; } },
  { label: '+3 ELECTRONICS', give: () => { game.materials.electronics += 3; } },
  { label: 'BONUS FUNDING', give: () => { game.budget += 100; } },
  { label: 'CREW PARTY (+MOOD)', give: () => { for (const c of game.crew) c.mood = Math.min(100, c.mood + 20); } },
];
function chooseReward() {
  const pool = [...REWARDS].sort(() => Math.random() - 0.5).slice(0, 3);
  showDialog('CHOOSE A REWARD',
    '<p>Your team did great work. Pick one reward:</p>' +
    `<p class="sky">Bonus funding is ${game.me.money(100)}.</p>`,
    pool.map((r) => ({ label: r.label, onClick: () => { r.give(); renderTopBar(); hideDialog(); } })));
}

function playArcadeChef() {
  setMode('chef');
  QuickChef.start({
    title: 'ARCADE: QUICK CHEF',
    onFinish: (meals) => {
      setMode('base');
      showDialog('PRACTICE DONE',
        `<p>You cooked <span class="gold">${meals}</span> meals. (Practice meals can't be eaten!)</p>`,
        [{ label: 'PLAY AGAIN', onClick: playArcadeChef }, { label: 'BACK TO BASE', onClick: hideDialog }]);
    },
  });
}

// ---------- Restart: start a brand new game ----------
document.getElementById('restartBtn').addEventListener('click', () => {
  if (!dialog.hidden || mode !== 'base') return;
  showDialog('RESTART?',
    '<p>Start a brand new game from spring 1957?</p>' +
    '<p class="red">Everything in this game will be lost, including your saved game.</p>',
    [
      { label: 'YES, RESTART', onClick: () => { clearSave(); duo = null; showCountryPicker(); } },
      { label: 'NO, KEEP PLAYING', onClick: hideDialog },
    ]);
});

// ---------- 7d. Goals: click the Mars poster to see what you've done and what's next ----------
// "bar" goals move your rocket along the Mars bar at the top.
const GOALS = [
  { text: 'Build the ENGINE in the Workshop', bar: true, done: () => game.done.build_engine },
  { text: 'Build the GUIDANCE COMPUTER in the Workshop', bar: true, done: () => game.done.build_guidance },
  { text: 'Build the FUEL TANK in the Workshop', bar: true, done: () => game.done.build_tank },
  { text: 'Launch your first satellite from the Hangar', bar: true, done: () => game.satellites > 0 },
  { text: 'Bring an animal home safely from space', bar: true, done: () => game.done.animalFlight },
  { text: 'Send a person into space', bar: true, done: () => game.done.personInSpace },
  { text: 'Finish a research project in the Research Lab', bar: true, done: () => Object.keys(game.research.done).length > 0 },
  { text: 'Research the CREWED CAPSULE', bar: true, done: () => game.research.done.capsule },
  { text: 'Research the MOON ROCKET and MOON LANDER', bar: true, done: () => game.research.done.moonrocket && game.research.done.lander },
  { text: 'Land a person on the Moon', bar: true, done: () => game.done.moonLanding },
  { text: 'Research STATION MODULES', bar: true, done: () => game.research.done.station },
  { text: 'Finish the space station (all 5 pieces)', bar: true, done: () => game.done.stationDone },
  { text: 'Send someone on a long stay at the station', done: () => game.done.longStay },
  { text: 'Research the 4 Mars technologies', bar: true, done: () => marsUnlocked() },
  { text: 'Land on Mars, build a base and come home: WIN!', bar: true, done: () => game.done.mars },
  { text: 'Make a good friend at the Embassy (friendship 60+)', done: () => game.done.goodFriend },
  { text: 'Collect 20 materials on supply runs', count: () => game.stats.collected, of: 20 },
  { text: 'Cook 10 meals in the Canteen', count: () => game.stats.meals, of: 10 },
];
const FUTURE_GOALS = [];

function openGoals() {
  const isDone = (g) => (g.count ? g.count() >= g.of : !!g.done());
  const next = GOALS.find((g) => !isDone(g) && g.bar) || GOALS.find((g) => !isDone(g));
  const rows = GOALS.map((g) => {
    const ok = isDone(g);
    const count = g.count ? ` (${Math.min(g.count(), g.of)}/${g.of})` : '';
    return `<p class="${ok ? 'green' : ''}" style="text-align:left">${ok ? '&#10003;' : '&#9744;'} ${g.text}${count}` +
      (g.bar ? ' <span class="gold">&#9733;</span>' : '') + '</p>';
  }).join('');
  showDialog('GOALS: THE ROAD TO MARS',
    `<p class="sky">You are ${Math.round(game.progress)}% of the way to Mars.</p>` +
    (next ? `<p class="gold">NEXT STEP: ${next.text}</p>` : '<p class="green">All goals done for now!</p>') +
    rows +
    '<p class="sky" style="text-align:left">&#9733; = moves your rocket along the Mars bar</p>' +
    worldFirstsHtml() +
    (FUTURE_GOALS.length ? '<p style="text-align:left;opacity:0.6">Coming later: ' + FUTURE_GOALS.join(', ') + '.</p>' : ''),
    [{ label: 'CLOSE', onClick: hideDialog }]);
}

// ---------- 7c. The Embassy: friends around the world ----------
// Each country has a friendship level from 0 to 100. Every season one of them
// sends you a message. Reply kindly and friendship goes up; be rude and it drops.
// Countries you ignore slowly forget about you. Very good friends send gifts.
const ALLY_LIST = [
  { key: 'uk',     name: 'THE UK',  flag: ['#2a3f9e', '#ffffff', '#c8102e'] },
  { key: 'france', name: 'FRANCE',  flag: ['#2a3f9e', '#ffffff', '#c8102e'] },
  { key: 'india',  name: 'INDIA',   flag: ['#ff9933', '#ffffff', '#138808'] },
  { key: 'japan',  name: 'JAPAN',   flag: ['#ffffff', '#bc002d', '#ffffff'] },
];
function makeAllies() {
  const allies = {};
  for (const a of ALLY_LIST) allies[a.key] = { name: a.name, friendship: 30, talked: false, message: null };
  return allies;
}
function friendWord(f) {
  return f >= 80 ? ['BEST FRIENDS', 'green'] : f >= 60 ? ['GOOD FRIENDS', 'green'] : f >= 35 ? ['FRIENDLY', 'gold'] :
    f > 10 ? ['COOL', 'gold'] : f > 0 ? ['DISTANT', 'red'] : ['NO FRIENDSHIP', 'red'];
}
function changeFriendship(ally, amount) {
  ally.friendship = Math.max(0, Math.min(100, ally.friendship + amount));
  if (ally.friendship >= 60) game.done.goodFriend = true;
  if (amount > 0) pullFriendAway(ally, amount);      // 2 players: the other player loses a little (twoplayer.js)
}

// Messages a country might send. {C} becomes the country's name.
const ALLY_MESSAGES = [
  { type: 'hello', text: 'Greetings from {C}! Our people are cheering for your space program.',
    replies: ['Thank you, friends! We are proud to have you with us.', 'Thanks.', 'We do not need your cheering.'] },
  { type: 'hello', text: '{C} sends congratulations on your hard work this season.',
    replies: ['That means a lot. Let us work together!', 'Noted.', 'Mind your own business.'] },
  { type: 'hello', text: 'Our scientists in {C} would love to visit your space centre one day.',
    replies: ['You are always welcome here!', 'Maybe one day.', 'No visitors allowed.'] },
  { type: 'trade', text: '{C} has spare {GIVE}. We will send you 3 {GIVE} for 2 of your {TAKE}.',
    replies: ['Deal! Thank you, friends.', 'Not right now, thanks.', 'That is a terrible offer.'] },
  { type: 'favour', text: '{C} needs a favour: please help us test our new radio link with your space centre.',
    replies: ['Of course we will help!', 'Sorry, we are too busy.', 'Why should we help you?'] },
  { type: 'favour', text: 'A favour, please! {C} wants to send a radio message to its scientists through your aerial.',
    replies: ['Happy to help, friends!', 'Maybe next time.', 'Use your own aerial.'] },
];
const REPLY_CHANGE = [10, 0, -15];

// Pick a new message for one country (called at the end of each season)
function newAllyMessage() {
  const free = Object.values(game.allies).filter((a) => !a.message);
  if (!free.length) return null;
  const ally = free[Math.floor(Math.random() * free.length)];
  const m = ALLY_MESSAGES[Math.floor(Math.random() * ALLY_MESSAGES.length)];
  const mats = Object.keys(MATERIAL_NAMES);
  const give = mats[Math.floor(Math.random() * 3)];
  const take = mats.filter((x) => x !== give)[Math.floor(Math.random() * 2)];
  ally.message = { ...m, give, take,
    text: m.text.replace('{C}', ally.name).replace(/{GIVE}/g, MATERIAL_NAMES[give]).replace('{TAKE}', MATERIAL_NAMES[take]) };
  return ally;
}

function openEmbassy() {
  const rows = Object.values(game.allies).map((a) => {
    const [word, color] = friendWord(a.friendship);
    return `<div class="allyRow"><span>${a.name}${a.message ? ' <span class="gold">&#9993;</span>' : ''}</span>` +
      `<span class="bar"><i style="width:${a.friendship}%;background:var(--${color === 'gold' ? 'gold' : color})"></i></span>` +
      `<span class="${color}">${word}</span></div>`;
  }).join('');
  const waiting = Object.values(game.allies).filter((a) => a.message);
  showRoom('embassy', 'EMBASSY',
    '<p class="sky">Friends around the world can trade with you and send gifts. Keep them happy!</p>' + rows +
    (waiting.length ? `<p class="gold">The red telephone is ringing! ${waiting.length} message${waiting.length > 1 ? 's' : ''} waiting.</p>` :
      '<p>No messages right now. New ones arrive each season.</p>'),
    waiting.map((a) => ({ label: 'ANSWER ' + a.name.replace('THE ', ''), onClick: () => readAllyMessage(a) }))
      .concat([{ label: 'LEAVE', onClick: hideDialog }]));
}

function readAllyMessage(ally) {
  const m = ally.message;
  let extra = '';
  if (m.type === 'trade') {
    const canPay = game.materials[m.take] >= 2;
    extra = `<p>You have ${game.materials[m.take]} ${MATERIAL_NAMES[m.take]}.</p>` +
      (canPay ? '' : '<p class="red">You do not have enough to trade right now.</p>');
  }
  if (m.type === 'favour') extra = '<p class="sky">If you agree, you will play the Favour mini game: Radio Signal.</p>';
  showDialog('MESSAGE FROM ' + ally.name,
    `<p>"${m.text}"</p>` + extra + '<p class="gold">What do you say?</p>',
    m.replies.map((text, i) => ({
      label: text,
      disabled: m.type === 'trade' && i === 0 && game.materials[m.take] < 2,
      onClick: () => answerAlly(ally, i),
    })));
}

function answerAlly(ally, i) {
  const m = ally.message;
  ally.message = null;
  ally.talked = true;
  if (m.type === 'favour' && i === 0) {           // you agreed to help: play the Favour game
    setMode('favour');
    Favour.start({
      title: 'FAVOUR FOR ' + ally.name, country: ally.name,
      onFinish: (score) => {
        const gain = 5 + Math.round(score / 100 * 20);       // 5 to 25 friendship
        changeFriendship(ally, gain);
        const reward = Math.round(score / 100 * 3);          // up to 3 of each material
        for (const k of Object.keys(MATERIAL_NAMES)) game.materials[k] += reward;
        setMode('room');
        showDialog('FAVOUR DONE',
          `<p>Radio signal: <span class="gold">${score}%</span></p>` +
          `<p class="green">${ally.name} is grateful! Friendship +${gain}.</p>` +
          (reward ? `<p class="green">They send ${reward} of each material as thanks.</p>` : '<p>The signal was weak, but they thank you for trying.</p>'),
          [{ label: 'OK', onClick: hideDialog }]);
      },
    });
    return;
  }
  if (m.type === 'trade' && i === 0) {
    game.materials[m.take] -= 2;
    game.materials[m.give] += 3;
  }
  changeFriendship(ally, (m.change || REPLY_CHANGE)[i]);
  renderTopBar();
  const reactions = [
    `<p class="green">${ally.name} is delighted! Friendship goes up.</p>`,
    `<p>${ally.name} nods politely. Nothing changes.</p>`,
    `<p class="red">${ally.name} is offended! Friendship goes down.</p>`,
  ];
  if (m.type === 'rival') {
    reactions[0] = `<p class="green">${ally.name} turns down the ${game.rival.name}'s deal. They are staying your friends!</p>`;
    reactions[1] = `<p class="red">${ally.name} is not sure about you now. Friendship goes down a little.</p>`;
    reactions[2] = `<p class="red">${ally.name} is hurt, and might go and work with the ${game.rival.name}!</p>`;
  }
  showDialog(ally.name,
    reactions[i] + (m.type === 'trade' && i === 0 ? `<p class="gold">Trade done: -2 ${MATERIAL_NAMES[m.take]}, +3 ${MATERIAL_NAMES[m.give]}.</p>` : ''),
    [{ label: 'BACK TO EMBASSY', onClick: openEmbassy }, { label: 'LEAVE', onClick: hideDialog }]);
}

// At the end of each season: ignored friends drift away, best friends send gifts, a new message arrives
function seasonForAllies() {
  const notes = [];
  for (const ally of Object.values(game.allies)) {
    if (!ally.talked) changeFriendship(ally, -4);
    ally.talked = false;
    if (ally.friendship >= 70 && Math.random() < 0.35) {
      const roll = Math.random();
      if (roll < 0.4) { game.budget += 100; notes.push(`${ally.name} sends a gift of ${game.me.money(100)}!`); }
      else if (roll < 0.8) {
        for (const k of Object.keys(MATERIAL_NAMES)) game.materials[k] += 2;
        notes.push(`${ally.name} sends 2 of each material as a gift!`);
      } else {
        const parts = Object.keys(game.parts);
        if (parts.length) {
          const k = parts[Math.floor(Math.random() * parts.length)];
          game.parts[k].launches += 2;
          notes.push(`${ally.name} engineers repair your ${builtName(k)}: it lasts 2 more launches!`);
        } else { game.budget += 100; notes.push(`${ally.name} sends a gift of ${game.me.money(100)}!`); }
      }
    }
  }
  const caller = newAllyMessage();
  if (caller) notes.push(`The red telephone rings: a message from ${caller.name}. Visit the Embassy!`);
  return notes;
}

// ---------- 8. Ending a turn ----------
document.getElementById('endTurn').addEventListener('click', () => {
  if (!dialog.hidden || mode !== 'base') return;
  if (game.players === 2) { endTurnTwoPlayer(); return; }    // twoplayer.js
  showDialog('SPACE NEWS', seasonNewsHtml(), [{ label: 'CONTINUE', onClick: hideDialog }]);
});

// Moves the game on one season and returns the news about it (HTML)
function seasonNewsHtml() {
  game.turn += 1;
  game.ap = ACTION_POINTS;
  game.budget += game.me.income;
  const news = RIVAL_NEWS[game.newsIndex % RIVAL_NEWS.length].replace('{R}', game.rival.people);
  game.newsIndex += 1;
  // Food goes off if it's too old
  const before = game.food.length;
  game.food = game.food.filter((f) => game.turn - f.made < FOOD_GOES_OFF);
  const spoiled = before - game.food.length;
  // Everyone gets hungrier. Hungry crew get grumpy with you.
  for (const c of game.crew) {
    c.full = Math.max(0, c.full - SEASON_HUNGER);
    if (isHungry(c)) c.mood = Math.max(0, c.mood - 20);
  }
  const hungry = game.crew.filter(isHungry).map((c) => c.name);
  const allyNotes = seasonForAllies();
  const researchNote = seasonForResearch();
  const animalNote = seasonForAnimals();
  const crewNotes = seasonForCrew();
  const stationNotes = seasonForStation();
  const rivalNotes = seasonForRival();
  renderTopBar();
  return `<p class="sky">${dateText()}</p>` +
    (game.players === 2 ? '' : `<p>"${news}"</p>`) +
    `<p class="green">Your government gives you ${game.me.money(game.me.income)} for the new season.</p>` +
    (spoiled ? `<p class="red">${spoiled} meal${spoiled === 1 ? '' : 's'} went off and had to be thrown away.</p>` : '') +
    (hungry.length ? `<p class="red">Hungry and unhappy: ${hungry.join(', ')}. Feed them at the Canteen!</p>` : '') +
    (researchNote ? `<p class="gold">${researchNote}</p>` : '') +
    (animalNote ? `<p class="red">${animalNote}</p>` : '') +
    crewNotes.map((n) => `<p class="sky">${n}</p>`).join('') + stationNotes.join('') +
    rivalNotes.join('') +
    allyNotes.map((n) => `<p class="sky">${n}</p>`).join('');
}

// ---------- 9. The game loop: update, draw, repeat ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (mode === 'fuelmix') {
    FuelMix.update(dt * gameSpeed());   // polish.js: EASY / HARD
    FuelMix.draw();
  } else if (mode === 'wire') {
    WireBrain.update(dt * gameSpeed());   // polish.js: EASY / HARD
    WireBrain.draw();
  } else if (mode === 'favour') {
    Favour.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Favour.draw();
  } else if (mode === 'supply') {
    SupplyRun.update(dt * gameSpeed());   // polish.js: EASY / HARD
    SupplyRun.draw();
  } else if (mode === 'flight') {
    updateStars(dt, true);
    Launch.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Launch.draw();
  } else if (mode === 'seam') {
    SteadySeam.update(dt * gameSpeed());   // polish.js: EASY / HARD
    SteadySeam.draw();
  } else if (mode === 'chef') {
    QuickChef.update(dt * gameSpeed());   // polish.js: EASY / HARD
    QuickChef.draw();
  } else if (mode === 'hangar') {
    drawHangar();
  } else if (mode === 'sim') {
    Simulator.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Simulator.draw();
  } else if (mode === 'orbit') {
    Orbit.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Orbit.draw();
  } else if (mode === 'journey') {
    drawJourney();
  } else if (mode === 'storm') {
    SolarStorm.update(dt * gameSpeed());   // polish.js: EASY / HARD
    SolarStorm.draw();
  } else if (mode === 'greenhouse') {
    Greenhouse.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Greenhouse.draw();
  } else if (mode === 'marsland') {
    MarsLand.update(dt * gameSpeed());   // polish.js: EASY / HARD
    MarsLand.draw();
  } else if (mode === 'marsbase') {
    MarsBase.update(dt * gameSpeed());   // polish.js: EASY / HARD
    MarsBase.draw();
  } else if (mode === 'rover') {
    MarsRover.update(dt * gameSpeed());   // polish.js: EASY / HARD
    MarsRover.draw();
  } else if (mode === 'dock') {
    Dock.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Dock.draw();
  } else if (mode === 'checkup') {
    Checkup.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Checkup.draw();
  } else if (mode === 'cruise') {
    MoonCruise.update(dt * gameSpeed());   // polish.js: EASY / HARD
    MoonCruise.draw();
  } else if (mode === 'moonland') {
    MoonLand.update(dt * gameSpeed());   // polish.js: EASY / HARD
    MoonLand.draw();
  } else if (mode === 'moonwalk') {
    MoonWalk.update(dt * gameSpeed());   // polish.js: EASY / HARD
    MoonWalk.draw();
  } else if (mode === 'walk') {
    Spacewalk.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Spacewalk.draw();
  } else if (mode === 'calm') {
    CalmPet.update(dt * gameSpeed());   // polish.js: EASY / HARD
    CalmPet.draw();
  } else if (mode === 'landing') {
    Landing.update(dt * gameSpeed());   // polish.js: EASY / HARD
    Landing.draw();
  } else if (mode === 'room') {
    drawRoomScene();
  } else if (mode === 'lab') {
    drawLab();
  } else {
    updateStars(dt, false);
    if (mode === 'base') RoomCrew.update(dt);
    drawBase();
    if (mode === 'base') RoomCrew.draw();
    drawFrontFurniture();
  }
  requestAnimationFrame(loop);
}

showCountryPicker();
requestAnimationFrame(loop);
