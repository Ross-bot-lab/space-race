// rival.js: the RIVAL space program, and the race for WORLD FIRSTS.
// The rival really reaches the same milestones you do: the first satellite,
// the first animal in space, the first person in space, the first spacewalk.
// Whoever gets there first wins that World First (see the Goals poster).
// - The rival speeds up if you're far ahead and slows down if you're behind.
// - Win 3 or more firsts in a row and the rival team is shaken: their rocket
//   drops back on the Mars bar.
// - If the rival wins a first, the newspapers report it, your crew read it and
//   feel sad, and your leaders cut your budget a little.
// - Sometimes the rival tries to tempt your friends at the Embassy.
// - If the rival had nearly given up and then wins a first, they cheer up and
//   offer you a small friendship deal: a few extra materials for a few seasons.
//   (Only in 1-player games: in 2-player mode there is no computer rival.)
// - Unhappy crew work worse, just like hungry crew (see "struggling").

const FIRSTS = [
  { key: 'satellite', name: 'FIRST SATELLITE',       target: 5 },
  { key: 'animal',    name: 'FIRST ANIMAL IN SPACE', target: 9 },
  { key: 'person',    name: 'FIRST PERSON IN SPACE', target: 15 },
  { key: 'spacewalk', name: 'FIRST SPACEWALK',       target: 20 },
  { key: 'moon',      name: 'FIRST ON THE MOON',     target: 32 },
  { key: 'station',   name: 'FIRST SPACE STATION',   target: 38 },
  { key: 'mars',      name: 'FIRST ON MARS',         target: 64 },
];
const STREAK_TO_SHAKE = 3;
const GIVE_UP_BELOW = 20;        // rival morale under this: they start to give up
const SHAKE_DROP = 10;           // how far the rival drops back on the Mars bar
const TRUCE_SEASONS = 3;          // how long the rival's friendship deal lasts
const TRUCE_GIFT = 2;             // materials of each kind they send each season

// Hungry OR unhappy crew do worse work: their mini games are harder
function struggling(c) { return isHungry(c) || c.mood < 40; }

// Older saved games don't have these yet
function ensureRival() {
  if (!game.firsts) game.firsts = {};             // key: 'me' or 'rival'
  if (!game.rivalDone) game.rivalDone = {};       // milestones the rival has reached
  if (game.rivalPoints === undefined) game.rivalPoints = 0;
  if (game.firstStreak === undefined) game.firstStreak = 0;
  if (game.rivalMorale === undefined) game.rivalMorale = 60;   // 0 to 100
  if (game.rivalTruce === undefined) game.rivalTruce = 0;      // seasons left of their friendship deal
}

// How fast the rival is going this season
// A rival who has lost heart (morale under 20%) has mostly given up.
function rivalSpeed() {
  if (game.rivalMorale < GIVE_UP_BELOW) return 0.3;
  const gap = game.progress - game.rivalProgress;
  return gap > 10 ? 1.5 : gap < -10 ? 0.6 : 1;
}
function changeRivalMorale(n) { game.rivalMorale = Math.max(0, Math.min(100, game.rivalMorale + n)); }

// You reached a milestone! Returns some HTML to add to the result pop-up.
function claimFirst(key) {
  ensureRival();
  const f = FIRSTS.find((x) => x.key === key);
  if (!f || game.firsts[key]) return '';
  game.firsts[key] = 'me';
  game.firstStreak += 1;
  game.budget += 200;
  for (const ally of Object.values(game.allies)) changeFriendship(ally, 5);
  if (game.players === 2) return claimFirstTwoPlayer(f);
  const wasOk = game.rivalMorale >= GIVE_UP_BELOW;
  changeRivalMorale(game.firstStreak >= STREAK_TO_SHAKE ? -25 : -15);   // losing hurts their morale
  let html = `<p class="gold">&#129351; WORLD FIRST: ${f.name}! You beat the ${game.rival.name}!</p>` +
    `<p class="green">Bonus ${game.me.money(200)}, and every friendly country likes you more (+5).</p>`;
  if (game.firstStreak >= STREAK_TO_SHAKE) {
    game.rivalProgress = Math.max(0, game.rivalProgress - SHAKE_DROP);
    html += `<p class="gold">That's ${game.firstStreak} world firsts in a row! The ${game.rival.name} team is shaken: ` +
      'their rocket drops back on the Mars bar!</p>';
  }
  html += `<p class="sky">${game.rival.name} morale: ${game.rivalMorale}%.</p>`;
  if (wasOk && game.rivalMorale < GIVE_UP_BELOW) {
    html += `<p class="gold">The ${game.rival.name} team is losing heart and starting to give up! ` +
      'But careful: they may try to tempt your friends at the Embassy.</p>';
  }
  renderTopBar();
  return html;
}

