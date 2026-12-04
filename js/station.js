// station.js: the SPACE STATION.
// Research STATION MODULES in the Lab. Then, one piece at a time:
//   1. Build the next piece in the Workshop (weld its hull in Steady Seam).
//   2. Launch it from the Hangar (LAUNCH > STATION PIECE).
//   3. DOCKING mini game: steer it gently onto the station's docking port.
// The five pieces: core, living quarters, solar panels, science lab, docking port.
// Then, on the station screen (SPACE STATION button in the Hangar):
//   - LONG STAY: a trained astronaut lives on the station for 3 seasons
//     to train for Mars. They come home a better flyer.
//   - SCIENCE: grow plants in space and study space mice. Science points
//     make your next research faster (great for Mars research later!).

const STATION_PIECES = [
  { key: 'core',    name: 'CORE MODULE',     cost: { money: 200, metal: 4, fuel: 1, electronics: 2 }, says: 'The heart of the station.' },
  { key: 'living',  name: 'LIVING QUARTERS', cost: { money: 180, metal: 3, fuel: 0, electronics: 2 }, says: 'Beds, a kitchen and windows: crew can stay for long trips.' },
  { key: 'solar',   name: 'SOLAR PANELS',    cost: { money: 150, metal: 2, fuel: 0, electronics: 4 }, says: 'Power from the Sun for experiments.' },
  { key: 'science', name: 'SCIENCE LAB',     cost: { money: 220, metal: 3, fuel: 0, electronics: 4 }, says: 'Grow plants and study animals in space.' },
  { key: 'dock',    name: 'DOCKING PORT',    cost: { money: 160, metal: 3, fuel: 1, electronics: 2 }, says: 'Lets two ships visit at once. The station is complete!' },
];
const LONG_STAY = 3;        // seasons a long stay lasts
const PLANT_GROWN = 4;      // plant growth stages until harvest

// Older saved games don't have a station yet
function ensureStation() {
  if (!game.station) game.station = { ready: null, waiting: null, docked: [], plants: 0, mice: 0 };
  if (game.science === undefined) game.science = 0;
  return game.station;
}
function stationUnlocked() { return !!game.research.done.station; }
function hasPiece(key) { return ensureStation().docked.includes(key); }
function nextPiece() {
  const s = ensureStation();
  return STATION_PIECES.find((p) => !s.docked.includes(p.key) && p.key !== s.ready && p.key !== s.waiting);
}
function onStation(c) { return (c.station || 0) > 0; }

// ---------- 1. Building a piece in the Workshop ----------
function stationWorkshopHtml() {
  if (!stationUnlocked()) return '';
  const s = ensureStation();
  const next = nextPiece();
  return '<p class="gold">SPACE STATION PIECES</p>' +
    (s.ready ? `<p class="green">The ${pieceName(s.ready)} is built! Launch it from the Hangar.</p>` : '') +
    (s.waiting ? `<p class="sky">The ${pieceName(s.waiting)} is waiting in orbit. Try docking again at the Space Station.</p>` : '') +
    (next && !s.ready && !s.waiting ? `<p><span class="gold">${next.name}</span>: ${next.says}<br>Cost: ${costText(next.cost)}</p>` : '') +
    (!next && !s.ready && !s.waiting ? '<p class="green">All five pieces are on the station!</p>' : '');
}
function stationWorkshopButtons() {
  if (!stationUnlocked()) return [];
  const s = ensureStation();
  const next = nextPiece();
  if (!next || s.ready || s.waiting) return [];
  return [{ label: 'BUILD ' + next.name, disabled: !canAfford(next.cost), onClick: () => buildPiece(next) }];
}
function pieceName(key) { return STATION_PIECES.find((p) => p.key === key).name; }

