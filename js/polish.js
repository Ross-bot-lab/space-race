// polish.js: the FINISHING TOUCHES.
//  - SOUND: 8-bit sound effects made by the browser itself (no sound files),
//    calm space music in the main rooms, and a mute button.
//  - DIFFICULTY: EASY / NORMAL / HARD for the whole game, and you can change it
//    before each mini game (really hard games don't allow EASY).
//  - ARCADE: replay every mini game, with high scores.
//  - TROPHIES on the hallway wall as you reach big goals.
//  - HOW TO PLAY guide, title picture, and a HINT button.

// ======================= SOUND =======================
const Sound = (function () {
  let ac = null;
  let muted = false;
  try { muted = localStorage.getItem('spaceRaceMute') === '1'; } catch (e) { /* fine */ }
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  // one beep: frequency, how long, wave shape, volume, start delay, slide to another frequency
  function tone(freq, dur, type = 'square', vol = 0.05, when = 0, slideTo = 0) {
    if (muted) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  // a rumble (for rockets)
  function noise(dur, vol = 0.12, when = 0) {
    if (muted) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime + when;
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
  }
  const notes = (list, gap, type, vol) => list.forEach((f, i) => tone(f, gap * 1.6, type, vol, i * gap));
  const sfx = {
    click: () => tone(880, 0.04, 'square', 0.025),
    coin: () => { tone(988, 0.07, 'square', 0.04); tone(1319, 0.14, 'square', 0.04, 0.07); },
    levelup: () => notes([523, 659, 784, 1047], 0.08, 'square', 0.04),
    first: () => notes([523, 523, 784, 1047, 784, 1047], 0.11, 'square', 0.045),
    victory: () => notes([523, 659, 784, 1047, 988, 1047, 1319, 1568], 0.15, 'square', 0.045),
    bad: () => notes([392, 330, 262, 196], 0.12, 'triangle', 0.06),
    beep: () => tone(660, 0.15, 'square', 0.05),
    go: () => tone(1320, 0.5, 'square', 0.05),
    roar: () => { noise(2.6, 0.18); tone(70, 2.4, 'sawtooth', 0.04, 0, 40); },
    clunk: () => { noise(0.2, 0.2); tone(120, 0.2, 'square', 0.06); },
  };
  // calm space music for the main rooms: a slow, dreamy loop
  const TUNE = [262, 330, 392, 494, 440, 392, 330, 392, 349, 440, 523, 440, 392, 330, 294, 330];
  const BASS = [131, 131, 110, 110, 87, 87, 98, 98];
  let beat = 0;
  setInterval(() => {
    if (muted || !ac || !['base', 'room', 'hangar', 'lab', 'pick'].includes(mode)) return;
    tone(TUNE[beat % TUNE.length], 0.5, 'triangle', 0.018);
    if (beat % 2 === 0) tone(BASS[(beat / 2) % BASS.length], 0.9, 'sine', 0.03);
    beat += 1;
  }, 420);
  function setMuted(m) {
    muted = m;
    try { localStorage.setItem('spaceRaceMute', m ? '1' : '0'); } catch (e) { /* fine */ }
    document.getElementById('muteBtn').innerHTML = m ? '&#128263;' : '&#128266;';
  }
  return { sfx, setMuted, isMuted: () => muted, wake: audio };
})();

// The mute button (top-right corner)
const muteBtn = document.createElement('button');
muteBtn.id = 'muteBtn';
muteBtn.setAttribute('aria-label', 'Sound on or off');
document.getElementById('skipBtn').parentElement.appendChild(muteBtn);   // inside the game screen, bottom-left
Sound.setMuted(Sound.isMuted());
muteBtn.addEventListener('click', () => { Sound.setMuted(!Sound.isMuted()); if (!Sound.isMuted()) { Sound.wake(); Sound.sfx.coin(); } });

// A little click for every button (the first click also wakes the sound up)
document.addEventListener('click', (e) => {
  if (e.target.closest('button') && e.target.closest('button') !== muteBtn) { Sound.wake(); Sound.sfx.click(); }
}, true);

// Money going up = a coin sound
let lastBudget = null;
const renderTopBarFirst = renderTopBar;
renderTopBar = function () {
  renderTopBarFirst();
  if (lastBudget !== null && game && game.budget > lastBudget + 20) Sound.sfx.coin();
  lastBudget = game ? game.budget : null;
};

// Sounds for big pop-ups, and the difficulty buttons on mini game intros
const showDialogFirst = showDialog;
showDialog = function (title, html, buttons) {
  showDialogFirst(title, html, buttons);
  if (/COMPLETE|RACE IS WON/.test(title)) Sound.sfx.victory();
  else if (html.includes('WORLD FIRST')) Sound.sfx.first();
  else if (html.includes('LEVEL UP')) Sound.sfx.levelup();
  else if (/CRASH|ABORT|MISSED/.test(title)) Sound.sfx.bad();
  else if (/DOCKED/.test(title)) Sound.sfx.clunk();
  if (game && MINI_GAMES.includes(mode) && html.includes('class="howto"')) addDifficultyRow();
};

// Countdown beeps and the rocket roar
const countdownFirst2 = Launch.countdown;
Launch.countdown = function (onDone) {
  countdownFirst2(onDone);
  for (const s of [0.6, 1.6, 2.6]) setTimeout(() => Sound.sfx.beep(), s * 1000);
  setTimeout(() => { Sound.sfx.go(); Sound.sfx.roar(); }, 3600);
};

// ======================= DIFFICULTY =======================
const MINI_GAMES = ['fuelmix', 'wire', 'chef', 'seam', 'flight', 'supply', 'favour', 'calm', 'landing', 'sim', 'orbit', 'walk',
  'cruise', 'moonland', 'moonwalk', 'checkup', 'dock', 'storm', 'greenhouse', 'marsland', 'marsbase', 'rover'];
const HARD_GAMES = ['moonland', 'marsland', 'dock'];     // really hard games: no EASY
const SPEEDS = { easy: 0.8, normal: 1, hard: 1.2 };
let chosenDifficulty = 'normal';     // picked on the start screen

function difficultyNow() {
  if (!game) return 'normal';
  let d = game.diffNow || game.difficulty || 'normal';
  if (d === 'easy' && HARD_GAMES.includes(mode)) d = 'normal';
  return d;
}
// The mini games run a little slower on EASY and faster on HARD
function gameSpeed() { return MINI_GAMES.includes(mode) ? SPEEDS[difficultyNow()] : 1; }

function difficultyButtons(current, noEasy, onPick) {
  const row = document.createElement('div');
  row.className = 'diffRow';
  row.innerHTML = '<span>DIFFICULTY:</span>';
  for (const d of ['easy', 'normal', 'hard']) {
    const b = document.createElement('button');
    b.textContent = d.toUpperCase();
    b.className = 'diffBtn' + (d === current ? ' on' : '');
    b.disabled = noEasy && d === 'easy';
    if (b.disabled) b.title = 'This one is meant to be hard!';
    b.addEventListener('click', (e) => {
      e.preventDefault();
      onPick(d);
      row.querySelectorAll('.diffBtn').forEach((x) => x.classList.toggle('on', x === b));
    });
    row.appendChild(b);
  }
  if (noEasy) row.insertAdjacentHTML('beforeend', '<small>(no EASY: this one is meant to be hard!)</small>');
  return row;
}
// On the country picker: the difficulty for the whole game
function addGameDifficulty() {
  document.getElementById('dBody').appendChild(difficultyButtons(chosenDifficulty, false, (d) => { chosenDifficulty = d; }));
}
function addDifficultyRow() {
  const body = document.getElementById('dBody');
  body.appendChild(difficultyButtons(difficultyNow(), HARD_GAMES.includes(mode), (d) => { game.diffNow = d; }));
}
// Back in the main rooms: forget the "just this game" difficulty
const setModeFirst = setMode;
setMode = function (m) {
  if (game && ['base', 'room', 'hangar', 'lab'].includes(m)) game.diffNow = null;
  setModeFirst(m);
};

// ======================= ARCADE =======================
function readHighScores() { try { return JSON.parse(localStorage.getItem('spaceRaceHigh')) || {}; } catch (e) { return {}; } }
function saveHighScore(key, score) {
  const all = readHighScores();
  const isNew = score > (all[key] || 0);
  if (isNew) { all[key] = score; try { localStorage.setItem('spaceRaceHigh', JSON.stringify(all)); } catch (e) { /* fine */ } }
  return isNew;
}
const practicePerson = () => ({ name: crewMember('pilot').name, role: 'pilot', full: 100, mood: 100, skills: {}, xp: {} });
const ARCADE = [
  { key: 'fuelmix', name: 'FUEL MIX', mode: 'fuelmix', start: (o) => FuelMix.start({ title: 'ARCADE: FUEL MIX', ...o }) },
  { key: 'wire', name: 'WIRE THE BRAIN', mode: 'wire', start: (o) => WireBrain.start({ title: 'ARCADE: WIRE THE BRAIN', ...o }) },
  { key: 'seam', name: 'STEADY SEAM', mode: 'seam', start: (o) => SteadySeam.start({ title: 'ARCADE: STEADY SEAM', skill: 3, ...o }) },
  { key: 'chef', name: 'QUICK CHEF', mode: 'chef', start: (o) => QuickChef.start({ title: 'ARCADE: QUICK CHEF', ...o }), score: (m) => m * 10 },
  { key: 'supply', name: 'SUPPLY RUN', mode: 'supply', start: (o) => SupplyRun.start({ title: 'ARCADE: SUPPLY RUN', weights: { metal: 3, fuel: 3, electronics: 3 }, speed: 1, ...o }),
    score: (g) => (g.metal + g.fuel + g.electronics) * 10 },
  { key: 'launch', name: 'LAUNCH DAY', mode: 'flight', start: (o) => Launch.start({ liftoff: 80, country: game.countryKey, fuelBonus: 0, guidance: 70, tank: 70, ...o }),
    score: (outcome, stats) => (outcome === 'orbit' ? 50 + Math.round(stats.fuel / 2) : 0) },
  { key: 'favour', name: 'CARGO CATCH', mode: 'favour', start: (o) => Favour.start({ title: 'ARCADE: CARGO CATCH', country: Object.values(game.allies)[0], ...o }) },
  { key: 'calm', name: 'SPINNING CHAIR', mode: 'calm', start: (o) => CalmPet.start({ title: 'ARCADE: SPINNING CHAIR', animal: game.animals[0], ...o }) },
  { key: 'landing', name: 'SAFE HOME', mode: 'landing', start: (o) => Landing.start({ country: game.countryKey, animal: { name: 'PRACTICE' }, ...o }) },
  { key: 'sim', name: 'FLIGHT SIMULATOR', mode: 'sim', start: (o) => Simulator.start({ person: practicePerson(), skill: 3, ...o }) },
  { key: 'orbit', name: 'EARTH PHOTOS', mode: 'orbit', start: (o) => Orbit.start({ person: practicePerson(), skill: 3, ...o }) },
  { key: 'walk', name: 'SPACEWALK', mode: 'walk', start: (o) => Spacewalk.start({ person: practicePerson(), skill: 3, ...o }) },
  { key: 'checkup', name: 'HEARTBEAT CHECK-UP', mode: 'checkup', start: (o) => Checkup.start({ patient: practicePerson(), doctor: crewMember('doctor'), ...o }) },
  { key: 'cruise', name: 'FLY TO THE MOON', mode: 'cruise', start: (o) => MoonCruise.start({ person: practicePerson(), skill: 3, ...o }) },
  { key: 'moonland', name: 'MOON LANDING', mode: 'moonland', start: (o) => MoonLand.start({ person: practicePerson(), skill: 3, ...o }) },
  { key: 'moonwalk', name: 'MOON WALK', mode: 'moonwalk', start: (o) => MoonWalk.start({ person: practicePerson(), skill: 3, ...o }) },
  { key: 'dock', name: 'DOCKING', mode: 'dock', start: (o) => Dock.start({ piece: 'PRACTICE MODULE', first: false, skill: 3, ...o }) },
  { key: 'storm', name: 'SOLAR STORM', mode: 'storm', start: (o) => SolarStorm.start({ skill: 3, ...o }) },
  { key: 'greenhouse', name: 'GREENHOUSE', mode: 'greenhouse', start: (o) => Greenhouse.start({ ...o }) },
  { key: 'marsland', name: 'MARS LANDING', mode: 'marsland', start: (o) => MarsLand.start({ person: practicePerson(), skill: 3, ...o }) },
  { key: 'marsbase', name: 'BUILD THE MARS BASE', mode: 'marsbase', start: (o) => MarsBase.start({ ...o }) },
  { key: 'rover', name: 'MARS ROVER', mode: 'rover', start: (o) => MarsRover.start({ person: practicePerson(), skill: 3, ...o }) },
];

openArcade = function () {
  const high = readHighScores();
  showDialog('ARCADE',
    '<p>Replay every mini game, just for fun. Free: no actions used, no rewards.</p>' +
    '<p class="sky">Can you beat your high scores? (They are saved in this browser.)</p>',
    ARCADE.map((g) => ({ label: `${g.name}${high[g.key] ? ' <span class="gold">&#9733;' + high[g.key] + '</span>' : ''}`, onClick: () => playArcadeGame(g) }))
      .concat([{ label: 'LEAVE', onClick: hideDialog }]));
};
function playArcadeGame(g) {
  setMode(g.mode);
  g.start({
    onFinish: (...result) => {
      const score = g.score ? g.score(...result) : Math.round(result[0]);
      const isNew = saveHighScore(g.key, score);
      setMode('base');
      showDialog('ARCADE: ' + g.name,
        `<p>Your score: <span class="gold">${score}</span></p>` +
        (isNew ? '<p class="gold">&#11088; NEW HIGH SCORE! &#11088;</p>' : `<p class="sky">High score: ${readHighScores()[g.key] || 0}</p>`),
        [{ label: 'PLAY AGAIN', onClick: () => playArcadeGame(g) }, { label: 'ARCADE', onClick: openArcade }, { label: 'BACK TO BASE', onClick: hideDialog }]);
      if (isNew) Sound.sfx.levelup();
    },
  });
}

// ======================= TROPHIES ON THE HALLWAY WALL =======================
// Little framed pictures appear above the doors as you reach big goals.
function drawTrophies() {
  if (!game) return;
  const frames = [
    [game.satellites > 0, (x, y) => { ctx.fillStyle = '#0b0f1a'; ctx.fillRect(x, y, 9, 8); ctx.fillStyle = '#c9cde0'; ctx.fillRect(x + 3, y + 3, 3, 2); ctx.fillStyle = '#4da3ff'; ctx.fillRect(x + 1, y + 3, 2, 2); ctx.fillRect(x + 6, y + 3, 2, 2); }],
    [game.done.personInSpace, (x, y) => { ctx.fillStyle = '#0b0f1a'; ctx.fillRect(x, y, 9, 8); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 3, y + 2, 3, 5); ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 4, y + 3, 1, 1); }],
    [game.done.moonLanding, (x, y) => { ctx.fillStyle = '#0b0f1a'; ctx.fillRect(x, y, 9, 8); ctx.fillStyle = '#c9cde0'; ctx.fillRect(x + 2, y + 2, 5, 5); ctx.fillStyle = '#8a8fb0'; ctx.fillRect(x + 3, y + 3, 1, 1); ctx.fillRect(x + 5, y + 5, 1, 1); }],
    [game.station && game.station.docked && game.station.docked.length > 0, (x, y) => { ctx.fillStyle = '#0b0f1a'; ctx.fillRect(x, y, 9, 8); ctx.fillStyle = '#2a3f9e'; ctx.fillRect(x + 1, y + 2, 2, 4); ctx.fillRect(x + 6, y + 2, 2, 4); ctx.fillStyle = '#c9cde0'; ctx.fillRect(x + 3, y + 3, 3, 2); }],
    [game.done.mars, (x, y) => { ctx.fillStyle = '#0b0f1a'; ctx.fillRect(x, y, 9, 8); ctx.fillStyle = '#b5532e'; ctx.fillRect(x + 2, y + 2, 5, 5); ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 4, y, 1, 2); }],
  ];
  let x = 31;
  for (const [got, draw] of frames) {
    if (!got) continue;
    ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 1, 17, 11, 10);       // gold frame
    draw(x, 18);
    x += 12;
  }
}
const drawRoomFurnitureFirst = drawRoomFurniture;
drawRoomFurniture = function () { drawRoomFurnitureFirst(); drawTrophies(); };

