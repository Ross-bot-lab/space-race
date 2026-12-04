// skills.js: CREW SKILLS that get better with practice, and the doctor's MEDICAL BAY.
// Every crew member has four skills, shown as stars (1 to 5):
//   FLYING (training and space flights), BUILDING (Workshop),
//   COOKING (Canteen) and DRIVING (supply runs).
// Doing a job gives practice in that skill. Enough practice = LEVEL UP!
// Better skills make that job's mini game easier: more time, a slower
// moving zone, more air, and so on.
// Someone who has never tried a job has 0 stars: TRY YOUR LUCK finds out
// how good they are, and after that their stars are remembered.

const SKILLS = { flying: 'FLYING', building: 'BUILDING', cooking: 'COOKING', driving: 'DRIVING' };
const START_SKILLS = {
  pilot: { flying: 4 },
  astronaut1: { flying: 3, driving: 3 },
  astronaut2: { flying: 3, driving: 3 },
  engineer: { building: 3 },
  chef: { cooking: 3 },
  doctor: {},
};
// "try your luck" job words, and the skill each one uses
const JOB_SKILL = { welding: 'building', driving: 'driving', flying: 'flying', cooking: 'cooking' };

// Older saved games don't have skills yet
function ensureSkills(c) {
  if (!c.skills) {
    c.skills = { flying: 0, building: 0, cooking: 0, driving: 0, ...START_SKILLS[c.role] };
    if (c.skill && !c.skills.flying) c.skills.flying = c.skill;    // their old "try your luck" flying stars
  }
  if (!c.xp) c.xp = {};
  return c;
}
function skillOf(c, skill) { return ensureSkills(c).skills[skill] || 0; }
function practiceNeeded(level) { return level * 2; }

// After a job: practice that skill. Good work (70%+) counts double.
// Returns a "LEVEL UP!" line (HTML) or ''.
function practise(c, skill, score) {
  ensureSkills(c);
  const level = c.skills[skill] || 0;
  if (level >= 5 || level === 0) return '';
  c.xp[skill] = (c.xp[skill] || 0) + (score >= 70 ? 2 : 1);
  if (c.xp[skill] < practiceNeeded(level)) return '';
  c.xp[skill] = 0;
  c.skills[skill] = level + 1;
  c.levelUps = (c.levelUps || 0) + 1;
  c.mood = Math.min(100, c.mood + 10);
  game.done.levelUp = true;
  logEvent(`${c.name} got better at ${SKILLS[skill].toLowerCase()}!`);
  return `<p class="gold">&#11088; LEVEL UP! ${c.name} is now ${starText(level + 1)} at ${SKILLS[skill]}!</p>`;
}

// The skills part of a crew card
function skillsHtml(c) {
  ensureSkills(c);
  return '<div class="skillList">' + Object.keys(SKILLS).map((k) => {
    const lv = c.skills[k];
    const need = practiceNeeded(lv), have = c.xp[k] || 0;
    return `<span>${SKILLS[k]}</span><span class="gold">${lv ? starText(lv) : '<span style="opacity:0.6">not tried yet</span>'}</span>` +
      `<span class="sky">${lv && lv < 5 ? `practice ${have}/${need}` : lv === 5 ? 'MAX!' : ''}</span>`;
  }).join('') + '</div>' +
    (c.levelUps ? `<p class="gold">&#127941; LEVELLED UP ${c.levelUps} time${c.levelUps === 1 ? '' : 's'}!</p>` : '');
}

// ---------- The Medical Bay (in the Research Lab) ----------
function needsDoctor(c) { return crewHurt(c) || c.mood < 40; }

function medicalBayHtml() {
  const doctor = crewMember('doctor');
  const patients = game.crew.filter(needsDoctor);
  return '<div class="labNow medBay"><span class="gold">&#10010; MEDICAL BAY</span>' +
    `<span class="sky">${doctor.name} gives check-ups: heal hurt crew faster, or cheer up unhappy ones (1 action each).</span>` +
    (patients.length ? patients.map((c) =>
      `<span class="medRow"><span>${c.name} ` +
      (crewHurt(c) ? `<span class="red">HURT (${c.hurt} season${c.hurt === 1 ? '' : 's'})</span>` : `<span class="red">UNHAPPY (mood ${c.mood}%)</span>`) +
      `</span><button data-checkup="${c.role}" ${game.ap >= 1 ? '' : 'disabled'}>CHECK-UP</button></span>`).join('')
      : '<span class="green">Everyone is healthy and happy!</span>') + '</div>';
}

function startCheckup(c) {
  game.ap -= 1;
  setMode('checkup');
  Checkup.start({
    patient: c, doctor: crewMember('doctor'),
    onFinish: (score) => {
      const doctor = crewMember('doctor');
      doctor.full = Math.max(0, doctor.full - 10);
      doctor.jobs += 1;
      let html = `<p>Check-up score: <span class="gold">${score}%</span></p>`;
      if (crewHurt(c)) {
        const heal = score >= 50 ? c.hurt : 1;
        c.hurt -= heal;
        html += c.hurt <= 0 ? `<p class="green">${c.name} is all better and ready to work and fly again!</p>`
          : `<p class="sky">${c.name} is a little better: ${c.hurt} more season${c.hurt === 1 ? '' : 's'} of rest.</p>`;
      }
      const cheer = 10 + Math.round(score / 3);
      c.mood = Math.min(100, c.mood + cheer);
      html += `<p class="green">${c.name} feels looked after: mood +${cheer}.</p>`;
      logEvent(`${doctor.name} gave ${c.name} a check-up.`);
      setMode('lab');
      renderLabPanel();
      showDialog('CHECK-UP DONE', html, [{ label: 'OK', onClick: hideDialog }]);
    },
  });
}

