// research.js: the RESEARCH LAB.
// A door in the main room leads into the lab. Pick a project, pay for it,
// and your scientists work on it for a few seasons. Once per project you can
// play a puzzle to speed it up. Every successful launch also takes 1 season off.
// Finished research lets the Workshop build better parts (Mk2, then Mk3),
// and at the very top of the tree is a CREWED CAPSULE.

// The research tree. "needs" must be done (or built) first.
const RESEARCH = {
  engine2:   { name: 'ENGINE MK2',    part: 'engine',   mk: 2, cost: 200, seasons: 3, needs: ['build_engine'],
               says: 'More fuel at launch, lasts longer.' },
  guidance2: { name: 'GUIDANCE MK2',  part: 'guidance', mk: 2, cost: 180, seasons: 3, needs: ['build_guidance'],
               says: 'Sharper steering, lasts longer.' },
  tank2:     { name: 'FUEL TANK MK2', part: 'tank',     mk: 2, cost: 160, seasons: 2, needs: ['build_tank'],
               says: 'Fewer leaks, lasts longer.' },
  engine3:   { name: 'ENGINE MK3',    part: 'engine',   mk: 3, cost: 350, seasons: 4, needs: ['engine2'],
               says: 'Even more fuel at launch.' },
  guidance3: { name: 'GUIDANCE MK3',  part: 'guidance', mk: 3, cost: 320, seasons: 4, needs: ['guidance2'],
               says: 'The best steering there is.' },
  tank3:     { name: 'FUEL TANK MK3', part: 'tank',     mk: 3, cost: 300, seasons: 3, needs: ['tank2'],
               says: 'Gold foil: hardly any leaks.' },
  capsule:   { name: 'CREWED CAPSULE', cost: 500, seasons: 5, needs: ['engine3', 'guidance3', 'tank3'],
               says: 'A capsule that can carry a person into space! (An animal must fly first.)' },
  moonrocket: { name: 'MOON ROCKET', cost: 700, seasons: 5, needs: ['capsule'],
               says: 'A giant rocket strong enough to fly all the way to the Moon.' },
  lander:    { name: 'MOON LANDER', cost: 600, seasons: 4, needs: ['capsule'],
               says: 'A little spider-legged ship that lands on the Moon and takes off again.' },
  nuclear:   { name: 'NUCLEAR ENGINE', cost: 900, seasons: 6, needs: ['station'],
               says: 'A super-powerful engine for the long trip to Mars.' },
  marsship:  { name: 'MARS SHIP', cost: 1000, seasons: 6, needs: ['nuclear'],
               says: 'A big ship with beds, a gym and a greenhouse for 3 crew.' },
  marslander: { name: 'MARS LANDER', cost: 800, seasons: 5, needs: ['nuclear', 'lander'],
               says: 'Parachutes and rockets to land in the thin Mars air.' },
  basekit:   { name: 'MARS BASE KIT', cost: 800, seasons: 5, needs: ['marsship'],
               says: 'Bubble domes, solar panels and a rover garage.' },
  station:   { name: 'STATION MODULES', cost: 650, seasons: 4, needs: ['moonrocket'],
               says: 'Pieces for a space station, built one at a time in the Workshop.' },
};
const PART_WORDS = { engine: 'ENGINE', guidance: 'GUIDANCE', tank: 'FUEL TANK' };

// The best Mk you have researched for a part: 1, 2 or 3
function techMk(part) {
  const r = game.research.done;
  return r[part + '3'] ? 3 : r[part + '2'] ? 2 : 1;
}
function partName(part, mk) { return PART_WORDS[part] + ' MK' + mk; }

function researchReady(key) {
  return RESEARCH[key].needs.every((n) => game.done[n] || game.research.done[n]);
}

// ---------- The lab room ----------
function openLab() {
  setMode('lab');
  renderLabPanel();
}