// ======================= TITLE PICTURE, HOW TO PLAY, HINTS =======================
let titleArtUrl = null;
function titleArt() {
  if (titleArtUrl) return titleArtUrl;
  const c = document.createElement('canvas'); c.width = 120; c.height = 40;
  const g = c.getContext('2d');
  g.fillStyle = '#0b0f1a'; g.fillRect(0, 0, 120, 40);
  g.fillStyle = '#e8e6ff'; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % 120, (i * 29) % 40, 1, 1);
  g.fillStyle = '#2a5a9e'; g.fillRect(0, 34, 120, 6); g.fillStyle = '#3a8a4a'; g.fillRect(10, 35, 20, 2); g.fillRect(70, 36, 24, 2);
  g.fillStyle = '#b5532e'; g.fillRect(104, 4, 10, 10); g.fillStyle = '#7a2e1a'; g.fillRect(107, 7, 2, 2);
  g.fillStyle = '#c9cde0'; g.fillRect(86, 6, 6, 6);
  // a rocket climbing to Mars
  g.fillStyle = '#e8e6ff'; g.fillRect(12, 14, 4, 12); g.fillRect(13, 11, 2, 3);
  g.fillStyle = '#d7263d'; g.fillRect(10, 22, 2, 4); g.fillRect(16, 22, 2, 4);
  g.fillStyle = '#ffd166'; g.fillRect(13, 26, 2, 3); g.fillStyle = '#ff8c42'; g.fillRect(13, 29, 2, 2);
  g.font = '9px "Press Start 2P", monospace'; g.fillStyle = '#ffd166'; g.fillText('SPACE RACE', 26, 24);
  titleArtUrl = c.toDataURL();
  return titleArtUrl;
}
function titleHtml() { return `<img class="titleArt" src="${titleArt()}" alt="Space Race">`; }