// ---------- Mini game: HEARTBEAT CHECK-UP ----------
// The heart monitor shows beats sliding across the screen. Press SPACE,
// click, or the PRESS button just as each beat reaches the line.
const Checkup = (function () {
  const BEATS = 8;
  const LINE_X = 40;
  const SPEED = 50;           // pixels a second
  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');
  let options = {}, running = false, beats = [], t = 0, hits = 0, points = 0, message = '', flash = 0, endTimer = 0;

  function press() {
    if (!running || endTimer > 0) return;
    let best = null;
    for (const b of beats) {
      if (b.done) continue;
      const d = Math.abs(b.x - LINE_X);
      if (!best || d < best.d) best = { b, d };
    }
    if (best && best.d < 10) {
      best.b.done = true; hits += 1;
      const p = best.d < 3 ? 100 : best.d < 6 ? 75 : 50;
      points += p; flash = 0.2;
      message = p === 100 ? 'PERFECT!' : p === 75 ? 'GOOD!' : 'OK';
    } else {
      points = Math.max(0, points - 20); message = 'MISSED!';
    }
  }
  document.addEventListener('keydown', (e) => {
    if (running && e.key === ' ') { e.preventDefault(); if (!e.repeat) press(); }
  });
  document.getElementById('beatBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
  canvas.addEventListener('pointerdown', () => { if (running && mode === 'checkup') press(); });

  function start(opts) {
    options = opts; running = false;
    showDialog('HEARTBEAT CHECK-UP',
      `<p class="gold">${opts.doctor.name} listens to ${opts.patient.name}'s heart.</p>` +
      howToPlay([
        'Heartbeats slide across the heart monitor from the right.',
        'Press <b>SPACE</b>, click, or the PRESS button just as each beat reaches the <span class="green">green line</span>.',
        `Match all ${BEATS} beats. Perfect timing heals best!`,
      ], (c) => {
        c.fillStyle = '#0b2a1a'; c.fillRect(0, 0, 64, 24);
        c.fillStyle = '#3ddc84'; c.fillRect(0, 12, 64, 1); c.fillRect(30, 4, 1, 8); c.fillRect(31, 12, 1, 6);
        c.fillStyle = '#ffffff'; c.fillRect(16, 2, 1, 20);
      }),
      [{ label: 'START', onClick: begin }]);
  }
  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'HEARTBEAT CHECK-UP';
    beats = []; t = 0; hits = 0; points = 0; flash = 0; endTimer = 0;
    let x = W + 10;
    for (let i = 0; i < BEATS; i++) { beats.push({ x, done: false }); x += 34 + Math.floor(Math.random() * 22); }
    message = 'WAIT FOR THE BEAT...';
    running = true;
  }
  function update(dt) {
    if (flash > 0) flash -= dt;
    if (!running) return;
    if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0) { running = false; options.onFinish(Math.min(100, Math.round(points / BEATS))); } return; }
    t += dt;
    for (const b of beats) {
      b.x -= SPEED * dt;
      if (!b.done && !b.missed && b.x < LINE_X - 10) { b.missed = true; message = 'MISSED!'; }
    }
    if (beats[beats.length - 1].x < LINE_X - 14) { endTimer = 1.2; message = `${hits} OF ${BEATS} BEATS!`; }
  }
  function draw() {
    ctx.fillStyle = '#05140c'; ctx.fillRect(0, 0, W, H);
    // the monitor grid
    ctx.fillStyle = '#0b2a1a';
    for (let x = 0; x < W; x += 10) ctx.fillRect(x, 20, 1, 70);
    for (let y = 20; y <= 90; y += 10) ctx.fillRect(0, y, W, 1);
    // the heartbeat line with a spike for each beat
    const base = 60;
    ctx.fillStyle = '#3ddc84';
    for (let x = 0; x < W; x++) {
      let y = base;
      for (const b of beats) {
        const d = x - b.x;
        if (d > -3 && d <= 0) y = base + d * 2;            // small dip
        else if (d > 0 && d <= 3) y = base - 6 - d * 7;    // big spike up
        else if (d > 3 && d <= 6) y = base + 4;            // and down
      }
      ctx.fillStyle = beats.some((b) => b.done && Math.abs(x - b.x) < 7) ? '#ffd166' : '#3ddc84';
      ctx.fillRect(x, Math.round(y), 1, 1);
    }
    // the line to hit
    ctx.fillStyle = flash > 0 ? '#ffffff' : '#9be7ff';
    ctx.fillRect(LINE_X, 22, 1, 66);
    ctx.fillRect(LINE_X - 3, 22, 7, 1); ctx.fillRect(LINE_X - 3, 87, 7, 1);
    // a little heart that pumps
    const pump = flash > 0 ? 1 : 0;
    ctx.fillStyle = '#ff4d5e';
    ctx.fillRect(140 - pump, 8 - pump, 4 + pump, 3 + pump); ctx.fillRect(145, 8 - pump, 4 + pump, 3 + pump);
    ctx.fillRect(140 - pump, 11, 9 + pump * 2, 2); ctx.fillRect(141, 13, 7, 1); ctx.fillRect(142, 14, 5, 1); ctx.fillRect(143, 15, 3, 1); ctx.fillRect(144, 16, 1, 1);
    ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.fillText(message, 80, 106);
    ctx.textAlign = 'left';
    timerEl.textContent = '';
    qualityEl.textContent = `BEATS ${hits}/${BEATS}`;
  }
  return { start, update, draw };
})();
