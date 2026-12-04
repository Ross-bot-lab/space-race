// mars.js: THE MISSION TO MARS - the end of the race!
// Research (Lab, new row): NUCLEAR ENGINE, MARS SHIP, MARS LANDER, MARS BASE KIT.
// Then LAUNCH > MARS MISSION with a crew of 3. At least one of them must have
// done a LONG STAY on the space station.
// The mission:
//   1. Launch (Fuel Mix liftoff, then fly to orbit)
//   2. THE JOURNEY: four problems on the way, each a quick mini game:
//      a broken part (Wire the Brain), a sick astronaut (Heartbeat Check-up),
//      a SOLAR STORM (dodge it) and the GREENHOUSE (keep the plants watered)
//   3. MARS LANDING: open the parachute in the thin air, then fire the rockets
//      to land on the pad while the dust storm blows you about
//   4. MARS BASE: place the big bubble domes (habitat, greenhouse), the solar
//      panels and the rover garage
//   5. MARS ROVER: drive about collecting rock samples, and plant your flag
//   6. Fly home and splash down. Then YOU WIN, with your final score!

const MARS_RESEARCH = ['nuclear', 'marsship', 'marslander', 'basekit'];
function marsUnlocked() { return MARS_RESEARCH.every((k) => game.research.done[k]); }
function marsNeeds() {
  const missing = MARS_RESEARCH.filter((k) => !game.research.done[k]).map((k) => RESEARCH[k].name);
  return missing.length ? 'the ' + missing.join(', ') + ' (Research Lab)' : '';
}

// The red planet's colours
const MARS = { sky: '#d9905a', skyTop: '#7a3a2a', ground: '#b5532e', light: '#e07a4a', dark: '#7a2e1a' };

// ---------- Picking the crew of 3 ----------
function chooseMarsCrew() {
  const ready = game.crew.filter(crewReadyToFly);
  const picked = [];
  const render = () => {
    const ok = picked.length === 3 && picked.some((c) => c.longStay);
    showDialog('PICK YOUR MARS CREW',
      '<p>Pick <span class="gold">3</span> trained, fed and healthy crew members.</p>' +
      '<p class="sky">At least one must have done a LONG STAY on the space station (&#127968;).</p>' +
      (ready.length < 3 ? '<p class="red">You need 3 people ready to fly! Train more crew with ASTRONAUT TRAINING.</p>' : '') +
      (!ready.some((c) => c.longStay) ? '<p class="red">Nobody has done a long stay yet. Send someone to the Space Station first!</p>' : '') +
      `<p>Picked: <span class="gold">${picked.map((c) => c.name).join(', ') || 'nobody yet'}</span></p>`,
      ready.map((c) => ({
        label: (picked.includes(c) ? '&#10003; ' : '') + c.name.replace('DR ', '').split(' ')[0] + ' ' + starText(crewSkill(c)) + (c.longStay ? ' &#127968;' : ''),
        disabled: !picked.includes(c) && picked.length >= 3,
        onClick: () => { const i = picked.indexOf(c); if (i >= 0) picked.splice(i, 1); else picked.push(c); render(); },
      })).concat([
        { label: '&#128640; GO TO MARS!', disabled: !ok, onClick: () => { hideDialog(); marsMission(picked); } },
        { label: 'CANCEL', onClick: hideDialog },
      ]));
  };
  render();
}

// ---------- The mission ----------
let mars = null;      // the mission in progress: crew, scores, journey problems

function marsMission(crew) {
  game.ap -= 1;
  renderTopBar();
  const leader = crew.slice().sort((a, b) => crewSkill(b) - crewSkill(a))[0];
  mars = { crew, leader, scores: {}, problems: ['part', 'sick', 'storm', 'green'].sort(() => Math.random() - 0.5), step: 0, landTries: 0 };
  setMode('flight');
  Launch.countdown(() => {
    setMode('fuelmix');
    FuelMix.start({
      title: 'MARS SHIP LIFTOFF: FUEL MIX',
      onFinish: (liftoff) => {
        setMode('flight');
        Launch.start({
          liftoff, country: game.countryKey,
          fuelBonus: ((game.parts.engine.mk || 1) - 1) * 10,
          guidance: game.parts.guidance.quality + ((game.parts.guidance.mk || 1) - 1) * 15,
          tank: game.parts.tank.quality + ((game.parts.tank.mk || 1) - 1) * 15,
          onFinish: (outcome, stats) => {
            if (outcome !== 'orbit') { const c = mars.leader; mars = null; crewLaunchResult(outcome, stats, c); return; }
            setMode('journey');
            nextJourneyStep();
          },
        });
      },
    });
  });
}

const PROBLEMS = {
  part: { day: 'BROKEN PART!', text: 'A computer on the ship has broken! Rewire it before the ship drifts off course.' },
  sick: { day: 'SICK ASTRONAUT!', text: 'is feeling poorly. The doctor on Earth talks them through a check-up by radio.' },
  storm: { day: 'SOLAR STORM!', text: 'A huge storm of energy is blasting out of the Sun! Steer the ship through the gaps.' },
  green: { day: 'GREENHOUSE TIME!', text: 'The crew must grow their own food on the way. Keep every plant watered!' },
};

function nextJourneyStep() {
  setMode('journey');
  if (mars.step >= mars.problems.length) {
    showDialog('MARS AHEAD!',
      '<p class="gold">After six long months, the red planet fills the window!</p>' +
      `<p>Journey score: ${journeyScore()}%</p>` +
      '<p class="sky">Time to land. Remember: parachute first, then the rockets!</p>',
      [{ label: 'START THE LANDING', onClick: marsLanding }]);
    return;
  }
  const key = mars.problems[mars.step];
  const p = PROBLEMS[key];
  const day = 30 + mars.step * 40 + Math.floor(Math.random() * 20);
  const sick = mars.crew[Math.floor(Math.random() * mars.crew.length)];
  mars.sick = sick;
  showDialog(`DAY ${day}: ${p.day}`,
    `<p class="gold">${key === 'sick' ? sick.name + ' ' + p.text : p.text}</p>` +
    `<p class="sky">Problem ${mars.step + 1} of ${mars.problems.length} on the way to Mars.</p>`,
    [{ label: "LET'S FIX IT", onClick: () => startProblem(key) }]);
}

