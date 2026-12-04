// rooms.js: the separate rooms off the main hallway.
// The main room is now a hallway with doors. Click a door to go into a room:
// the Workshop, Canteen, Kennel or Embassy. Each room has its own picture,
// the crew member who works there, and a panel of buttons underneath.

let currentRoom = null;

// Show a room: its picture is drawn by drawRoomScene, and the panel shows
// the room's info and buttons. (Any "LEAVE" button is left out: use BACK.)
function showRoom(key, title, html, buttons) {
  currentRoom = key;
  if (mode !== 'room') setMode('room');
  dialog.hidden = true;
  document.getElementById('roomTitle').textContent = title;
  document.getElementById('roomInfo').innerHTML = html;
  const box = document.getElementById('roomButtons');
  box.innerHTML = '';
  for (const b of buttons) {
    if (b.label === 'LEAVE') continue;
    const btn = document.createElement('button');
    btn.innerHTML = b.label;
    btn.disabled = !!b.disabled;
    btn.addEventListener('click', () => { if (dialog.hidden) b.onClick(); });
    box.appendChild(btn);
  }
}

// Re-draw the room's panel (after a pop-up closes, numbers may have changed)
const ROOM_OPENERS = {
  workshop: () => openWorkshop(), canteen: () => openCanteen(),
  kennel: () => openKennel(), embassy: () => openEmbassy(), station: () => openStation(),
};
function refreshRoom() {
  if (mode === 'room' && currentRoom && ROOM_OPENERS[currentRoom]) ROOM_OPENERS[currentRoom]();
}
document.getElementById('leaveRoom').addEventListener('click', () => { if (dialog.hidden) setMode('base'); });

// ---------- Room pictures ----------
// A plain room: wall colour, wall lines, floor
function roomShell(wall, line, floor, floorLine) {
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = line; for (let x = 0; x < W; x += 16) ctx.fillRect(x, 0, 1, 96);
  ctx.fillStyle = floor; ctx.fillRect(0, 96, W, 24);
  ctx.fillStyle = floorLine; ctx.fillRect(0, 96, W, 1);
}
// The worker of the room, standing by the right-hand side
function drawWorker(role, x, y) {
  const c = crewMember(role);
  if (!c) return;
  const t = performance.now() / 1000;
  Sprites.drawPerson(ctx, crewLook(c), x, y + (isHungry(c) ? 2 : 0), 2, { blink: t % 3.3 > 3.15 });
}