// 2 players: the other player hears the bad news at the start of their turn
function claimFirstTwoPlayer(f) {
  const o = otherPlayer();
  const keep = game; game = o; ensureRival(); game = keep;
  o.firsts[f.key] = 'rival';
  o.firstStreak = 0;
  o.budget = Math.max(0, o.budget - 100);
  for (const c of o.crew) c.mood = Math.max(0, c.mood - 10);
  logEvent(`WORLD FIRST: ${f.name}!`);
  tellOtherPlayer(`<div class="newspaper"><p>"${game.me.name}: ${f.name}!"</p>` +
    `<p style="font-weight:normal">The ${game.me.people} team has beaten you to it.</p></div>` +
    '<p class="red">Your crew read the newspapers and feel sad (unhappy crew work worse!). ' +
    `Your leaders cut your budget by ${o.me.money(100)}.</p>`);
  renderTopBar();
  return `<p class="gold">&#129351; WORLD FIRST: ${f.name}! You beat the ${game.rival.name}!</p>` +
    `<p class="green">Bonus ${game.me.money(200)}, and every friendly country likes you more (+5).</p>`;
}

// 2 players: no computer rival. A country that likes the other player more
// than you might be tempted away.
function seasonForRivalTwoPlayer() {
  const notes = [];
  const o = otherPlayer();
  for (const ally of Object.values(game.allies)) {
    if (ally.message && ally.message.type === 'rival' && ally.message.turn < game.turn) {
      ally.message = null;
      changeFriendship(ally, -8);
      notes.push(`<p class="red">You never answered ${ally.name} about the ${game.rival.name}'s deal. They feel ignored (-8).</p>`);
    }
  }
  const tempted = Object.values(game.allies).filter((a) => !a.message &&
    Object.values(o.allies).find((b) => b.name === a.name).friendship > a.friendship);
  if (game.turn >= 3 && tempted.length && Math.random() < 0.3) {
    const ally = tempted[Math.floor(Math.random() * tempted.length)];
    ally.message = {
      type: 'rival', turn: game.turn, change: [6, -5, -15],
      text: `The ${game.rival.name} has offered ${ally.name} a big deal to work with them instead. Will you still be our friends?`,
      replies: ['Of course! You are our best friends.', 'Do what you like.', 'Go on then, see if we care.'],
    };
    notes.push(`<p class="gold">The ${game.rival.name} is trying to win ${ally.name} away from you! Visit the Embassy.</p>`);
  }
  return notes;
}