function startProblem(key) {
  const done = (score) => { mars.scores[key] = score; mars.step += 1; problemResult(key, score); };
  if (key === 'part') {
    setMode('wire');
    WireBrain.start({
      title: 'FIX THE BROKEN COMPUTER',
      hudTitle: 'MARS SHIP: FIX THE COMPUTER',
      intro: '<p class="gold">Rewire the ship\'s computer to get back on course!</p>',
      skill: Math.max(...mars.crew.map((c) => skillOf(c, 'building')), 2),
      onFinish: (score, solved) => done(solved ? Math.max(score, 50) : Math.round(score / 2)),
    });
  } else if (key === 'sick') {
    setMode('checkup');
    Checkup.start({ patient: mars.sick, doctor: crewMember('doctor'), onFinish: done });
  } else if (key === 'storm') {
    setMode('storm');
    SolarStorm.start({ skill: crewSkill(mars.leader), onFinish: done });
  } else {
    setMode('greenhouse');
    Greenhouse.start({ onFinish: done });
  }
}

function problemResult(key, score) {
  setMode('journey');
  let html = `<p>Score: <span class="gold">${score}%</span></p>`;
  if (score >= 60) html += '<p class="green">Problem solved! The crew cheer.</p>';
  else {
    html += '<p class="red">It was a rough few days. The crew are tired and a bit glum.</p>';
    for (const c of mars.crew) c.mood = Math.max(0, c.mood - 10);
  }
  if (key === 'sick') html += score >= 50 ? `<p class="green">${mars.sick.name} feels much better!</p>` : `<p class="sky">${mars.sick.name} rests in bed for a few days and slowly gets better.</p>`;
  if (key === 'green') html += score >= 60 ? '<p class="green">&#129388; Fresh salad for dinner! Everyone feels great.</p>' : '<p class="sky">Some plants wilted, so it\'s space food from packets again.</p>';
  showDialog('PROBLEM ' + mars.step + ' DONE', html, [{ label: 'KEEP FLYING', onClick: nextJourneyStep }]);
}
function journeyScore() {
  const v = Object.values(mars.scores);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
}

function marsLanding() {
  setMode('marsland');
  MarsLand.start({
    person: mars.leader, skill: crewSkill(mars.leader), second: mars.landTries > 0,
    onFinish: (score, landed) => {
      mars.landTries += 1;
      if (landed) { mars.scores.land = score; marsBase(); return; }
      if (mars.landTries < 2) {
        setMode('journey');
        showDialog('ABORT! BACK TO ORBIT!',
          '<p class="red">Too fast or too rocky! The lander fires its engines and climbs back up.</p>' +
          '<p class="sky">There is just enough fuel for ONE more try.</p>',
          [{ label: 'TRY AGAIN', onClick: marsLanding }]);
        return;
      }
      marsGoHome();
    },
  });
}

function marsGoHome() {
  const cost = 500;
  game.budget = Math.max(0, game.budget - cost);
  logEvent('A Mars mission could not land, and the crew flew safely home.');
  mars = null;
  setMode('base');
  renderTopBar();
  showDialog('MISSION ABORTED',
    '<p class="gold">The crew could not land safely, so they flew the long way home.</p>' +
    '<p class="green">Everyone splashed down safe and sound.</p>' +
    `<p class="red">The mission cost ${game.me.money(cost)}.</p>` +
    '<p class="sky">Mars will still be there. Try again another time!</p>',
    [{ label: 'OK', onClick: hideDialog }]);
}

function marsBase() {
  setMode('marsbase');
  MarsBase.start({
    onFinish: (score, layout) => {
      mars.scores.base = score; mars.layout = layout;
      game.marsLayout = layout;               // remembered for the ending picture
      setMode('rover');
      MarsRover.start({
        person: mars.crew[1] || mars.leader, skill: Math.max(...mars.crew.map((c) => skillOf(c, 'driving')), 2),
        onFinish: (rover, samples) => {
          mars.scores.rover = rover; mars.samples = samples;
          setMode('landing');
          Landing.start({ country: game.countryKey, animal: mars.leader, onFinish: (splash) => { mars.scores.splash = splash; marsWin(); } });
        },
      });
    },
  });
}

// ---------- YOU WIN! ----------
function finalScore() {
  ensureRival();
  const firsts = FIRSTS.filter((f) => game.firsts[f.key] === 'me').length;
  const friends = Object.values(game.allies).filter((a) => a.friendship >= 60).length;
  const year = 1957 + Math.floor(game.turn / 4);
  const missionAvg = Math.round(Object.values(mars.scores).reduce((a, b) => a + b, 0) / Object.values(mars.scores).length);
  const parts = [
    ['World Firsts', firsts, firsts * 1000],
    ['Mission score', missionAvg + '%', missionAvg * 20],
    ['Good friends', friends, friends * 300],
    ['Money left', game.me.money(game.budget), Math.round(game.budget / 10)],
    ['Speed bonus (reached Mars in ' + year + ')', '', Math.max(0, (2000 - year) * 100)],
  ];
  return { parts, total: parts.reduce((a, p) => a + p[2], 0) };
}