function drawRoomScene() {
  const t = performance.now() / 1000;
  if (currentRoom === 'station') { drawStation(); return; }      // station.js
  if (currentRoom === 'workshop') {
    roomShell('#3a3024', '#4a3a2a', '#2e2a26', '#7a5230');
    // pegboard with tools and a blueprint
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(8, 10, 84, 40);
    ctx.fillStyle = '#5c4a36';
    for (let y = 12; y < 50; y += 4) for (let x = 10; x < 92; x += 4) ctx.fillRect(x, y, 1, 1);
    drawSprite(SPANNER, TOOL_COLORS, 14, 16, 2);
    drawSprite(SPANNER, TOOL_COLORS, 24, 16, 2);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(38, 14, 30, 22);
    ctx.fillStyle = '#3b6dff'; ctx.fillRect(40, 16, 26, 18);
    ctx.fillStyle = '#9be7ff';
    for (let i = 0; i < 7; i++) ctx.fillRect(52 - i, 18 + i * 2, 2 + i * 2, 1);   // a little rocket drawing
    ctx.fillRect(50, 32, 6, 1);
    ctx.fillStyle = '#e05d5d'; ctx.fillRect(74, 16, 10, 4);            // hammer
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(78, 20, 2, 14);
    // the workbench with the parts you've built
    ctx.fillStyle = '#7a5230'; ctx.fillRect(4, 74, 100, 5);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(4, 79, 100, 1); ctx.fillRect(8, 80, 4, 16); ctx.fillRect(96, 80, 4, 16);
    const spots = { engine: 10, guidance: 40, tank: 70 };
    for (const [k, x] of Object.entries(spots)) {
      const part = game.parts[k];
      if (part) Sprites.drawPart(ctx, k, part.mk || 1, x, k === 'tank' ? 48 : 58, 2);
      else { ctx.fillStyle = '#3a4560'; ctx.fillRect(x + 4, 70, 20, 4); }
    }
    // sparks from the engineer's work
    if (Math.floor(t * 4) % 3 === 0) { ctx.fillStyle = '#ffd166'; ctx.fillRect(108, 66, 1, 1); ctx.fillRect(111, 63, 1, 1); }
    drawWorker('engineer', 120, 56);
  } else if (currentRoom === 'canteen') {
    roomShell('#2e3a4a', '#36445a', '#3a2e2e', '#d7263d');
    // checked tiles behind the stove
    for (let y = 30; y < 74; y += 6) for (let x = 6; x < 70; x += 6) {
      ctx.fillStyle = ((x + y) / 6) % 2 ? '#e8e6ff' : '#c9cde0'; ctx.fillRect(x, y, 6, 6);
    }
    // the stove and the big pot with steam
    ctx.fillStyle = '#4a4f72'; ctx.fillRect(10, 74, 56, 22);
    ctx.fillStyle = '#1a1426'; ctx.fillRect(16, 84, 16, 8); ctx.fillRect(44, 84, 16, 8);
    ctx.fillStyle = '#8a8fb0'; ctx.fillRect(22, 58, 30, 16);
    ctx.fillStyle = '#5a5f82'; ctx.fillRect(20, 56, 34, 3);
    ctx.fillStyle = '#ff8c42'; if (Math.floor(t * 6) % 2) ctx.fillRect(26, 72, 22, 2);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      const sy = 52 - ((t * 8 + i * 6) % 22);
      ctx.fillRect(26 + i * 7, Math.round(sy), 2, 3);
    }
    // the shelf of ready meals
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(76, 34, 34, 3);
    const meals = Math.min(game.food.length, 8);
    for (let i = 0; i < meals; i++) {
      const x = 78 + (i % 4) * 8, y = i < 4 ? 28 : 20;
      ctx.fillStyle = '#e8e6ff'; ctx.fillRect(x, y, 6, 6);
      ctx.fillStyle = '#c8a165'; ctx.fillRect(x, y, 6, 2);
    }
    if (meals > 4) { ctx.fillStyle = '#5a3a1e'; ctx.fillRect(76, 26, 34, 2); }
    // a counter
    ctx.fillStyle = '#e8e6ff'; ctx.fillRect(72, 74, 42, 4);
    ctx.fillStyle = '#b0b4c8'; ctx.fillRect(72, 78, 42, 18);
    ctx.fillStyle = '#d7263d'; ctx.fillRect(72, 84, 42, 2);
    drawWorker('chef', 120, 56);
  } else if (currentRoom === 'kennel') {
    roomShell('#2e3a2a', '#36442f', '#4a3a24', '#7f8a50');
    // straw on the floor
    ctx.fillStyle = '#c9a15a';
    for (let x = 0; x < W; x += 7) ctx.fillRect(x + ((x * 3) % 5), 100 + (x % 11), 4, 1);
    // the big kennel
    for (let i = 0; i < 14; i++) { ctx.fillStyle = '#d7263d'; ctx.fillRect(30 - i * 2, 44 + i, 4 + i * 4, 1); }
    ctx.fillStyle = '#a0682f'; ctx.fillRect(6, 58, 52, 38);
    ctx.fillStyle = '#7a5230'; for (let y = 62; y < 96; y += 6) ctx.fillRect(6, y, 52, 1);
    ctx.fillStyle = '#1a1426'; ctx.fillRect(20, 70, 24, 26);
    // the mouse cage with a spinning wheel
    ctx.fillStyle = '#8a8fb0'; ctx.fillRect(66, 20, 30, 26);
    ctx.fillStyle = '#1b1240'; ctx.fillRect(68, 22, 26, 22);
    const spin = Math.floor(t * 8) % 4;
    ctx.fillStyle = '#ffd166'; ctx.fillRect(72, 26, 14, 14);
    ctx.fillStyle = '#1b1240'; ctx.fillRect(74, 28, 10, 10);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(78 + (spin % 2 ? 2 : -2), 30 + (spin > 1 ? 2 : -2), 2, 2);
    ctx.fillStyle = '#8a8fb0'; for (let x = 69; x < 94; x += 4) ctx.fillRect(x, 22, 1, 22);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(62, 46, 38, 3); ctx.fillRect(66, 49, 3, 47); ctx.fillRect(93, 49, 3, 47);
    // the animals, each with a food bowl (red when hungry)
    const homes = { dog: [[24, 76], [110, 76]], monkey: [[22, 72], [110, 72]], mouse: [[76, 34]] };
    const used = { dog: 0, monkey: 0, mouse: 0 };
    for (const a of game.animals) {
      const spot = homes[a.kind][used[a.kind]++] || [130, 76];
      const bob = Math.floor(t * 2 + spot[0]) % 4 === 0 ? 1 : 0;
      const size = a.kind === 'mouse' ? 1 : 2;
      drawAnimal(ctx, a.kind, spot[0], spot[1] + bob, size);
      if (a.kind !== 'mouse') {
        ctx.fillStyle = animalHungry(a) ? '#d7263d' : '#3ddc84';
        ctx.fillRect(spot[0] + 26, 92, 8, 3);
        if (!animalHungry(a)) { ctx.fillStyle = '#c8a165'; ctx.fillRect(spot[0] + 27, 91, 6, 1); }
      }
    }
  } else if (currentRoom === 'embassy') {
    roomShell('#2a2a48', '#33335a', '#3a2a36', '#ffd166');
    // a big world map with pins for your friends
    ctx.fillStyle = '#1a1426'; ctx.fillRect(10, 10, 92, 48);
    ctx.fillStyle = '#2a5a9e'; ctx.fillRect(11, 11, 90, 46);
    ctx.fillStyle = '#3a8a4a';
    ctx.fillRect(18, 18, 18, 10); ctx.fillRect(24, 28, 8, 16);          // the Americas
    ctx.fillRect(26, 44, 6, 8);
    ctx.fillRect(48, 16, 12, 8); ctx.fillRect(50, 26, 10, 18);         // Europe and Africa
    ctx.fillRect(60, 14, 30, 14); ctx.fillRect(70, 28, 10, 8);         // Asia
    ctx.fillRect(84, 42, 10, 6);                                        // Australia
    const pins = { uk: [49, 18], france: [52, 22], india: [74, 30], japan: [88, 20] };
    for (const [k, [px, py]] of Object.entries(pins)) {
      const ally = game.allies[k];
      if (!ally) continue;
      const [, color] = friendWord(ally.friendship);
      ctx.fillStyle = color === 'green' ? '#3ddc84' : color === 'red' ? '#ff6b6b' : '#ffd166';
      ctx.fillRect(px, py, 3, 3);
      if (ally.message && Math.floor(t * 3) % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(px + 1, py - 3, 1, 2); }
    }
    // your flag on the wall
    ctx.fillStyle = '#c9c9d9'; ctx.fillRect(112, 12, 28, 1);
    drawFlag(game.countryKey, 115, 14);
    // a desk with the red telephone
    ctx.fillStyle = '#7a5230'; ctx.fillRect(20, 74, 80, 5);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(24, 79, 4, 17); ctx.fillRect(92, 79, 4, 17);
    const ringing = Object.values(game.allies).some((a) => a.message);
    const shake = ringing && Math.floor(t * 8) % 2 ? 1 : 0;
    ctx.fillStyle = '#1a1426'; ctx.fillRect(50 + shake, 62, 22, 12);
    ctx.fillStyle = '#d7263d'; ctx.fillRect(51 + shake, 64, 20, 9);
    ctx.fillRect(48 + shake, 60, 26, 3);
    ctx.fillStyle = '#1a1426'; ctx.fillRect(58 + shake, 66, 6, 5);
    if (ringing && Math.floor(t * 2) % 2) {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(44, 58, 2, 4); ctx.fillRect(78, 58, 2, 4); ctx.fillRect(41, 55, 2, 3); ctx.fillRect(81, 55, 2, 3);
    }
    // a pile of letters
    ctx.fillStyle = '#e8e6ff'; ctx.fillRect(82, 70, 10, 4); ctx.fillRect(84, 68, 10, 3);
  }
}

