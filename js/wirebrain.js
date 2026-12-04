// wirebrain.js: the WIRE THE BRAIN mini game (builds the guidance computer).
// The board is full of wire pieces. Click a piece to turn it.
// Turn them so the power from the battery reaches EVERY wire before time runs out.

const WireBrain = (function () {
  // Numbers you can tweak
  const COLS = 5;              // board width in tiles
  const ROWS = 4;              // board height in tiles
  const TILE = 18;             // tile size in canvas pixels
  const TIME_NORMAL = 90;      // seconds
  const TIME_HUNGRY = 70;      // a hungry engineer works slower, so less time
  let TIME_LIMIT = TIME_NORMAL;
  const LEFT = Math.floor((W - COLS * TILE) / 2) + 6;   // where the board starts
  const TOP = 28;
  const SOURCE_ROW = 1;        // the battery plugs into the left of this row

  // Each tile stores its wire ends as a number made of these "bits":
  const N = 1, E = 2, S = 4, Wst = 8;   // north, east, south, west
  const DIRS = [
    { bit: N, dx: 0, dy: -1, opposite: S },
    { bit: E, dx: 1, dy: 0, opposite: Wst },
    { bit: S, dx: 0, dy: 1, opposite: N },
    { bit: Wst, dx: -1, dy: 0, opposite: E },
  ];

  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let tiles = [];      // tiles[row][col] = wire ends of that tile
  let lit = [];        // lit[row][col] = true if power reaches it
  let running = false, time = 0, cursor = { col: 0, row: SOURCE_ROW };
  let options = {}, solvedAt = null;

  // Turn a tile a quarter turn clockwise: N->E->S->W->N
  function rotate(mask) { return ((mask << 1) | (mask >> 3)) & 15; }

  // ---------- Making a new puzzle ----------
  // We build a random "tree" of wires that connects every tile (so it can
  // always be solved), then twist every tile to a random angle.
  function makePuzzle() {
    tiles = [];
    for (let r = 0; r < ROWS; r++) tiles.push(new Array(COLS).fill(0));
    const visited = tiles.map((row) => row.map(() => false));
    const stack = [{ col: 0, row: SOURCE_ROW }];
    visited[SOURCE_ROW][0] = true;
    while (stack.length > 0) {
      const here = stack[stack.length - 1];
      const options = DIRS.filter((d) => {
        const c = here.col + d.dx, r = here.row + d.dy;
        return c >= 0 && c < COLS && r >= 0 && r < ROWS && !visited[r][c];
      });
      if (options.length === 0) { stack.pop(); continue; }
      const d = options[Math.floor(Math.random() * options.length)];
      const next = { col: here.col + d.dx, row: here.row + d.dy };
      tiles[here.row][here.col] |= d.bit;
      tiles[next.row][next.col] |= d.opposite;
      visited[next.row][next.col] = true;
      stack.push(next);
    }
    tiles[SOURCE_ROW][0] |= Wst;          // the wire that plugs into the battery
    // Twist every tile randomly (and make sure it isn't solved already)
    do {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const turns = Math.floor(Math.random() * 4);
          for (let t = 0; t < turns; t++) tiles[r][c] = rotate(tiles[r][c]);
        }
      }
      updatePower();
    } while (countLit() === COLS * ROWS);
  }

  // ---------- Which tiles have power? ----------
  // Start at the battery and follow every wire that joins up on both sides.
  function updatePower() {
    lit = tiles.map((row) => row.map(() => false));
    if (!(tiles[SOURCE_ROW][0] & Wst)) return;   // not plugged into the battery
    const queue = [{ col: 0, row: SOURCE_ROW }];
    lit[SOURCE_ROW][0] = true;
    while (queue.length > 0) {
      const here = queue.shift();
      for (const d of DIRS) {
        if (!(tiles[here.row][here.col] & d.bit)) continue;
        const c = here.col + d.dx, r = here.row + d.dy;
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS || lit[r][c]) continue;
        if (tiles[r][c] & d.opposite) { lit[r][c] = true; queue.push({ col: c, row: r }); }
      }
    }
  }
  function countLit() { return lit.flat().filter(Boolean).length; }

  // ---------- Controls: click/tap a tile, or arrow keys + space ----------
  canvas.addEventListener('pointerdown', (e) => {
    if (!running) return;
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width * W;   // turn screen position into canvas pixels
    const y = (e.clientY - box.top) / box.height * H;
    const col = Math.floor((x - LEFT) / TILE), row = Math.floor((y - TOP) / TILE);
    if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
      cursor = { col, row };
      turnTile(col, row);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!running) return;
    if (e.key === 'ArrowLeft') cursor.col = Math.max(0, cursor.col - 1);
    else if (e.key === 'ArrowRight') cursor.col = Math.min(COLS - 1, cursor.col + 1);
    else if (e.key === 'ArrowUp') cursor.row = Math.max(0, cursor.row - 1);
    else if (e.key === 'ArrowDown') cursor.row = Math.min(ROWS - 1, cursor.row + 1);
    else if (e.key === ' ' || e.key === 'Enter') turnTile(cursor.col, cursor.row);
    else return;
    e.preventDefault();
  });

  function turnTile(col, row) {
    tiles[row][col] = rotate(tiles[row][col]);
    updatePower();
    if (countLit() === COLS * ROWS) {
      solvedAt = time;
      running = false;
      setTimeout(finish, 900);           // a short pause to enjoy the lights
    }
  }

  // ---------- Start / finish ----------
  function start(opts) {
    options = opts;
    TIME_LIMIT = (opts.hungry ? TIME_HUNGRY : TIME_NORMAL) + ((opts.skill || 3) - 3) * 10;   // better builders: more time
    running = false;
    time = 0;
    solvedAt = null;
    makePuzzle();
    showDialog(opts.title || 'WIRE THE BRAIN',
      (opts.intro || '') + howToPlay([
        'Click or tap a wire piece to turn it. (Or use the <b>arrow keys</b> and <b>SPACE</b>.)',
        'Power comes from the battery on the left. It flows into a piece only when the wires <span class="gold">touch end to end</span>.',
        'Lit pieces turn <span class="gold">yellow</span> and pass the power on to the next piece.',
        'Light up <span class="gold">all 20 pieces</span> to win. Faster is better!',
      ], (c) => {
        c.fillStyle = '#ffd166'; c.fillRect(2, 7, 8, 10);           // battery
        c.fillStyle = '#b8860b'; c.fillRect(2, 7, 8, 3);
        for (let i = 0; i < 4; i++) {                                // four tiles in a row
          const x = 12 + i * 12;
          c.fillStyle = '#16402f'; c.fillRect(x, 6, 11, 12);
        }
        c.fillStyle = '#ffd166';                                     // three lit, joined up
        c.fillRect(10, 11, 35, 2);
        c.fillStyle = '#5c6b78';                                     // the last one points the wrong way
        c.fillRect(53, 6, 2, 6);
        c.fillStyle = '#ffffff';                                     // a turn arrow over it
        c.fillRect(56, 2, 4, 1); c.fillRect(59, 2, 1, 3); c.fillRect(58, 4, 3, 1);
      }) +
      (opts.hungry ? '<p class="red">Your engineer is hungry or unhappy and works slower: less time!</p>' : '') +
      `<p class="sky">You have ${TIME_LIMIT} seconds.</p>`,
      [{ label: 'START WIRING', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = options.hudTitle || 'GUIDANCE: WIRE THE BRAIN';
    running = true;
    time = 0;
  }

  function finish() {
    running = false;
    let quality;
    if (solvedAt !== null) {
      quality = Math.round(50 + 50 * (1 - solvedAt / TIME_LIMIT));   // 50% to 100%
    } else {
      quality = Math.round(40 * countLit() / (COLS * ROWS));        // up to 40% if unfinished
    }
    options.onFinish(quality, solvedAt !== null);
  }

  function update(dt) {
    if (!running) return;
    time += dt;
    if (time >= TIME_LIMIT) finish();
  }

  // ---------- Draw ----------
  function draw() {
    // A green circuit board background
    ctx.fillStyle = '#0b2219';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#123a2b';
    for (let y = 2; y < H; y += 6) for (let x = (y % 12 === 2 ? 2 : 5); x < W; x += 6) ctx.fillRect(x, y, 1, 1);

    // The battery on the left
    const by = TOP + SOURCE_ROW * TILE + TILE / 2;
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(LEFT - 20, by - 7, 12, 14);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(LEFT - 19, by - 6, 10, 12);
    ctx.fillStyle = '#b8860b';
    ctx.fillRect(LEFT - 19, by - 6, 10, 3);
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(LEFT - 15, by + 1, 3, 1);      // a little "+" sign
    ctx.fillRect(LEFT - 14, by, 1, 3);
    ctx.fillStyle = '#ffd166';                  // battery lead
    ctx.fillRect(LEFT - 8, by - 1, 8, 2);

    // The tiles
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = LEFT + c * TILE, y = TOP + r * TILE;
        ctx.fillStyle = '#071811';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#16402f';
        ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
        const mask = tiles[r][c];
        const on = lit[r][c];
        const color = on ? '#ffd166' : '#5c6b78';
        const cx = x + TILE / 2, cy = y + TILE / 2;
        ctx.fillStyle = color;
        if (mask & N) ctx.fillRect(cx - 1, y + 1, 2, TILE / 2);
        if (mask & S) ctx.fillRect(cx - 1, cy, 2, TILE / 2 - 1);
        if (mask & E) ctx.fillRect(cx, cy - 1, TILE / 2 - 1, 2);
        if (mask & Wst) ctx.fillRect(x + 1, cy - 1, TILE / 2, 2);
        // A dead end is a chip on the computer: it lights up when powered
        const ends = [N, E, S, Wst].filter((b) => mask & b).length;
        if (ends === 1) {
          ctx.fillStyle = '#0b0f1a';
          ctx.fillRect(cx - 4, cy - 4, 8, 8);
          ctx.fillStyle = on ? '#9be7ff' : '#2a3442';
          ctx.fillRect(cx - 3, cy - 3, 6, 6);
          if (on) { ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2, cy - 2, 2, 2); }
        } else {
          ctx.fillRect(cx - 2, cy - 2, 4, 4);     // a solder blob in the middle
        }
      }
    }

    // The cursor (for keyboard players)
    if (running) {
      ctx.strokeStyle = '#9be7ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(LEFT + cursor.col * TILE + 0.5, TOP + cursor.row * TILE + 0.5, TILE - 1, TILE - 1);
    }

    // Words on top
    const left = running ? Math.ceil(TIME_LIMIT - time) : (solvedAt !== null ? Math.ceil(TIME_LIMIT - solvedAt) : TIME_LIMIT);
    timerEl.textContent = left;
    qualityEl.textContent = `POWERED ${countLit()}/${COLS * ROWS}`;
  }

  return { start, update, draw };
})();