function marsWin() {
  setMode('base');
  const first = !game.done.mars;
  game.done.mars = true;
  game.progress = 100;
  for (const c of mars.crew) { c.flights = (c.flights || 0) + 1; c.mood = 100; c.marsWalker = true; }
  const levelUps = mars.crew.map((c) => practise(c, 'flying', 90)).join('');
  for (const ally of Object.values(game.allies)) changeFriendship(ally, 15);
  game.budget += 2000;
  logEvent(`${mars.crew.map((c) => c.name).join(', ')} landed on Mars, built a base and came home!`);
  const firstNote = claimFirst('mars');
  const score = finalScore();
  game.finalScore = score.total;
  renderTopBar();
  const names = mars.crew.map((c) => c.name.replace('DR ', '')).join(', ');
  const crew = mars;
  mars = null;
  showDialog(first ? 'MISSION TO MARS COMPLETE!' : 'ANOTHER MARS MISSION!',
    '<div class="newspaper">' +
      `<p>"${game.me.name} REACHES MARS!"</p><p>"${names}: HOME SAFE!"</p><p>"A NEW WORLD FOR HUMANKIND!"</p></div>` +
    `<p class="gold">The crew built a base of big bubble domes, collected ${crew.samples} rock sample${crew.samples === 1 ? '' : 's'} and came home safely.</p>` +
    '<p class="green">The whole world is cheering! +' + game.me.money(2000) + '</p>' +
    firstNote + levelUps +
    (first ? '<p class="gold">FINAL SCORE</p>' + score.parts.map((p) => `<div class="firstRow"><span>${p[0]}${p[1] !== '' ? ': ' + p[1] : ''}</span><span class="gold">${p[2]}</span></div>`).join('') +
      `<div class="firstRow"><span class="gold">TOTAL</span><span class="gold">${score.total}</span></div>` +
      '<p class="sky">You won the Space Race! You can keep playing, or start a new game to beat your score.</p>' : ''),
    first && game.players !== 2
      ? [{ label: 'KEEP PLAYING', onClick: hideDialog }, { label: 'NEW GAME', onClick: () => { clearSave(); duo = null; showCountryPicker(); } }]
      : [{ label: 'HOORAY!', onClick: hideDialog }]);
}

// ---------- The journey picture: the ship crossing space ----------
function drawJourney() {
  const t = performance.now() / 1000;
  drawMoonStars(t * 4);
  const k = mars ? Math.min(1, (mars.step + 0.5) / 5) : 0.5;
  // Earth on the left, Mars on the right
  ctx.fillStyle = '#2a5a9e'; ctx.fillRect(4, 50, 14, 14); ctx.fillStyle = '#3a8a4a'; ctx.fillRect(7, 53, 5, 4);
  ctx.fillStyle = MARS.ground; ctx.fillRect(140, 48, 16, 16); ctx.fillStyle = MARS.dark; ctx.fillRect(144, 52, 4, 3); ctx.fillRect(150, 58, 3, 2);
  // the path
  ctx.fillStyle = '#5a4a8a';
  for (let x = 20; x < 138; x += 4) ctx.fillRect(x, 57 - Math.round(Math.sin((x - 20) / 118 * Math.PI) * 20), 2, 1);
  const sx = 20 + k * 118, sy = 57 - Math.round(Math.sin(k * Math.PI) * 20);
  ctx.fillStyle = '#e8e6ff'; ctx.fillRect(Math.round(sx) - 5, sy - 2, 10, 4);
  ctx.fillStyle = game.me.color; ctx.fillRect(Math.round(sx) - 2, sy - 2, 3, 4);
  ctx.fillStyle = Math.floor(t * 8) % 2 ? '#9be7ff' : '#4da3ff'; ctx.fillRect(Math.round(sx) - 8, sy - 1, 3, 2);
  ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.fillText('ON THE WAY TO MARS', 80, 100);
  ctx.textAlign = 'left';
}

// ---------- Mini game: SOLAR STORM ----------
const SolarStorm = (function () {
  const TIME = 20;
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, y = 60, waves = [], hits = 0, left = 0, spawn = 0, endTimer = 0, message = '', flash = 0;
  function start(opts) {
    options = opts; running = false;
    showDialog('SOLAR STORM!',
      '<p class="gold">Waves of energy are blasting out of the Sun!</p>' +
      howToPlay([
        'Steer up and down with the <b>arrow keys</b>, <b>W</b> and <b>S</b>, or the buttons.',
        'Each wave has a <span class="green">gap</span>. Fly through the gap!',
        'Every wave that hits you makes the crew a bit poorly.',
      ], (c) => {
        c.fillStyle = '#ffd166'; c.fillRect(0, 0, 8, 24);
        c.fillStyle = '#ff8c42'; c.fillRect(30, 0, 3, 9); c.fillRect(30, 16, 3, 8);
        c.fillStyle = '#e8e6ff'; c.fillRect(48, 11, 8, 3);
      }),
      [{ label: 'HOLD ON TIGHT', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'SOLAR STORM';
    y = 60; waves = []; hits = 0; left = TIME; spawn = 0.8; endTimer = 0; flash = 0; message = 'FLY THROUGH THE GAPS!';
    clearMoonKeys(); running = true;
  }
  function update(dt) {
    if (!running) return;
    if (flash > 0) flash -= dt;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(Math.max(0, 100 - hits * 15)); } return; }
    left -= dt;
    y += ((moonHeld.down ? 1 : 0) - (moonHeld.up ? 1 : 0)) * (45 + (options.skill || 3) * 5) * dt;
    y = Math.max(14, Math.min(106, y));
    spawn -= dt;
    if (spawn <= 0 && left > 2) { spawn = 1.6; waves.push({ x: W + 4, gap: 24 + Math.random() * 72, size: 26 }); }
    for (const w of waves) {
      w.x -= 55 * dt;
      if (!w.passed && w.x < 24 && w.x > 14) {
        w.passed = true;
        if (Math.abs(y - w.gap) > w.size / 2 - 3) { hits += 1; flash = 0.25; message = 'OUCH! HIT BY THE STORM'; }
        else message = 'THROUGH THE GAP!';
      }
    }
    waves = waves.filter((w) => w.x > -6);
    if (left <= 0) { endTimer = 1.2; message = hits ? `THE STORM IS OVER! ${hits} HIT${hits === 1 ? '' : 'S'}` : 'NOT A SCRATCH!'; }
  }
  function draw() {
    const t = performance.now() / 1000;
    drawMoonStars(t * 20);
    ctx.fillStyle = 'rgba(255,209,102,0.25)'; ctx.fillRect(0, 0, 16, H);
    for (const w of waves) {
      const x = Math.round(w.x);
      ctx.fillStyle = Math.floor(t * 10) % 2 ? '#ff8c42' : '#ffd166';
      ctx.fillRect(x, 10, 3, Math.max(0, w.gap - w.size / 2 - 10));
      ctx.fillRect(x, w.gap + w.size / 2, 3, H - 10 - (w.gap + w.size / 2));
    }
    const sy = Math.round(y);
    drawShipSide(12, sy);
    if (flash > 0) { ctx.fillStyle = 'rgba(255,209,102,0.4)'; ctx.fillRect(0, 0, W, H); }
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 112); ctx.textAlign = 'left';
    timerEl.textContent = 'STORM ' + Math.max(0, Math.ceil(left));
    qualityEl.textContent = 'HITS ' + hits;
  }
  return { start, update, draw };
})();