// ---------- Doors in the hallway ----------
// x, y, w, h on the 160 x 120 room. colour is the door, icon draws a little picture on it.
const DOORS = [
  { room: 'embassy',  x: 2,  y: 32, w: 18, h: 40, color: '#3b6dff', dark: '#2a4aa0' },
  { room: 'workshop', x: 22, y: 32, w: 18, h: 40, color: '#ff8c42', dark: '#b05a20' },
  { room: 'canteen',  x: 62, y: 34, w: 18, h: 38, color: '#d7263d', dark: '#8a1828' },
  { room: 'kennel',   x: 84, y: 34, w: 18, h: 38, color: '#3ddc84', dark: '#1f8a50' },
];
function drawDoors(r) {
  for (const d of DOORS) {
    r.fillStyle = '#1a1426'; r.fillRect(d.x - 1, d.y - 1, d.w + 2, d.h + 1);
    r.fillStyle = d.color; r.fillRect(d.x, d.y, d.w, d.h);
    r.fillStyle = d.dark;
    r.fillRect(d.x + 2, d.y + 3, d.w - 4, 12); r.fillRect(d.x + 2, d.y + d.h - 18, d.w - 4, 14);
    r.fillStyle = d.color;
    r.fillRect(d.x + 3, d.y + 4, d.w - 6, 10); r.fillRect(d.x + 3, d.y + d.h - 17, d.w - 6, 12);
    r.fillStyle = '#ffd166'; r.fillRect(d.x + d.w - 3, d.y + Math.floor(d.h / 2), 2, 2);   // handle
    // a little sign picture on each door
    const cx = d.x + Math.floor(d.w / 2), cy = d.y + 9;
    r.fillStyle = '#ffffff';
    if (d.room === 'embassy') {        // a globe
      r.fillRect(cx - 2, cy - 3, 4, 1); r.fillRect(cx - 3, cy - 2, 6, 4); r.fillRect(cx - 2, cy + 2, 4, 1);
      r.fillStyle = '#3a8a4a'; r.fillRect(cx - 2, cy - 1, 2, 2); r.fillRect(cx + 1, cy, 1, 2);
    } else if (d.room === 'workshop') { // a spanner
      r.fillRect(cx - 2, cy - 3, 1, 2); r.fillRect(cx + 1, cy - 3, 1, 2); r.fillRect(cx - 2, cy - 1, 4, 1); r.fillRect(cx - 1, cy, 2, 4);
    } else if (d.room === 'canteen') {  // a bowl with steam
      r.fillRect(cx - 3, cy, 6, 1); r.fillRect(cx - 2, cy + 1, 4, 2); r.fillRect(cx - 1, cy - 3, 1, 2); r.fillRect(cx + 1, cy - 4, 1, 2);
    } else if (d.room === 'kennel') {   // a paw print
      r.fillRect(cx - 1, cy, 3, 3); r.fillRect(cx - 3, cy - 2, 1, 2); r.fillRect(cx - 1, cy - 3, 1, 2); r.fillRect(cx + 1, cy - 3, 1, 2); r.fillRect(cx + 3, cy - 2, 1, 2);
    }
  }
}