function buildPiece(piece) {
  const c = piece.cost;
  game.ap -= 1;
  game.budget -= c.money;
  for (const m of Object.keys(MATERIAL_NAMES)) game.materials[m] -= c[m];
  const eng = crewMember('engineer');
  setMode('seam');
  SteadySeam.start({
    title: 'WELD THE ' + piece.name,
    hungry: struggling(eng),
    skill: skillOf(eng, 'building') || 3,
    onFinish: (quality) => {
      work('engineer', 20);
      const levelUp = practise(eng, 'building', quality);
      ensureStation().ready = piece.key;
      logEvent(`Built the ${piece.name} for their space station.`);
      setMode('room');
      openWorkshop();
      showDialog(piece.name + ' BUILT',
        `<p>Welding quality <span class="gold">${quality}%</span>. Airtight and ready for space!</p>` +
        '<p class="sky">Now launch it from the Hangar: LAUNCH, then STATION PIECE.</p>' + levelUp,
        [{ label: 'OK', onClick: hideDialog }]);
    },
  });
}

// ---------- 2. Launching a piece ----------
function stationLaunch() {
  const s = ensureStation();
  const key = s.ready;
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
          fuelBonus: ((game.parts.engine.mk || 1) - 1) * 10,
          guidance: game.parts.guidance.quality + ((game.parts.guidance.mk || 1) - 1) * 15,
          tank: game.parts.tank.quality + ((game.parts.tank.mk || 1) - 1) * 15,
          onFinish: (outcome, stats) => {
            if (outcome !== 'orbit') { launchResult(outcome, stats); return; }   // the piece is safe on the ground: try again
            s.ready = null; s.waiting = key;
            startDocking(key);
          },
        });
      },
    });
  });
}

// ---------- 3. Docking ----------
function startDocking(key) {
  setMode('dock');
  const pilot = game.crew.filter((c) => !crewHurt(c)).sort((a, b) => skillOf(b, 'flying') - skillOf(a, 'flying'))[0];
  Dock.start({
    piece: pieceName(key), first: ensureStation().docked.length === 0, skill: skillOf(pilot, 'flying') || 3, pilot,
    onFinish: (score, docked) => docked ? pieceDocked(key, score, pilot) : dockMissed(key),
  });
}
function retryDocking() {
  game.ap -= 1;
  startDocking(ensureStation().waiting);
}

function pieceDocked(key, score, pilot) {
  const s = ensureStation();
  s.waiting = null;
  s.docked.push(key);
  const lost = wearParts(1);
  const done = s.docked.length === STATION_PIECES.length;
  game.progress = Math.min(100, game.progress + (done ? 8 : 3));
  game.budget += 100 + score;
  if (done) game.done.stationDone = true;
  const levelUp = practise(pilot, 'flying', score);
  logEvent(done ? 'Finished their space station!' : `Docked the ${pieceName(key)} to their space station.`);
  const firstNote = s.docked.length === 1 ? claimFirst('station') : '';
  setMode('base');
  renderTopBar();
  showDialog(done ? 'SPACE STATION COMPLETE!' : 'DOCKED!',
    `<p class="gold">The ${pieceName(key)} is joined to the station! (${s.docked.length}/${STATION_PIECES.length} pieces)</p>` +
    `<p>Docking score: ${score}%. Leaders reward you with ${game.me.money(100 + score)}.</p>` +
    (key === 'living' ? '<p class="green">Crew can now go on LONG STAYS to train for Mars!</p>' : '') +
    (hasPiece('solar') && hasPiece('science') && (key === 'solar' || key === 'science') ? '<p class="green">The science lab has power: start experiments with plants and space mice!</p>' : '') +
    (done ? '<p class="gold">&#9733; All five pieces! A big jump on the Mars bar!</p>' : '<p class="sky">Build the next piece in the Workshop.</p>') +
    '<p class="sky">Visit it with the SPACE STATION button in the Hangar.</p>' +
    (lost.length ? `<p class="red">Worn out after the flight: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : '') +
    levelUp + firstNote,
    [{ label: 'HOORAY!', onClick: hideDialog }]);
}
function dockMissed(key) {
  const lost = wearParts(1);
  logEvent(`Missed a docking with the ${pieceName(key)}. It waits safely in orbit.`);
  setMode('base');
  renderTopBar();
  showDialog('DOCKING MISSED',
    `<p class="gold">The ${pieceName(key)} bumped off the station too many times.</p>` +
    '<p class="green">It is floating safely in orbit nearby.</p>' +
    '<p class="sky">Try docking again from the Space Station (1 action). No new launch needed!</p>' +
    (lost.length ? `<p class="red">Worn out after the flight: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : ''),
    [{ label: 'OK', onClick: hideDialog }]);
}