// ---------- Mini game: GREENHOUSE ----------
// Four plants slowly dry out. Water them (keys 1-4, click, or the buttons)
// before they wilt, but don't drown them!
const Greenhouse = (function () {
  const TIME = 25;
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  const NAMES = ['LETTUCE', 'TOMATO', 'POTATO', 'BEANS'];
  let options = {}, running = false, water = [], rate = [], left = 0, healthy = 0, total = 0, endTimer = 0, message = '', splash = [];
  function pour(i) {
    if (!running || endTimer > 0) return;
    water[i] += 35; splash[i] = 0.3;
    if (water[i] > 100) { water[i] = 100; message = NAMES[i] + ': TOO MUCH WATER!'; }
    else message = 'WATERED THE ' + NAMES[i];
  }
  document.addEventListener('keydown', (e) => { if (running && ['1', '2', '3', '4'].includes(e.key)) pour(Number(e.key) - 1); });
  document.querySelectorAll('#greenControls button').forEach((b, i) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); pour(i); }));
  canvas.addEventListener('pointerdown', (e) => {
    if (!running || mode !== 'greenhouse') return;
    const r = canvas.getBoundingClientRect();
    pour(Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4))));
  });
  function start(opts) {
    options = opts; running = false;
    showDialog('THE SPACE GREENHOUSE',
      '<p class="gold">The crew grow their own food on the way to Mars!</p>' +
      howToPlay([
        'Each plant has a water meter that slowly goes down.',
        'Press <b>1</b>, <b>2</b>, <b>3</b> or <b>4</b>, click a plant, or press its button to water it.',
        'Keep every meter in the <span class="green">green</span>. Too dry and it wilts. Too much and it drowns!',
      ], (c) => {
        for (let i = 0; i < 4; i++) { c.fillStyle = '#7a5230'; c.fillRect(4 + i * 15, 18, 8, 5); c.fillStyle = '#3ddc84'; c.fillRect(7 + i * 15, 8 + (i % 2) * 3, 2, 10); }
      }),
      [{ label: 'START', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'SPACE GREENHOUSE';
    water = [60, 55, 65, 50]; rate = [7, 9, 6, 8].map((r) => r + Math.random() * 4);
    splash = [0, 0, 0, 0]; left = TIME; healthy = 0; total = 0; endTimer = 0; message = 'KEEP THEM ALL GREEN!';
    running = true;
  }
  const good = (w) => w >= 30 && w <= 85;
  function update(dt) {
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(Math.round(healthy / total * 100)); } return; }
    left -= dt;
    for (let i = 0; i < 4; i++) {
      water[i] = Math.max(0, water[i] - rate[i] * dt);
      if (splash[i] > 0) splash[i] -= dt;
      total += dt; if (good(water[i])) healthy += dt;
    }
    if (left <= 0) { endTimer = 1.2; message = 'HARVEST TIME!'; }
  }
  function draw() {
    const t = performance.now() / 1000;
    ctx.fillStyle = '#16301f'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1f4a2e'; for (let x = 0; x < W; x += 20) ctx.fillRect(x, 0, 1, 90);
    ctx.fillStyle = '#e8e6ff'; ctx.fillRect(0, 90, W, 2);
    for (let i = 0; i < 4; i++) {
      const cx = 20 + i * 40, w = water[i];
      // the pot and the plant (it droops when dry, goes pale when drowned)
      ctx.fillStyle = '#7a5230'; ctx.fillRect(cx - 7, 76, 14, 12);
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(cx - 8, 75, 16, 2);
      const h = w < 15 ? 8 : w < 30 ? 14 : 22;
      ctx.fillStyle = w > 85 ? '#9ac9a0' : w < 30 ? '#8a9a40' : '#3ddc84';
      ctx.fillRect(cx, 75 - h, 2, h);
      const sway = Math.round(Math.sin(t * 2 + i));
      ctx.fillRect(cx - 4 + sway, 75 - h + 4, 4, 2); ctx.fillRect(cx + 2 + sway, 75 - h + 8, 4, 2);
      if (i === 1 && h > 14) { ctx.fillStyle = '#ff4d5e'; ctx.fillRect(cx + 4, 75 - h + 10, 2, 2); }
      if (splash[i] > 0) { ctx.fillStyle = '#4da3ff'; for (let d = 0; d < 4; d++) ctx.fillRect(cx - 3 + d * 2, 50 + Math.round((0.3 - splash[i]) * 60) + d, 1, 2); }
      // the water meter
      ctx.fillStyle = '#0b0f1a'; ctx.fillRect(cx - 9, 20, 4, 40);
      ctx.fillStyle = '#1f8a50'; ctx.fillRect(cx - 9, 20 + 40 - 34, 4, 22);
      ctx.fillStyle = good(w) ? '#4da3ff' : '#ff6b6b'; ctx.fillRect(cx - 8, 20 + 40 - Math.round(w * 0.4), 2, Math.round(w * 0.4));
      ctx.font = '6px "Press Start 2P", monospace'; ctx.fillStyle = '#ffffff'; ctx.fillText(String(i + 1), cx - 2, 100);
    }
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 112); ctx.textAlign = 'left';
    timerEl.textContent = 'TIME ' + Math.max(0, Math.ceil(left));
    qualityEl.textContent = '';
  }
  return { start, update, draw };
})();