function renderLabPanel() {
  const r = game.research;
  const box = document.getElementById('labList');
  let html = '';
  if (r.current) {
    const p = RESEARCH[r.current.key];
    const pct = Math.round((1 - r.current.left / r.current.total) * 100);
    html += `<div class="labNow"><span class="gold">RESEARCHING: ${p.name}</span>` +
      `<span class="bar"><i style="width:${pct}%;background:var(--green)"></i></span>` +
      `<span class="sky">${r.current.left} season${r.current.left === 1 ? '' : 's'} left</span>` +
      (r.current.sped ? '<span>(puzzle used)</span>' :
        `<button id="speedUp">&#9889; SPEED UP: PLAY A PUZZLE</button>`) + '</div>';
  } else {
    html += '<div class="labNow"><span class="sky">No research going on. Pick a project below (1 action + money).</span></div>';
  }
  // four rows: Mk2, Mk3, capsule, then the Moon
  const rows = [['engine2', 'guidance2', 'tank2'], ['engine3', 'guidance3', 'tank3'], ['capsule'], ['moonrocket', 'lander', 'station'], ['nuclear', 'marsship', 'marslander', 'basekit']];
  html += rows.map((row) => '<div class="labRow">' + row.map((key) => {
    const p = RESEARCH[key];
    const done = r.done[key];
    const now = r.current && r.current.key === key;
    const ready = researchReady(key);
    let state, btn = '';
    if (done) state = '<span class="green">&#10003; DONE</span>';
    else if (now) state = '<span class="gold">IN PROGRESS</span>';
    else if (!ready) state = `<span class="dim">LOCKED: needs ${p.needs.map((n) => n.startsWith('build_') ? 'a built ' + PART_WORDS[n.slice(6)].toLowerCase() : RESEARCH[n].name).join(', ')}</span>`;
    else {
      const can = !r.current && game.ap >= 1 && game.budget >= p.cost;
      state = `<span>${game.me.money(p.cost)} &middot; ${p.seasons} seasons</span>`;
      btn = `<button data-research="${key}" ${can ? '' : 'disabled'}>START</button>`;
    }
    return `<div class="labCard ${done ? 'done' : ''} ${ready || done ? '' : 'locked'}">` +
      `<b>${p.name}</b><small>${p.says}</small>${state}${btn}</div>`;
  }).join('') + '</div>').join('');
  if (r.current) html += '<p class="sky">Tip: each successful launch takes 1 season off your research!</p>';
  else if (game.ap < 1) html += '<p class="red">No actions left this season. End the turn first.</p>';
  html += medicalBayHtml();                 // skills.js: the doctor's Medical Bay
  box.innerHTML = html;
  box.querySelectorAll('[data-research]').forEach((b) => b.addEventListener('click', () => {
    if (dialog.hidden) startResearch(b.dataset.research);
  }));
  box.querySelectorAll('[data-checkup]').forEach((b) => b.addEventListener('click', () => {
    if (dialog.hidden) startCheckup(crewMember(b.dataset.checkup));
  }));
  const speed = document.getElementById('speedUp');
  if (speed) speed.addEventListener('click', () => { if (dialog.hidden) speedUpResearch(); });
}

function startResearch(key) {
  const p = RESEARCH[key];
  game.ap -= 1;
  game.budget -= p.cost;
  game.research.current = { key, left: p.seasons, total: p.seasons, sped: false };
  // science points from the space station make research faster (station.js)
  const sci = Math.min(game.science || 0, p.seasons - 1);
  if (sci > 0) { game.science -= sci; game.research.current.left -= sci; }
  renderTopBar();
  renderLabPanel();
  showDialog('RESEARCH STARTED',
    `<p>Your scientists start work on the <span class="gold">${p.name}</span>.</p>` +
    `<p class="sky">It will take ${game.research.current.left} season${game.research.current.left === 1 ? '' : 's'}. End turns to let them work.</p>` +
    (game.research.current.left < p.seasons ? `<p class="green">Science from your space station saves ${p.seasons - game.research.current.left} season${p.seasons - game.research.current.left === 1 ? '' : 's'}!</p>` : '') +
    '<p>Want it sooner? Play the speed-up puzzle once, or make a successful launch.</p>',
    [{ label: 'OK', onClick: hideDialog }]);
}

