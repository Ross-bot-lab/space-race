// twoplayer.js: 2-PLAYER MODE. Two people take turns on one computer.
// Player 1 sits on the LEFT and player 2 on the RIGHT. Player 1 picks a
// country and player 2 gets the other one. There is no computer rival:
// the two players are each other's rival. The Embassy countries are shared.
// - Each turn is one season for that player. When you press END TURN,
//   it says "END OF PLAYER 1'S TURN", then player 2 presses READY.
// - At the start of your turn a newspaper shows what the other player did,
//   and whether you are ahead or behind on the Mars bar.
// - World Firsts are shared: whoever gets there first wins it.
// - Both players have their own friendship with the same Embassy countries.
//   When you make a country like you more, they like the other player a bit less.
// - The first player to reach Mars wins, and a scoreboard shows both players.

let duo = null;          // { players: [player 1's game, player 2's game], current: 0 or 1 }

// Remember something this player did, for the other player's newspaper
function logEvent(text) {
  if (game && game.players === 2) (game.log = game.log || []).push(text);
}
function otherPlayer() { return duo ? duo.players[1 - duo.current] : null; }

// Something for the other player to read at the start of their next turn
function tellOtherPlayer(html) {
  const o = otherPlayer();
  if (o) (o.inbox = o.inbox || []).push(html);
}

// 2 players: when you win a country over, they like the other player a little less
function pullFriendAway(ally, amount) {
  const o = otherPlayer();
  if (!o || o === game) return;
  const theirs = Object.values(o.allies).find((a) => a.name === ally.name);
  if (!theirs) return;
  const loss = Math.ceil(amount / 3);
  theirs.friendship = Math.max(0, theirs.friendship - loss);
  o.friendsLost = o.friendsLost || {};
  o.friendsLost[ally.name] = (o.friendsLost[ally.name] || 0) + loss;
}

// ---------- Starting a 2-player game ----------
function showTwoPlayerPicker() {
  showDialog('2 PLAYERS',
    '<p><span class="gold">&#9664; PLAYER 1</span> sits on the <b>left</b>. ' +
    '<span class="gold">PLAYER 2 &#9654;</span> sits on the <b>right</b>.</p>' +
    '<p class="sky">Player 1, pick your country. Player 2 gets the other one.</p>' + countryCardsHtml(),
    [
      { label: '<span class="flag usa"></span>USA', onClick: () => startTwoPlayer('usa') },
      { label: '<span class="flag ussr"></span>SOVIET UNION', onClick: () => startTwoPlayer('ussr') },
      { label: 'BACK', onClick: showCountryPicker },
    ]);
  addGameDifficulty();
}

function startTwoPlayer(p1Key) {
  const p2Key = p1Key === 'usa' ? 'ussr' : 'usa';
  newGame(p2Key); const g2 = game;
  newGame(p1Key); const g1 = game;
  g1.playerNum = 1; g2.playerNum = 2;
  for (const g of [g1, g2]) { g.players = 2; g.log = []; g.inbox = []; }
  duo = { players: [g1, g2], current: 0 };
  useCurrentPlayer();
  setMode('base');
  showDialog("PLAYER 1'S TURN",
    `<p><span class="gold">&#9664; PLAYER 1</span> leads the <span class="gold">${g1.me.name}</span>.</p>` +
    `<p><span class="gold">PLAYER 2 &#9654;</span> leads the <span class="gold">${g2.me.name}</span>.</p>` +
    '<p class="sky">You take turns. Each turn is one season with 4 actions. Press END TURN when you are done, ' +
    'then the other player presses READY.</p>' +
    '<p>Race each other for World Firsts, win over the Embassy countries, and be the first to reach Mars!</p>' +
    '<p class="sky">Tip: visit the Supply Depot for materials, then build your rocket parts in the Workshop.</p>',
    [{ label: "PLAYER 1: LET'S GO", onClick: hideDialog }]);
}

// Make the player whose turn it is the one on screen
function useCurrentPlayer() {
  game = duo.players[duo.current];
  const o = otherPlayer();
  game.rival = o.me;
  game.rivalProgress = o.progress;
  document.documentElement.style.setProperty('--you', game.me.color);
  document.documentElement.style.setProperty('--rival', o.me.color);
  RoomCrew.reset();
}

function loadTwoPlayer(saved) {
  const players = saved.players.map((p) => rebuildSaved(p));
  duo = { players, current: saved.current || 0 };
  useCurrentPlayer();
  setMode('base');
  hideDialog();
}