// ---------- Mini game: MARS LANDING ----------
// Like the Moon, but harder: the thin air means a parachute first (press DOWN
// when the height is in the green band), then rockets, and a dust storm
// keeps pushing you sideways.
const MarsLand = (function () {
  const GRAVITY = 9, THRUST = 18, SIDE = 10, SAFE_SPEED = 9;
  const CHUTE_TOP = 30, CHUTE_BOTTOM = 52;
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, x = 0, y = 0, vx = 0, vy = 0, fuel = 0, fuelMax = 0, ground = [], pad = 0, chute = 'closed', wind = 0, windTimer = 0, endTimer = 0, message = '', result = null;
  function start(opts) {
    options = opts; running = false;
    showDialog(opts.second ? 'MARS LANDING: LAST TRY!' : 'MARS LANDING',
      `<p class="gold">${opts.person.name} takes the controls. Down to the red planet!</p>` +
      howToPlay([
        'Mars has thin air. Press <b>DOWN</b> (or S, or the &#9660; button) to open the <span class="gold">parachute</span> when the height is in the <span class="green">green band</span>.',
        'Then hold <b>UP</b> to fire the rockets and slow down even more.',
        'The <span class="red">dust storm</span> pushes you sideways. Steer left and right to the flashing pad.',
        'Touch down slowly (speed in green) on the pad!',
      ], (c) => {
        c.fillStyle = MARS.ground; c.fillRect(0, 20, 64, 4);
        c.fillStyle = '#3ddc84'; c.fillRect(40, 19, 12, 1);
        c.fillStyle = '#ffffff'; c.fillRect(26, 2, 12, 4);
        c.fillStyle = '#c9cde0'; c.fillRect(29, 9, 6, 4);
      }),
      [{ label: 'START THE LANDING', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'MARS LANDING';
    pad = 30 + Math.floor(Math.random() * 90);
    ground = [];
    let h = 98;
    for (let i = 0; i < W; i++) {
      if (i >= pad && i < pad + 22) { ground.push(100); continue; }
      h += (Math.random() - 0.5) * 7; h = Math.max(84, Math.min(106, h));
      ground.push(Math.round(h));
    }
    x = 30 + Math.random() * 100; y = 8; vx = 0; vy = 16; chute = 'closed'; wind = 0; windTimer = 0;
    fuelMax = 8 + (options.skill || 3) * 1.2; fuel = fuelMax;
    endTimer = 0; result = null; message = 'CHUTE IN THE GREEN!';
    clearMoonKeys(); running = true;
  }
  function onPad() { return x - 5 >= pad && x + 5 <= pad + 22; }
  function update(dt) {
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(result.score, result.landed); } return; }
    if (chute === 'closed' && moonHeld.down) {
      chute = 'open';
      if (y >= CHUTE_TOP && y <= CHUTE_BOTTOM) message = 'PERFECT CHUTE!';
      else message = y < CHUTE_TOP ? 'TOO EARLY! WINDY!' : 'LATE! USE ROCKETS!';
      if (y < CHUTE_TOP) wind *= 1.5;
      if (y > CHUTE_BOTTOM) vy = Math.min(vy, 16);
    }
    // the dust storm changes direction now and then
    windTimer -= dt;
    if (windTimer <= 0) { windTimer = 1.5 + Math.random() * 1.5; wind = (Math.random() - 0.5) * (chute === 'open' ? 12 : 4); }
    vx += wind * dt;
    vy += GRAVITY * dt;
    if (chute === 'open' && vy > 11) vy = Math.max(11, vy - 30 * dt);    // the chute slows you, but not enough
    if (fuel > 0 && moonHeld.up) { vy -= THRUST * dt; fuel -= dt; }
    if (fuel > 0 && moonHeld.left) { vx -= SIDE * dt; fuel -= dt * 0.4; }
    if (fuel > 0 && moonHeld.right) { vx += SIDE * dt; fuel -= dt * 0.4; }
    fuel = Math.max(0, fuel);
    x += vx * dt; y += vy * dt;
    if (x < 6) { x = 6; vx = 0; } if (x > W - 6) { x = W - 6; vx = 0; }
    if (y < 6) { y = 6; vy = Math.max(0, vy); }
    const g = Math.min(ground[Math.floor(x - 5)], ground[Math.floor(x)], ground[Math.min(W - 1, Math.floor(x + 5))]);
    if (y + 2 >= g) {
      y = g - 2;
      const speed = Math.hypot(vx, vy);
      if (onPad() && speed < SAFE_SPEED) {
        result = { landed: true, score: Math.round(Math.min(100, 50 + (SAFE_SPEED - speed) / SAFE_SPEED * 30 + fuel / fuelMax * 20)) };
        message = 'TOUCHDOWN ON MARS!';
      } else {
        result = { landed: false, score: 0 };
        message = !onPad() ? 'TOO ROCKY! ABORT!' : 'TOO FAST! ABORT!';
      }
      vx = 0; vy = 0; endTimer = 1.8;
    }
  }
  function draw() {
    const t = performance.now() / 1000;
    // the butterscotch Mars sky
    for (let yy = 0; yy < H; yy += 4) { ctx.fillStyle = yy < 40 ? MARS.skyTop : MARS.sky; ctx.fillRect(0, yy, W, 4); }
    // dust blowing in the wind
    ctx.fillStyle = 'rgba(255,200,150,0.5)';
    for (let i = 0; i < 20; i++) ctx.fillRect(Math.floor((i * 37 + t * (20 + wind * 8)) % W + W) % W, (i * 23) % 90, 2, 1);
    // the green chute band on the left
    ctx.fillStyle = chute === 'closed' ? '#3ddc84' : '#1f8a50';
    ctx.fillRect(2, CHUTE_TOP, 2, CHUTE_BOTTOM - CHUTE_TOP);
    for (let i = 0; i < W; i++) {
      ctx.fillStyle = MARS.ground; ctx.fillRect(i, ground[i], 1, H - ground[i]);
      ctx.fillStyle = MARS.light; ctx.fillRect(i, ground[i], 1, 1);
    }
    ctx.fillStyle = Math.floor(t * 3) % 2 ? '#3ddc84' : '#1f8a50';
    ctx.fillRect(pad, 100, 22, 1); ctx.fillRect(pad, 98, 1, 2); ctx.fillRect(pad + 21, 98, 1, 2);
    if (chute === 'open' && endTimer <= 0) {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 7, Math.round(y) - 22, 14, 4);
      ctx.fillStyle = '#ff4d5e'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 22, 4, 4);
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(Math.round(x) - 6, Math.round(y) - 18, 1, 9); ctx.fillRect(Math.round(x) + 5, Math.round(y) - 18, 1, 9);
    }
    drawLander(x, y, running && endTimer <= 0 && fuel > 0 && moonHeld.up);
    const speed = Math.hypot(vx, vy);
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(8, 6, 50, 5);
    ctx.fillStyle = fuel / fuelMax > 0.25 ? '#ffd166' : '#ff6b6b'; ctx.fillRect(9, 7, Math.round(48 * fuel / fuelMax), 3);
    ctx.font = '6px "Press Start 2P", monospace';
    ctx.fillStyle = speed < SAFE_SPEED ? '#3ddc84' : '#ffffff'; ctx.fillText('SPEED ' + Math.round(speed), 8, 20);
    ctx.fillStyle = '#ffffff'; ctx.fillText(wind > 1 ? 'WIND >>' : wind < -1 ? '<< WIND' : 'CALM', 110, 20);
    ctx.textAlign = 'center'; ctx.fillText(message, 80, 74); ctx.textAlign = 'left';
    timerEl.textContent = 'FUEL ' + Math.ceil(fuel / fuelMax * 100) + '%';
    qualityEl.textContent = chute === 'open' ? 'CHUTE OPEN' : 'CHUTE: PRESS DOWN';
  }
  return { start, update, draw };
})();