// Called at the end of each season. Returns news lines (HTML).
function seasonForRival() {
  ensureRival();
  if (game.players === 2) return seasonForRivalTwoPlayer();
  const notes = [];
  const speed = rivalSpeed();
  game.rivalPoints += speed;
  game.rivalProgress = Math.min(100, game.rivalProgress + (0.4 + Math.random() * 0.6) * speed);
  // Has the rival reached their next milestone?
  const next = FIRSTS.find((f) => !game.rivalDone[f.key]);
  if (next && game.rivalPoints >= next.target) {
    game.rivalDone[next.key] = true;
    game.rivalProgress = Math.min(100, game.rivalProgress + 6);
    if (!game.firsts[next.key]) {
      const wasLow = game.rivalMorale < GIVE_UP_BELOW;
      game.firsts[next.key] = 'rival';
      game.firstStreak = 0;
      changeRivalMorale(25);                       // winning a first fires them up again
      game.budget = Math.max(0, game.budget - 100);
      for (const c of game.crew) c.mood = Math.max(0, c.mood - 10);
      notes.push(`<div class="newspaper"><p>"${game.rival.name}: ${next.name}!"</p>` +
        `<p style="font-weight:normal">The ${game.rival.people} team has beaten you to it.</p></div>` +
        '<p class="red">Your crew read the newspapers and feel sad (unhappy crew work worse!). ' +
        `Your leaders cut your budget by ${game.me.money(100)}.</p>` +
        '<p class="sky">Don\'t give up: beat them to the next world first!</p>');
      // They had nearly given up, and this win cheers them up: they offer you a little friendship
      if (wasLow) {
        game.rivalTruce = TRUCE_SEASONS;
        notes.push(`<p class="gold">&#129309; The ${game.rival.name} team is in a good mood again. They offer a small friendship deal: ` +
          `they will send you a few extra materials for ${TRUCE_SEASONS} seasons!</p>`);
      }
    } else {
      notes.push(`<p class="sky">The ${game.rival.name} has now managed the ${next.name.replace('FIRST ', '').toLowerCase()} too. But you were first!</p>`);
    }
  }
  // The rival's small friendship deal: a few extra materials each season
  if (game.rivalTruce > 0) {
    game.rivalTruce -= 1;
    for (const m of Object.keys(MATERIAL_NAMES)) game.materials[m] += TRUCE_GIFT;
    notes.push(`<p class="green">&#129309; Friendship deal: the ${game.rival.name} sends you +${TRUCE_GIFT} of every material` +
      (game.rivalTruce > 0 ? ` (${game.rivalTruce} more season${game.rivalTruce === 1 ? '' : 's'}).` : '. That was the last delivery.') + '</p>');
  }
  // A ignored "rival deal" from last season: that friend drifts towards the rival
  for (const ally of Object.values(game.allies)) {
    if (ally.message && ally.message.type === 'rival' && ally.message.turn < game.turn) {
      ally.message = null;
      changeFriendship(ally, -8);
      notes.push(`<p class="red">You never answered ${ally.name} about the ${game.rival.name}'s deal. They feel ignored (-8).</p>`);
    }
  }
  // Now and then, the rival tries to tempt one of your friends.
  // A rival who has lost heart tries to team up with your friends much more often.
  const temptChance = game.rivalMorale < GIVE_UP_BELOW ? 0.6 : 0.25;
  if (game.turn >= 3 && Math.random() < temptChance) {
    const free = Object.values(game.allies).filter((a) => !a.message);
    if (free.length) {
      const ally = free[Math.floor(Math.random() * free.length)];
      ally.message = {
        type: 'rival', turn: game.turn, change: [6, -5, -15],
        text: `The ${game.rival.name} has offered ${ally.name} a big deal to work with them instead. Will you still be our friends?`,
        replies: ['Of course! You are our best friends.', 'Do what you like.', 'Go on then, see if we care.'],
      };
      notes.push(`<p class="gold">The ${game.rival.name} is trying to tempt ${ally.name} away! Visit the Embassy.</p>`);
    }
  }
  return notes;
}

// The World Firsts board on the Goals poster
function worldFirstsHtml() {
  ensureRival();
  const rows = FIRSTS.map((f) => {
    const who = game.firsts[f.key];
    const tag = who === 'me' ? `<span class="green">&#129351; YOU</span>` :
      who === 'rival' ? `<span class="red">${game.rival.name}</span>` : '<span style="opacity:0.7">up for grabs</span>';
    return `<div class="firstRow"><span>${f.name}</span>${tag}</div>`;
  }).join('');
  const mine = FIRSTS.filter((f) => game.firsts[f.key] === 'me').length;
  const theirs = FIRSTS.filter((f) => game.firsts[f.key] === 'rival').length;
  return '<p class="gold" style="text-align:left">WORLD FIRSTS</p>' + rows +
    `<p class="sky" style="text-align:left">You ${mine} &middot; ${game.rival.name} ${theirs}` +
    (game.firstStreak >= 2 ? ` &middot; <span class="gold">${game.firstStreak} in a row!</span>` : '') + '</p>' +
    (game.players === 2 ? '' :
    `<p style="text-align:left">${game.rival.name} MORALE <span class="bar" style="display:inline-block;width:80px;height:8px;background:#1b1240;border:1px solid var(--edge);vertical-align:middle">` +
    `<i style="display:block;height:100%;width:${game.rivalMorale}%;background:${game.rivalMorale < GIVE_UP_BELOW ? 'var(--red)' : 'var(--gold)'}"></i></span> ${game.rivalMorale}%` +
    (game.rivalMorale < GIVE_UP_BELOW ? ' <span class="green">(giving up!)</span>' : '') + '</p>' +
    (game.rivalTruce > 0 ? `<p class="green" style="text-align:left">&#129309; Friendship deal: +${TRUCE_GIFT} of every material for ${game.rivalTruce} more season${game.rivalTruce === 1 ? '' : 's'}</p>` : ''));
}