// Once per project: solve a wiring puzzle to save 1 season (or 2 if you're quick)
function speedUpResearch() {
  const cur = game.research.current;
  cur.sped = true;
  setMode('wire');
  WireBrain.start({
    title: 'RESEARCH PUZZLE',
    hudTitle: 'RESEARCH: SPEED-UP PUZZLE',
    intro: '<p class="gold">Help the scientists crack a tricky problem!</p>' +
      '<p class="sky">Solve it: 1 season sooner. Solve it fast (80%+): 2 seasons sooner!</p>',
    onFinish: (score, solved) => {
      const saved = !solved ? 0 : score >= 80 ? 2 : 1;
      setMode('lab');
      const note = saved ? cutResearch(saved) : null;
      renderLabPanel();
      showDialog(saved ? 'BREAKTHROUGH!' : 'NOT THIS TIME',
        saved ? `<p class="green">The puzzle saved ${saved} season${saved === 1 ? '' : 's'} of work!</p>` + (note ? `<p class="gold">${note}</p>` : '')
          : '<p>The scientists are stuck. The research carries on at its normal speed.</p>',
        [{ label: 'OK', onClick: hideDialog }]);
    },
  });
}

// Take seasons off the current research. Returns a news line if it finishes.
function cutResearch(seasons) {
  const cur = game.research.current;
  if (!cur) return null;
  cur.left = Math.max(0, cur.left - seasons);
  return cur.left === 0 ? finishResearch() : null;
}

function finishResearch() {
  const key = game.research.current.key;
  const p = RESEARCH[key];
  game.research.done[key] = true;
  game.research.current = null;
  logEvent(`Finished research: ${p.name}.`);
  game.progress = Math.min(100, game.progress + (key === 'capsule' ? 6 : 2));
  if (key === 'moonrocket' || key === 'lander') {
    return game.research.done.moonrocket && game.research.done.lander
      ? `RESEARCH DONE: ${p.name}! You can now launch a MOON MISSION from the Hangar!`
      : `RESEARCH DONE: ${p.name}! Now research the ${key === 'lander' ? 'MOON ROCKET' : 'MOON LANDER'} too.`;
  }
  if (MARS_RESEARCH.includes(key)) {
    return marsUnlocked() ? `RESEARCH DONE: ${p.name}! Everything is ready: launch the MARS MISSION from the Hangar!`
      : `RESEARCH DONE: ${p.name}! Mars is getting closer...`;
  }
  if (key === 'station') return 'RESEARCH DONE: STATION MODULES! Build the first piece in the Workshop.';
  if (key === 'capsule') return 'RESEARCH DONE: the CREWED CAPSULE is ready! People can fly in space soon.';
  return `RESEARCH DONE: ${p.name}! Build it in the Workshop.`;
}

// Called at the end of each season
function seasonForResearch() {
  return cutResearch(1);
}

document.getElementById('leaveLab').addEventListener('click', () => setMode('base'));