// ---------- Mini game: BUILD THE MARS BASE ----------
// Place four pieces on the ground. Click a square to put the next piece there.
// Rocky squares can't be used. Solar panels work best in the sun (not in the
// cliff's shadow), and the greenhouse dome should be next to the habitat dome.
const MarsBase = (function () {
  const COLS = 6, ROWS = 3, TILE = 22, LEFT = 14, TOP = 40;
  const PIECES = [
    { key: 'habitat', name: 'HABITAT DOME', tip: 'ANY FLAT SQUARE' },
    { key: 'greenhouse', name: 'GREENHOUSE DOME', tip: 'NEXT TO THE HABITAT' },
    { key: 'solar', name: 'SOLAR PANELS', tip: 'IN THE SUN, NOT SHADOW' },
    { key: 'garage', name: 'ROVER GARAGE', tip: 'ON THE BOTTOM ROW' },
  ];
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, grid = [], step = 0, placed = {}, points = 0, message = '', endTimer = 0;

  canvas.addEventListener('pointerdown', (e) => {
    if (!running || mode !== 'marsbase' || endTimer > 0) return;
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H;
    const col = Math.floor((px - LEFT) / TILE), row = Math.floor((py - TOP) / TILE);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
    place(col, row);
  });
  function place(col, row) {
    const cell = grid[row][col];
    if (cell.rock) { message = 'TOO ROCKY THERE!'; return; }
    if (cell.piece) { message = 'SOMETHING IS ALREADY THERE!'; return; }
    const p = PIECES[step];
    cell.piece = p.key; placed[p.key] = { col, row };
    let good = true;
    if (p.key === 'greenhouse') { const h = placed.habitat; good = Math.abs(h.col - col) + Math.abs(h.row - row) === 1; }
    if (p.key === 'solar') good = col >= 2;
    if (p.key === 'garage') good = row === ROWS - 1;
    points += good ? 25 : 10;
    message = good ? 'PERFECT SPOT!' : 'OK, BUT NOT THE BEST';
    step += 1;
    if (step >= PIECES.length) { message = 'THE MARS BASE IS BUILT!'; endTimer = 2.2; }
  }
  function start(opts) {
    options = opts; running = false;
    showDialog('BUILD THE MARS BASE',
      '<p class="gold">You landed! Now build your base: big bubble domes on the red planet.</p>' +
      howToPlay([
        'Click a square on the ground to put the next piece there.',
        'Grey rocky squares can\'t be used.',
        'Read the tip for each piece: good spots score more! Solar panels need sun, so not in the cliff\'s shadow on the left.',
      ], (c) => {
        c.fillStyle = MARS.ground; c.fillRect(0, 14, 64, 10);
        c.fillStyle = 'rgba(200,240,255,0.6)'; c.fillRect(10, 4, 14, 10);
        c.fillStyle = '#3ddc84'; c.fillRect(30, 8, 10, 6);
        c.fillStyle = '#2a3f9e'; c.fillRect(46, 8, 10, 4);
      }),
      [{ label: 'START BUILDING', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'BUILD THE MARS BASE';
    grid = [];
    for (let r = 0; r < ROWS; r++) { const row = []; for (let c = 0; c < COLS; c++) row.push({ rock: false, piece: null }); grid.push(row); }
    // a few rocks, never blocking the middle too much
    for (const [c, r] of [[1, 0], [4, 1], [0, 2], [5, 0]].sort(() => Math.random() - 0.5).slice(0, 3)) grid[r][c].rock = true;
    step = 0; placed = {}; points = 0; endTimer = 0; message = 'PLACE THE ' + PIECES[0].name;
    running = true;
  }
  function update(dt) {
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(points, placed); } }
  }
  function draw() {
    const t = performance.now() / 1000;
    for (let yy = 0; yy < H; yy += 4) { ctx.fillStyle = yy < 20 ? MARS.skyTop : MARS.sky; ctx.fillRect(0, yy, W, 4); }
    // the cliff and its shadow on the left
    ctx.fillStyle = MARS.dark; ctx.fillRect(0, 18, 10, 90);
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = LEFT + c * TILE, y = TOP + r * TILE, cell = grid[r][c];
        ctx.fillStyle = (r + c) % 2 ? MARS.ground : '#a84a28'; ctx.fillRect(x, y, TILE, TILE);
        if (c < 2) { ctx.fillStyle = 'rgba(40,10,0,0.35)'; ctx.fillRect(x, y, TILE, TILE); }
        if (cell.rock) { ctx.fillStyle = '#6a5a5a'; ctx.fillRect(x + 4, y + 8, 14, 10); ctx.fillStyle = '#8a7a7a'; ctx.fillRect(x + 6, y + 6, 8, 4); }
        if (cell.piece) drawPiece(cell.piece, x, y, t);
      }
    }
    ctx.font = '6px "Press Start 2P", monospace';
    if (step < PIECES.length) {
      ctx.fillStyle = '#ffffff'; ctx.fillText('NEXT: ' + PIECES[step].name, 6, 12);
      ctx.fillStyle = '#ffd166'; ctx.fillText('TIP: ' + PIECES[step].tip, 6, 22);
    }
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 112); ctx.textAlign = 'left';
    timerEl.textContent = `PIECE ${Math.min(step + 1, 4)}/4`;
    qualityEl.textContent = '';
  }
  return { start, update, draw };
})();