// ---------- Swapping turns ----------
function endTurnTwoPlayer() {
  const next = otherPlayer();
  game.playedTurn = true;
  showDialog(`END OF PLAYER ${game.playerNum}'S TURN`,
    `<p>Good work, ${game.me.name}!</p>` +
    `<p class="sky">Now it's <span class="gold">PLAYER ${next.playerNum}'s</span> turn (${next.me.name}). ` +
    `Player ${next.playerNum}, press READY when you're at the computer.</p>`,
    [{ label: 'READY', onClick: startNextTurn }]);
}

function startNextTurn() {
  const prev = game;
  duo.current = 1 - duo.current;
  useCurrentPlayer();
  setMode('base');
  // Someone reached Mars? Then the race is over.
  if (prev.progress >= 100 || game.progress >= 100) { showWinner(); return; }
  const report = turnReportHtml(prev);
  prev.log = [];
  // your own new season (not on the very first turn)
  let season = '';
  if (game.playedTurn) { game.playedTurn = false; season = seasonNewsHtml(); }
  game.rivalProgress = prev.progress;
  renderTopBar();
  if (game.progress >= 100) { showWinner(); return; }
  showDialog(`PLAYER ${game.playerNum}'S TURN`,
    report + (season ? '<p class="gold">YOUR NEW SEASON</p>' + season : ''),
    [{ label: `PLAYER ${game.playerNum}: LET'S GO`, onClick: hideDialog }]);
}

// The newspaper about what the other player did, then who is ahead
function turnReportHtml(prev) {
  const lines = prev.log && prev.log.length ? prev.log : ['A quiet season: they were busy making plans.'];
  let html = `<div class="newspaper"><p>"${prev.me.name} SPACE NEWS"</p>` +
    lines.map((l) => `<p style="font-weight:normal;text-align:left">&bull; ${l}</p>`).join('') + '</div>';
  // news just for you: World Firsts they beat you to
  if (game.inbox && game.inbox.length) html += game.inbox.join('');
  game.inbox = [];
  if (game.friendsLost) {
    const list = Object.entries(game.friendsLost).map(([name, n]) => `${name} -${n}`).join(', ');
    html += `<p class="red">Some countries are warming to the ${prev.me.name}, so they like you a little less: ${list}.</p>`;
    game.friendsLost = null;
  }
  // the Mars bar for both players
  const bar = (g) => `<p style="text-align:left">${g.me.name} <span class="bar" style="display:inline-block;width:80px;height:8px;background:#1b1240;border:1px solid var(--edge);vertical-align:middle">` +
    `<i style="display:block;height:100%;width:${g.progress}%;background:${g.me.color}"></i></span> ${Math.round(g.progress)}%</p>`;
  html += bar(game) + bar(prev);
  const gap = game.progress - prev.progress;
  html += gap > 0.5 ? '<p class="green">YOU\'RE AHEAD!</p>' : gap < -0.5 ? '<p class="red">YOU\'RE BEHIND!</p>' : '<p class="gold">NECK AND NECK!</p>';
  ensureRival();
  const mine = FIRSTS.filter((f) => game.firsts[f.key] === 'me').length;
  const theirs = FIRSTS.filter((f) => game.firsts[f.key] === 'rival').length;
  html += `<p class="sky">World Firsts: you ${mine} &middot; ${prev.me.name} ${theirs}</p>`;
  return html;
}

// ---------- The end: someone reached Mars ----------
function showWinner() {
  const [g1, g2] = duo.players;
  const winner = g1.progress >= g2.progress ? g1 : g2;
  const row = (g) => {
    ensureRivalFor(g);
    const firsts = FIRSTS.filter((f) => g.firsts[f.key] === 'me').length;
    const friends = Object.values(g.allies).filter((a) => a.friendship >= 60).length;
    return `<div class="countryCard"><b>${g.playerNum === 1 ? '&#9664; PLAYER 1' : 'PLAYER 2 &#9654;'}: ${g.me.name}</b>` +
      `<span>Mars bar: ${Math.round(g.progress)}%</span><span>World Firsts: ${firsts}</span>` +
      `<span>Money: ${g.me.money(g.budget)}</span><span>Good friends: ${friends}</span></div>`;
  };
  clearSave();
  showDialog('THE RACE IS WON!',
    `<p class="gold">&#127942; PLAYER ${winner.playerNum} (${winner.me.name}) REACHED MARS FIRST!</p>` + row(g1) + row(g2),
    [{ label: 'NEW GAME', onClick: () => { duo = null; showCountryPicker(); } }]);
}
function ensureRivalFor(g) { const keep = game; game = g; ensureRival(); game = keep; }