// ---------- The Space Station screen ----------
document.getElementById('stationBtn').addEventListener('click', () => { if (dialog.hidden) openStation(); });

function openStation() {
  const s = ensureStation();
  const aboard = game.crew.filter(onStation);
  const canScience = hasPiece('solar') && hasPiece('science');
  let html = `<p>Pieces: <span class="gold">${s.docked.length}/${STATION_PIECES.length}</span> &middot; ` +
    STATION_PIECES.map((p) => (s.docked.includes(p.key) ? `<span class="green">&#10003; ${p.name}</span>` : `<span style="opacity:0.6">${p.name}</span>`)).join(' &middot; ') + '</p>';
  if (!s.docked.length) html += '<p class="sky">No pieces yet! Build the CORE MODULE in the Workshop, then launch it.</p>';
  if (s.waiting) html += `<p class="gold">The ${pieceName(s.waiting)} is waiting nearby to dock.</p>`;
  html += '<p class="gold">CREW ON BOARD</p>' + (aboard.length
    ? aboard.map((c) => `<p>${c.name}: ${c.station} more season${c.station === 1 ? '' : 's'} (training for Mars)</p>`).join('')
    : `<p style="opacity:0.7">${hasPiece('living') ? 'Nobody. Send a trained astronaut on a LONG STAY (1 action + ' + game.me.money(150) + ').' : 'Needs the LIVING QUARTERS.'}</p>`);
  html += '<p class="gold">SCIENCE AREA</p>' + (canScience
    ? `<p>&#127793; Space plants: ${['seeds', 'sprouting', 'growing', 'nearly ready'][Math.min(3, s.plants)]} (${s.plants}/${PLANT_GROWN})</p>` +
      `<p>&#128001; Space mice studies: ${s.mice}</p>` +
      `<p class="sky">Science points: <span class="gold">${game.science}</span>. Each one makes your next research 1 season faster!</p>`
    : '<p style="opacity:0.7">Needs the SOLAR PANELS and the SCIENCE LAB.</p>');
  const ready = game.crew.filter(crewReadyToFly);
  const buttons = [];
  if (s.waiting) buttons.push({ label: 'TRY DOCKING AGAIN', disabled: game.ap < 1, onClick: retryDocking });
  if (hasPiece('living')) buttons.push({ label: 'LONG STAY', disabled: game.ap < 1 || game.budget < 150 || !ready.length, onClick: chooseLongStay });
  if (canScience) {
    buttons.push({ label: '&#127793; GROW PLANTS', disabled: game.ap < 1, onClick: growPlants });
    buttons.push({ label: '&#128001; STUDY SPACE MICE', disabled: game.ap < 1, onClick: studyMice });
  }
  showRoom('station', 'SPACE STATION', html, buttons);
}

function chooseLongStay() {
  const ready = game.crew.filter(crewReadyToFly);
  showDialog('WHO GOES ON A LONG STAY?',
    `<p>They live on the station for ${LONG_STAY} seasons to train for Mars, and come home a better flyer.</p>` +
    '<p class="sky">Pick a trained, fed and healthy crew member.</p>',
    ready.map((c) => ({ label: `${c.name.replace('DR ', '').split(' ')[0]} ${starText(crewSkill(c))}`, onClick: () => startLongStay(c) }))
      .concat([{ label: 'CANCEL', onClick: hideDialog }]));
}
function startLongStay(c) {
  game.ap -= 1;
  game.budget -= 150;
  c.station = LONG_STAY;
  logEvent(`${c.name} moved into their space station for a long stay.`);
  renderTopBar();
  openStation();
  showDialog('OFF TO THE STATION!',
    `<p class="gold">${c.name} rides up on a supply rocket and floats into the living quarters.</p>` +
    `<p class="sky">They will stay for ${LONG_STAY} seasons. While they're away they can't fly other missions.</p>`,
    [{ label: 'OK', onClick: hideDialog }]);
}