// A piece of the Mars base (used in the building game and the ending)
function drawPiece(key, x, y, t) {
  if (key === 'habitat' || key === 'greenhouse') {
    // a big see-through bubble dome
    ctx.fillStyle = key === 'habitat' ? '#c9cde0' : '#7a5230'; ctx.fillRect(x + 2, y + 17, 18, 3);
    if (key === 'greenhouse') { ctx.fillStyle = '#3ddc84'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 + i * 4, y + 11 + (i % 2) * 2, 2, 6); }
    else { ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 6, y + 11, 3, 3); ctx.fillRect(x + 13, y + 11, 3, 3); ctx.fillStyle = '#e8e6ff'; ctx.fillRect(x + 8, y + 9, 6, 8); }
    ctx.fillStyle = 'rgba(200,240,255,0.35)';
    for (let r = 0; r < 9; r++) { const w = Math.round(Math.sqrt(81 - r * r) * 2); ctx.fillRect(x + 11 - w / 2, y + 16 - r, w, 1); }
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x + 6, y + 9, 2, 1); ctx.fillRect(x + 5, y + 10, 1, 2);
  } else if (key === 'solar') {
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(x + 10, y + 12, 2, 8);
    ctx.fillStyle = '#2a3f9e'; ctx.fillRect(x + 2, y + 6, 18, 7);
    ctx.fillStyle = '#4da3ff'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 + i * 4, y + 6, 1, 7);
  } else if (key === 'garage') {
    ctx.fillStyle = '#e8e6ff'; ctx.fillRect(x + 2, y + 8, 18, 12);
    ctx.fillStyle = game.me.color; ctx.fillRect(x + 2, y + 8, 18, 2);
    ctx.fillStyle = '#3a4560'; ctx.fillRect(x + 6, y + 12, 10, 8);
  }
}