function showGuide(back) {
  showDialog('HOW TO PLAY',
    '<div class="guide">' +
    '<p><span class="gold">YOUR GOAL:</span> lead your country\'s space program from 1957 all the way to Mars, and beat your rival!</p>' +
    '<p><span class="gold">SEASONS:</span> each turn is one season with 4 ACTIONS. Press END TURN when you are done.</p>' +
    '<p><span class="gold">1. MATERIALS:</span> drive the truck at the SUPPLY DEPOT to collect metal, fuel and electronics.</p>' +
    '<p><span class="gold">2. BUILD:</span> build the engine, guidance computer and fuel tank in the WORKSHOP. Each one is a mini game.</p>' +
    '<p><span class="gold">3. LAUNCH:</span> in the HANGAR, launch satellites, then animals, then people!</p>' +
    '<p><span class="gold">4. RESEARCH:</span> the LAB unlocks better parts, the crewed capsule, the Moon, a space station and Mars.</p>' +
    '<p><span class="gold">CREW:</span> feed them at the CANTEEN. Hungry or unhappy crew work worse. The doctor\'s Medical Bay is in the LAB.</p>' +
    '<p><span class="gold">FRIENDS:</span> answer messages at the EMBASSY. Good friends send gifts.</p>' +
    '<p><span class="gold">WORLD FIRSTS:</span> be first to each big milestone for bonus money (see the GOALS poster).</p>' +
    '<p class="sky">Stuck? Press the &#128161; HINT button in the hallway.</p></div>',
    [{ label: 'BACK', onClick: back || showCountryPicker }]);
}