function scienceDone(points, html) {
  game.ap -= 1;
  game.science += points;
  game.progress = Math.min(100, game.progress + 1);
  renderTopBar();
  openStation();
  showDialog('SCIENCE!', html + `<p class="gold">+${points} science point${points === 1 ? '' : 's'} (you have ${game.science}).</p>` +
    '<p class="sky">Science points make your next research faster.</p>', [{ label: 'OK', onClick: hideDialog }]);
}
function growPlants() {
  const s = ensureStation();
  s.plants += 1;
  if (s.plants >= PLANT_GROWN) {
    s.plants = 0;
    logEvent('Harvested plants grown in space!');
    scienceDone(3, '<p class="green">&#129388; HARVEST! The crew grew lettuce in space and ate it. It tasted great!</p>' +
      '<p>Now we know astronauts can grow their own food on the way to Mars.</p>');
  } else {
    scienceDone(1, `<p>The crew water the space plants. Without gravity, the roots grow in every direction!</p>` +
      `<p class="sky">Growth: ${s.plants}/${PLANT_GROWN}. Keep going to harvest them.</p>`);
  }
}
function studyMice() {
  const s = ensureStation();
  s.mice += 1;
  const facts = [
    'The mice learned to float and push off the walls. They seem to love it!',
    'The mice sleep in little clumps and hold on to the cage. Clever mice!',
    'The mice\'s bones got a tiny bit weaker in space. Astronauts must exercise on the way to Mars!',
    'The mice are healthy and happy. Good news for a long trip to Mars!',
  ];
  logEvent('Studied space mice on their station.');
  scienceDone(1, `<p>&#128001; ${facts[(s.mice - 1) % facts.length]}</p>`);
}

// Each season: crew on long stays count down and come home stronger
function seasonForStation() {
  if (!game.station) return [];
  const notes = [];
  for (const c of game.crew) {
    if (!onStation(c)) continue;
    c.station -= 1;
    if (c.station > 0) continue;
    ensureSkills(c);
    const before = c.skills.flying || 1;
    c.skills.flying = Math.min(5, before + 1);
    c.longStay = true;
    c.mood = Math.min(100, c.mood + 10);
    game.done.longStay = true;
    notes.push(`<p class="green">${c.name} is home from a long stay on the space station! ` +
      (c.skills.flying > before ? `Now ${starText(c.skills.flying)} at FLYING, and ready for long trips like Mars.` : 'Ready for long trips like Mars.') + '</p>');
  }
  return notes;
}