// ---------- Drawing the lab ----------
function drawLab() {
  const t = performance.now() / 1000;
  // walls: clean white tiles, and a floor
  ctx.fillStyle = '#2a3552'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#313d5e';
  for (let x = 0; x < W; x += 10) ctx.fillRect(x, 0, 1, 96);
  for (let y = 0; y < 96; y += 10) ctx.fillRect(0, y, W, 1);
  ctx.fillStyle = '#1f2740'; ctx.fillRect(0, 96, W, 24);
  ctx.fillStyle = '#3ddc84';
  for (let x = 0; x < W; x += 8) ctx.fillRect(x, 96, 4, 1);

  // big chalkboard with the research tree on it
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(28, 8, 104, 46);
  ctx.fillStyle = '#16402f'; ctx.fillRect(30, 10, 100, 42);
  const r = game.research;
  const nodes = {
    engine2: [40, 16], guidance2: [74, 16], tank2: [108, 16],
    engine3: [40, 30], guidance3: [74, 30], tank3: [108, 30], capsule: [74, 44],
  };
  ctx.fillStyle = '#c9e8d4';
  for (const k of ['engine', 'guidance', 'tank']) {          // chalk lines joining the tree
    const [x2, y2] = nodes[k + '2'], [x3, y3] = nodes[k + '3'];
    ctx.fillRect(x2 + 5, y2 + 4, 1, y3 - y2 - 4);
    ctx.fillRect(Math.min(x3 + 5, 79), y3 + 4, Math.abs(x3 - 74) + 1, 1);
    ctx.fillRect(x3 + 5, y3 + 4, 1, 1);
  }
  ctx.fillRect(79, 34, 1, 10);
  for (const [k, [x, y]] of Object.entries(nodes)) {
    const done = r.done[k], now = r.current && r.current.key === k;
    ctx.fillStyle = done ? '#3ddc84' : now ? (Math.floor(t * 3) % 2 ? '#ffd166' : '#b8860b') : '#4a6b58';
    ctx.fillRect(x, y, 11, 5);
    ctx.fillStyle = '#16402f';
    if (done) { ctx.fillRect(x + 3, y + 2, 1, 1); ctx.fillRect(x + 4, y + 3, 1, 1); ctx.fillRect(x + 5, y + 2, 1, 1); ctx.fillRect(x + 6, y + 1, 1, 1); }
  }

  // lab bench with bubbling flasks
  ctx.fillStyle = '#e8e6ff'; ctx.fillRect(4, 74, 70, 3);
  ctx.fillStyle = '#8a8fb0'; ctx.fillRect(6, 77, 3, 19); ctx.fillRect(68, 77, 3, 19);
  const flasks = [[10, '#ff8c42'], [24, '#9be7ff'], [38, '#3ddc84'], [52, '#ff6bd6']];
  flasks.forEach(([x, col], i) => {
    ctx.fillStyle = '#c9cde0'; ctx.fillRect(x + 2, 62, 3, 4); ctx.fillRect(x, 66, 7, 8);
    ctx.fillStyle = col; ctx.fillRect(x + 1, 69, 5, 5);
    const b = (t * 1.5 + i * 0.37) % 1;                         // bubbles rising
    ctx.fillRect(x + 3 + (i % 2), Math.round(62 - b * 10), 1, 1);
    ctx.fillRect(x + 2, Math.round(66 - ((b + 0.5) % 1) * 12), 1, 1);
  });

  // the part being researched, glowing on a stand
  if (r.current && RESEARCH[r.current.key].part) {
    const p = RESEARCH[r.current.key];
    ctx.fillStyle = '#4a5470'; ctx.fillRect(84, 80, 22, 16);
    ctx.fillStyle = Math.floor(t * 2) % 2 ? '#9be7ff' : '#4da3ff';
    ctx.fillRect(84, 79, 22, 1);
    Sprites.drawPart(ctx, p.part, p.mk, 87, 62, 1);
  } else if (r.current) {                                    // the capsule: a little cone
    ctx.fillStyle = '#4a5470'; ctx.fillRect(84, 80, 22, 16);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i < 2 ? '#d7263d' : '#c9cde0'; ctx.fillRect(95 - i / 2, 66 + i, 1 + i, 1); }
    ctx.fillStyle = '#4da3ff'; ctx.fillRect(93, 72, 4, 3);
  }

  // the doctor works in the lab (the engineer is in the Workshop)
  const doc = crewMember('doctor');
  if (doc) Sprites.drawPerson(ctx, crewLook(doc), 124, 54, 2, { blink: t % 3.4 > 3.25 });
}