// ---------- Mini game: MARS ROVER ----------
// Drive the rover across the red rocks, collect the rock samples (jump the
// rover over bumps with UP), and plant the first flag on Mars at the X.
const MarsRover = (function () {
  const FLOOR = 96, SAMPLES = 6, FLAG_X = 138;
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, x = 0, y = 0, vy = 0, battery = 0, batteryMax = 0, items = [], got = 0, flag = false, endTimer = 0, message = '';
  function start(opts) {
    options = opts; running = false;
    showDialog('MARS ROVER',
      `<p class="gold">${opts.person.name} drives the rover out of the garage!</p>` +
      howToPlay([
        'Drive with <b>left</b> and <b>right</b>. Press <b>UP</b> to bounce over bumps and reach high samples.',
        `Collect the ${SAMPLES} glowing <span class="sky">rock samples</span>.`,
        'Drive to the <span class="gold">flashing X</span> and press <b>DOWN</b> to plant the first flag on Mars!',
        'Finish before the BATTERY runs out.',
      ], (c) => {
        c.fillStyle = MARS.ground; c.fillRect(0, 20, 64, 4);
        c.fillStyle = '#e8e6ff'; c.fillRect(8, 12, 12, 5); c.fillStyle = '#1a1426'; c.fillRect(8, 17, 3, 3); c.fillRect(17, 17, 3, 3);
        c.fillStyle = '#9be7ff'; c.fillRect(34, 16, 3, 2); c.fillRect(44, 8, 3, 2);
      }),
      [{ label: 'DRIVE!', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'MARS ROVER';
    x = 16; y = FLOOR; vy = 0; got = 0; flag = false; endTimer = 0;
    batteryMax = 32 + (options.skill || 3) * 3; battery = batteryMax;
    items = [];
    for (let i = 0; i < SAMPLES; i++) items.push({ x: 30 + i * 17 + Math.floor(Math.random() * 6), y: i % 2 ? FLOOR - 14 - Math.floor(Math.random() * 6) : FLOOR - 2, done: false });
    message = 'COLLECT THE ROCK SAMPLES!';
    clearMoonKeys(); running = true;
  }
  function update(dt) {
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(Math.min(100, Math.round(got / SAMPLES * 70 + (flag ? 30 : 0))), got); } return; }
    battery -= dt;
    const dir = (moonHeld.right ? 1 : 0) - (moonHeld.left ? 1 : 0);
    x = Math.max(8, Math.min(W - 8, x + dir * 30 * dt));
    if (moonHeld.up && y >= FLOOR) vy = -30;
    vy += 40 * dt; y = Math.min(FLOOR, y + vy * dt); if (y >= FLOOR) vy = 0;
    for (const s of items) if (!s.done && Math.abs(s.x - x) < 7 && Math.abs(s.y - (y - 4)) < 7) { s.done = true; got += 1; message = got < SAMPLES ? `SAMPLE! ${got}/${SAMPLES}` : 'ALL SAMPLES! NOW THE FLAG!'; }
    if (!flag && moonHeld.down && Math.abs(x - FLAG_X) < 7 && y >= FLOOR) { flag = true; message = 'THE FIRST FLAG ON MARS!'; }
    if (flag && got === SAMPLES) { endTimer = 1.5; message = 'BACK TO THE BASE!'; }
    else if (battery <= 0) { battery = 0; endTimer = 1.5; message = 'BATTERY LOW! BACK TO BASE!'; }
  }
  function draw() {
    const t = performance.now() / 1000;
    for (let yy = 0; yy < H; yy += 4) { ctx.fillStyle = yy < 30 ? MARS.skyTop : MARS.sky; ctx.fillRect(0, yy, W, 4); }
    // the base in the distance
    ctx.fillStyle = 'rgba(200,240,255,0.4)'; ctx.fillRect(96, 74, 18, 8); ctx.fillRect(98, 72, 14, 2); ctx.fillRect(118, 76, 12, 6);
    ctx.fillStyle = MARS.dark; ctx.fillRect(0, 70, 30, 30); ctx.fillRect(130, 64, 30, 36);
    ctx.fillStyle = MARS.ground; ctx.fillRect(0, FLOOR + 4, W, H - FLOOR - 4);
    ctx.fillStyle = MARS.light; ctx.fillRect(0, FLOOR + 4, W, 1);
    if (!flag) {
      if (Math.floor(t * 3) % 2) { ctx.fillStyle = '#ffd166'; ctx.fillRect(FLAG_X - 2, FLOOR + 2, 5, 1); ctx.fillRect(FLAG_X, FLOOR, 1, 5); }
    } else {
      ctx.fillStyle = '#c9cde0'; ctx.fillRect(FLAG_X, FLOOR - 14, 1, 18);
      ctx.fillStyle = game.me.color; ctx.fillRect(FLAG_X + 1, FLOOR - 14, 9, 6);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(FLAG_X + 1, FLOOR - 12, 9, 1);
    }
    for (const s of items) {
      if (s.done) continue;
      ctx.fillStyle = '#9be7ff'; ctx.fillRect(s.x - 2, s.y - 1, 4, 3);
      if (Math.floor(t * 4 + s.x) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(s.x - 1, s.y - 1, 1, 1); }
    }
    // the rover
    const rx = Math.round(x), ry = Math.round(y);
    const P = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(rx + dx, ry + dy, w, h); };
    P(-8, -11, 7, 2, '#2a3f9e'); for (let i = 0; i < 7; i += 2) P(-8 + i, -11, 1, 2, '#4da3ff');   // solar panel
    P(-5, -9, 1, 1, '#c9cde0');
    P(-8, -8, 16, 6, '#1a1426'); P(-7, -7, 14, 4, '#e8e6ff'); P(-7, -4, 14, 1, '#b8bcd0');          // body and shadow
    P(-7, -7, 14, 1, game.me.color);
    P(1, -6, 3, 2, '#4da3ff');                                                                       // camera window
    P(4, -12, 1, 5, '#c9cde0'); P(3, -13, 3, 2, '#ffd166');                                         // antenna dish
    if (Math.floor(t * 3) % 2) P(4, -14, 1, 1, '#ff6b6b');                                          // blinking light
    const roll = Math.floor(x / 2) % 2;                                                              // wheels turn as you drive
    for (const wx of [-6, 0, 5]) { P(wx, -2, 3, 3, '#1a1426'); P(wx + 1, -1 + (roll ? -1 : 0), 1, 1, '#8a8fb0'); }
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(6, 6, 50, 5);
    ctx.fillStyle = battery / batteryMax > 0.3 ? '#3ddc84' : '#ff6b6b'; ctx.fillRect(7, 7, Math.round(48 * battery / batteryMax), 3);
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 34); ctx.textAlign = 'left';
    timerEl.textContent = 'BATTERY ' + Math.max(0, Math.ceil(battery));
    qualityEl.textContent = `SAMPLES ${got}/${SAMPLES}${flag ? ' FLAG ✓' : ''}`;
  }
  return { start, update, draw };
})();