// The station picture
function drawStation() {
  const t = performance.now() / 1000;
  const s = ensureStation();
  ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e8e6ff';
  for (let i = 0; i < 30; i++) ctx.fillRect((i * 97 + (i * i * 13) % 41) % W, (i * 61 + (i * i * 7) % 23) % 80, 1, 1);
  // the Earth below, slowly turning
  for (let i = 0; i < W; i++) {
    const h = 26 - Math.round(Math.pow((i - 80) / 80, 2) * 12);
    ctx.fillStyle = '#2a5a9e'; ctx.fillRect(i, H - h, 1, h);
    ctx.fillStyle = '#9be7ff'; ctx.fillRect(i, H - h, 1, 1);
  }
  ctx.fillStyle = '#3a8a4a';
  for (let k = 0; k < 4; k++) { const x = Math.floor((k * 47 + t * 3) % 200) - 20; ctx.fillRect(x, 104 + (k % 2) * 4, 18, 3); }
  const bob = Math.round(Math.sin(t * 0.8) * 1.5);
  const y = 46 + bob;
  // the pieces, left to right: dock, science, core, living, with solar wings above and below the core
  const slots = { dock: 22, science: 42, core: 70, living: 98 };
  if (!s.docked.length) {
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText('NO PIECES YET', 80, 50); ctx.textAlign = 'left';
    return;
  }
  const truss = s.docked.filter((k) => slots[k] !== undefined).map((k) => slots[k]);
  ctx.fillStyle = '#8a8fb0'; ctx.fillRect(Math.min(...truss) + 8, y + 5, Math.max(...truss) - Math.min(...truss), 2);
  if (hasPiece('solar')) {
    for (const [px, py] of [[62, y - 22], [62, y + 14], [114, y - 22], [114, y + 14]]) {
      ctx.fillStyle = '#1a1426'; ctx.fillRect(px - 1, py - 1, 30, 14);
      ctx.fillStyle = '#2a3f9e'; ctx.fillRect(px, py, 28, 12);
      ctx.fillStyle = '#4da3ff'; for (let gx = px + 3; gx < px + 28; gx += 4) ctx.fillRect(gx, py, 1, 12);
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(px + 13, py < y ? py + 12 : y + 10, 1, py < y ? y - py - 12 : py - y - 10);
    }
  }
  if (hasPiece('core')) {
    ctx.fillStyle = '#1a1426'; ctx.fillRect(slots.core - 1, y - 1, 26, 14);
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(slots.core, y, 24, 12);
    ctx.fillStyle = game.me.color; ctx.fillRect(slots.core + 4, y + 2, 6, 3);
    ctx.fillStyle = '#8a8fb0'; ctx.fillRect(slots.core + 16, y, 1, 12);
  }
  if (hasPiece('living')) {
    ctx.fillStyle = '#1a1426'; ctx.fillRect(slots.living - 1, y - 2, 30, 16);
    ctx.fillStyle = '#e8e6ff'; ctx.fillRect(slots.living, y - 1, 28, 14);
    // windows, with crew floating inside
    const aboard = game.crew.filter(onStation);
    for (let i = 0; i < 3; i++) {
      const wx = slots.living + 3 + i * 9;
      ctx.fillStyle = '#ffd166'; ctx.fillRect(wx, y + 3, 6, 5);
      const c = aboard[i];
      if (c) {
        const f = Math.round(Math.sin(t * 2 + i) * 1);
        const look = crewLook(c, true);
        ctx.fillStyle = look.skin || '#e8b48a'; ctx.fillRect(wx + 2, y + 4 + f, 2, 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(wx + 1, y + 6 + f, 4, 1);
      }
    }
  }
  if (hasPiece('science')) {
    ctx.fillStyle = '#1a1426'; ctx.fillRect(slots.science - 1, y - 3, 28, 18);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(slots.science, y - 2, 26, 16);
    // a big window into the science area: plants on the left, mice on the right
    ctx.fillStyle = '#0b2a1a'; ctx.fillRect(slots.science + 2, y, 22, 12);
    const grow = Math.min(PLANT_GROWN, s.plants);
    for (let p = 0; p < 3; p++) {
      const px = slots.science + 4 + p * 4;
      ctx.fillStyle = '#7a5230'; ctx.fillRect(px - 1, y + 9, 3, 2);
      ctx.fillStyle = '#3ddc84';
      for (let h = 0; h <= grow; h++) ctx.fillRect(px, y + 8 - h * 2, 1, 2);
      if (grow >= 2) { ctx.fillRect(px - 1, y + 7 - grow * 2 + 2, 1, 1); ctx.fillRect(px + 1, y + 6 - grow * 2 + 2, 1, 1); }
    }
    ctx.fillStyle = '#8a8fb0'; ctx.fillRect(slots.science + 16, y + 2, 7, 8);
    ctx.fillStyle = '#0b2a1a'; ctx.fillRect(slots.science + 17, y + 3, 5, 6);
    for (let m = 0; m < 2; m++) {
      const mx = slots.science + 17 + Math.floor((Math.sin(t * 1.7 + m * 2) + 1) * 2);
      const my = y + 4 + Math.floor((Math.cos(t * 1.3 + m) + 1) * 2);
      ctx.fillStyle = '#e8e6ff'; ctx.fillRect(mx, my, 2, 1);
      ctx.fillStyle = '#ff9eb5'; ctx.fillRect(mx + 2, my, 1, 1);
    }
  }
  if (hasPiece('dock')) {
    ctx.fillStyle = '#1a1426'; ctx.fillRect(slots.dock - 1, y + 1, 18, 10);
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(slots.dock, y + 2, 16, 8);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(slots.dock - 3, y + 3, 3, 6);
  }
  // blinking lights
  if (Math.floor(t * 2) % 2) { ctx.fillStyle = '#ff4d5e'; ctx.fillRect(slots.core + 12, y - 2, 1, 1); ctx.fillStyle = '#3ddc84'; ctx.fillRect(slots.core + 12, y + 13, 1, 1); }
}

// ---------- Mini game: DOCKING ----------
// Steer the new piece up to the station's docking port. Line up the
// crosshairs and go slowly! Too fast or not lined up = you bump off.
const Dock = (function () {
  const PORT = { x: 132, y: 58 };
  const SAFE = 6;             // touch the port slower than this
  const LINE_UP = 3;          // and within this many pixels up or down
  const TIME = 45;
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, x = 0, y = 0, vx = 0, vy = 0, bumps = 0, left = 0, endTimer = 0, message = '', result = null;

  // opts.piece (name), opts.skill (1-5: gentler thrusters), opts.onFinish(score, docked)
  function start(opts) {
    options = opts; running = false;
    showDialog('DOCKING: ' + opts.piece,
      (opts.first ? '<p class="gold">The CORE MODULE is in orbit! The first piece is the station, so just practise docking with the target buoy.</p>'
        : `<p class="gold">The ${opts.piece} is in orbit next to your station. ${opts.pilot ? opts.pilot.name : 'Your pilot'} steers it in by radio.</p>`) +
      howToPlay([
        'Use the thrusters: <b>arrow keys</b>, <b>WASD</b>, or the buttons. In space you keep drifting!',
        'Line up the <span class="gold">crosshairs</span> with the docking port.',
        'Touch the port <span class="green">slowly</span>: the speed shows green when it is safe.',
        'Too fast or not lined up and you bump off. Three bumps and you must try again later.',
      ], (c) => {
        c.fillStyle = '#c9cde0'; c.fillRect(44, 6, 18, 12);
        c.fillStyle = '#ffd166'; c.fillRect(42, 10, 2, 4);
        c.fillStyle = '#e8e6ff'; c.fillRect(8, 8, 12, 8);
        c.fillStyle = '#3ddc84'; c.fillRect(20, 12, 20, 1);
      }),
      [{ label: 'START DOCKING', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'DOCKING';
    x = 20; y = 30 + Math.random() * 60; vx = 0; vy = 0; bumps = 0; left = TIME; endTimer = 0; result = null;
    message = 'LINE UP AND GO SLOWLY';
    clearMoonKeys();
    running = true;
  }
  function update(dt) {
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(result.score, result.docked); } return; }
    left -= dt;
    const push = 9 - (options.skill || 3) * 0.6;     // better pilots have gentler, easier thrusters
    vx += ((moonHeld.right ? 1 : 0) - (moonHeld.left ? 1 : 0)) * push * dt;
    vy += ((moonHeld.down ? 1 : 0) - (moonHeld.up ? 1 : 0)) * push * dt;
    x += vx * dt; y += vy * dt;
    if (x < 8) { x = 8; vx = 0; }
    if (y < 12) { y = 12; vy = 0; } if (y > 104) { y = 104; vy = 0; }
    const nose = x + 9;
    if (nose >= PORT.x - 2) {
      const speed = Math.hypot(vx, vy), off = Math.abs(y - PORT.y);
      if (speed < SAFE && off <= LINE_UP) {
        result = { docked: true, score: Math.max(30, Math.round(100 - bumps * 20 - speed * 4 - off * 3)) };
        message = 'DOCKED! CLUNK!'; vx = 0; vy = 0; x = PORT.x - 11; endTimer = 1.5;
      } else {
        bumps += 1;
        vx = -Math.max(4, Math.abs(vx) * 0.6); x = PORT.x - 14;
        message = bumps >= 3 ? 'TOO MANY BUMPS!' : (speed >= SAFE ? 'TOO FAST! BUMP!' : 'NOT LINED UP! BUMP!');
        if (bumps >= 3) { result = { docked: false, score: 0 }; endTimer = 1.5; }
      }
    } else if (left <= 0) { result = { docked: false, score: 0 }; message = 'OUT OF TIME!'; endTimer = 1.5; }
  }
  function draw() {
    ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8e6ff';
    for (let i = 0; i < 30; i++) ctx.fillRect((i * 97 + (i * i * 13) % 41) % W, (i * 61 + (i * i * 7) % 23) % H, 1, 1);
    // the station (or a target buoy for the first piece)
    if (options.first) {
      ctx.fillStyle = '#ff8c42'; ctx.fillRect(PORT.x + 2, PORT.y - 5, 10, 10);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(PORT.x + 5, PORT.y - 2, 4, 4);
    } else {
      ctx.fillStyle = '#1a1426'; ctx.fillRect(PORT.x + 1, PORT.y - 13, 30, 26);
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(PORT.x + 2, PORT.y - 12, 28, 24);
      ctx.fillStyle = '#2a3f9e'; ctx.fillRect(PORT.x + 8, PORT.y - 30, 16, 16); ctx.fillRect(PORT.x + 8, PORT.y + 14, 16, 16);
      // station details: panel lines, round windows, gold foil and solar cells
      ctx.fillStyle = '#9aa0b8'; for (let i = 6; i < 28; i += 7) ctx.fillRect(PORT.x + 2 + i, PORT.y - 12, 1, 24);
      ctx.fillStyle = '#e8e6ff'; ctx.fillRect(PORT.x + 2, PORT.y - 12, 28, 1);
      ctx.fillStyle = '#4da3ff'; for (const wy of [-6, 3]) ctx.fillRect(PORT.x + 12, PORT.y + wy, 3, 3);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(PORT.x + 22, PORT.y - 10, 6, 20);
      ctx.fillStyle = '#4da3ff';
      for (let i = 0; i < 16; i += 4) { ctx.fillRect(PORT.x + 8 + i, PORT.y - 30, 1, 16); ctx.fillRect(PORT.x + 8 + i, PORT.y + 14, 1, 16); }
      if (Math.floor(performance.now() / 400) % 2) { ctx.fillStyle = '#ff6b6b'; ctx.fillRect(PORT.x + 29, PORT.y - 13, 2, 2); }
    }
    ctx.fillStyle = '#ffd166'; ctx.fillRect(PORT.x - 1, PORT.y - 4, 3, 9);
    // the guide line from the port
    ctx.fillStyle = '#3ddc84';
    for (let gx = 10; gx < PORT.x - 2; gx += 4) ctx.fillRect(gx, PORT.y, 2, 1);
    // your piece
    const px = Math.round(x), py = Math.round(y);
    ctx.fillStyle = '#1a1426'; ctx.fillRect(px - 9, py - 6, 19, 12);
    ctx.fillStyle = '#e8e6ff'; ctx.fillRect(px - 8, py - 5, 17, 10);
    ctx.fillStyle = game.me.color; ctx.fillRect(px - 5, py - 3, 4, 2);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(px + 9, py - 2, 2, 4);
    ctx.fillStyle = '#b8bcd0'; ctx.fillRect(px - 8, py + 3, 17, 2);                 // shadow underneath
    ctx.fillStyle = '#9aa0b8'; ctx.fillRect(px + 1, py - 5, 1, 10); ctx.fillRect(px + 5, py - 5, 1, 10);   // panel lines
    ctx.fillStyle = '#4da3ff'; ctx.fillRect(px + 2, py - 3, 2, 2);                  // window
    ctx.fillStyle = '#2a3f9e'; ctx.fillRect(px - 4, py - 11, 6, 5); ctx.fillRect(px - 4, py + 6, 6, 5);   // small solar panels
    // the crosshair on the piece's nose
    const lined = Math.abs(y - PORT.y) <= LINE_UP;
    ctx.fillStyle = lined ? '#3ddc84' : '#ff6b6b';
    ctx.fillRect(px + 13, py, 5, 1); ctx.fillRect(px + 15, py - 2, 1, 5);
    // thruster puffs
    ctx.fillStyle = '#9be7ff';
    if (moonHeld.right) ctx.fillRect(px - 12, py, 2, 1);
    if (moonHeld.left) ctx.fillRect(px + 12, py - 4, 2, 1);
    if (moonHeld.up) ctx.fillRect(px, py + 7, 1, 2);
    if (moonHeld.down) ctx.fillRect(px, py - 8, 1, 2);
    const speed = Math.hypot(vx, vy);
    ctx.font = '6px "Press Start 2P", monospace';
    ctx.fillStyle = speed < SAFE ? '#3ddc84' : '#ff6b6b'; ctx.fillText('SPEED ' + speed.toFixed(1), 6, 20);
    ctx.fillStyle = lined ? '#3ddc84' : '#ff6b6b'; ctx.fillText(lined ? 'LINED UP' : 'LINE UP!', 6, 30);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 100); ctx.textAlign = 'left';
    timerEl.textContent = 'TIME ' + Math.max(0, Math.ceil(left));
    qualityEl.textContent = 'BUMPS ' + bumps + '/3';
  }
  return { start, update, draw };
})();