function showHint() {
  const isDone = (g) => (g.count ? g.count() >= g.of : !!g.done());
  const next = GOALS.find((g) => !isDone(g) && g.bar) || GOALS.find((g) => !isDone(g));
  const tips = [];
  if (game.crew.some(isHungry)) tips.push('Some of your crew are hungry! Cook and feed them at the CANTEEN.');
  if (game.crew.some((c) => c.mood < 40)) tips.push('Someone is unhappy. A check-up at the Medical Bay (in the LAB) cheers them up.');
  const parts = ['engine', 'guidance', 'tank'].filter((k) => !game.parts[k]);
  if (parts.length && Object.values(game.materials).every((n) => n < 3)) tips.push('Low on materials? Do a supply run at the SUPPLY DEPOT.');
  if (!game.research.current) tips.push('Nothing is being researched. Start a project in the LAB!');
  if (Object.values(game.allies).some((a) => a.message)) tips.push('The phone is ringing: someone has a message for you at the EMBASSY.');
  if (game.ap < 1) tips.push('No actions left: press END TURN to start the next season.');
  showDialog('HINT',
    (next ? `<p class="gold">NEXT BIG STEP: ${next.text}</p>` : '<p class="green">You have done every goal. Amazing!</p>') +
    tips.slice(0, 3).map((t) => `<p class="sky">&bull; ${t}</p>`).join(''),
    [{ label: 'HOW TO PLAY', onClick: () => showGuide(hideDialog) }, { label: 'OK', onClick: hideDialog }]);
}
document.getElementById('hintBtn').addEventListener('click', () => { if (dialog.hidden && mode === 'base') showHint(); });

// Show the start screen again now that the title picture and guide are ready
showCountryPicker();

// ---------- THE ROCKET GROWS ----------
// Each big piece of research adds something you can see on the rocket in the Hangar.
function drawRocketUpgrades(x, y, t) {
  const done = game.research.done;
  const usa = game.countryKey === 'usa';
  const p = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + dx, y + dy, w, h); };
  const mid = usa ? 12 : 14;            // the middle of the rocket
  // CREWED CAPSULE: a little capsule with a window and an escape tower on the nose
  if (done.capsule) {
    p(mid - 4, -5, 8, 6, '#1a1426'); p(mid - 3, -5, 6, 6, '#c9cde0');
    p(mid - 1, -3, 2, 2, '#4da3ff');
    p(mid, -12, 1, 7, '#d7263d'); p(mid - 1, -13, 3, 1, '#d7263d');
  }
  // MOON ROCKET: big side boosters with gold tips
  if (done.moonrocket) {
    for (const bx of [-8, usa ? 25 : 29]) {
      p(bx, 30, 6, 28, '#1a1426'); p(bx + 1, 30, 4, 28, '#e8e6ff');
      p(bx + 1, 27, 4, 3, '#ffd166'); p(bx + 2, 25, 2, 2, '#ffd166');
      p(bx + 1, 40, 4, 2, '#d7263d'); p(bx, 58, 6, 3, '#4a4f72');
    }
  }
  // STATION MODULES: a docking ring round the middle
  if (done.station) p(usa ? 3 : 7, 22, usa ? 18 : 14, 2, '#8a8fb0');
  // MARS SHIP: fold-out solar panels
  if (done.marsship) {
    const right = usa ? 20 : 21;        // where the right-hand side of the rocket is
    for (const [sx, armX, armW] of [[-14, -6, usa ? 10 : 13], [right + 7, right, 7]]) {
      p(sx, 14, 8, 7, '#2a3f9e');
      for (let i = 1; i < 8; i += 3) p(sx + i, 14, 1, 7, '#4da3ff');
      p(armX, 17, armW, 1, '#c9cde0');
    }
  }
  // NUCLEAR ENGINE: a glowing green core at the bottom
  if (done.nuclear) {
    const glow = Math.floor(t * 4) % 2 ? '#3ddc84' : '#9bffc8';
    p(mid - 4, usa ? 57 : 59, 8, 2, glow);
  }
}
