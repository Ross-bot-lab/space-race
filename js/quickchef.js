// quickchef.js: the QUICK CHEF mini game (played at the Canteen).
// An order ticket shows 3 ingredients. Press them in the same order to cook
// the dish. Cook as many meals as you can before the time runs out!

const QuickChef = (function () {
  const TIME_NORMAL = 30;      // seconds to cook
  const TIME_HUNGRY = 24;      // a hungry chef works slower, so less time
  const DISH_SIZE = 3;         // ingredients in each order

  // The four ingredients: name, key to press, colour, and a tiny pixel picture
  const INGREDIENTS = [
    { name: 'POTATO',  key: '1', color: '#c8a165', sprite: ['.XX.', 'XXXX', 'XXXX', '.XX.'] },
    { name: 'CARROT',  key: '2', color: '#ff8c42', sprite: ['.GG.', '.XX.', '.XX.', '..X.'] },
    { name: 'MEAT',    key: '3', color: '#d7263d', sprite: ['XXX.', 'XXXX', 'XXXX', '.XWW'] },
    { name: 'CABBAGE', key: '4', color: '#3ddc84', sprite: ['.XX.', 'XGXX', 'XXGX', '.XX.'] },
  ];

  const timerEl = document.getElementById('timer');
  const qualityEl = document.getElementById('quality');

  let running = false, time = 0, timeLimit = TIME_NORMAL;
  let order = [], step = 0, meals = 0, flash = 0, flashColor = '#3ddc84';
  let steam = [];
  let options = {};

  function newOrder() {
    order = [];
    for (let i = 0; i < DISH_SIZE; i++) order.push(Math.floor(Math.random() * INGREDIENTS.length));
    step = 0;
  }

  // ---------- Controls: keys 1-4 or the four buttons ----------
  function press(index) {
    if (!running) return;
    if (index === order[step]) {
      step += 1;
      if (step === DISH_SIZE) {          // dish done!
        meals += 1;
        flash = 0.3;
        flashColor = '#3ddc84';
        for (let i = 0; i < 6; i++) steam.push({ x: 74 + Math.random() * 12, y: 78, life: 1 });
        newOrder();
      }
    } else {                             // wrong ingredient: the dish is spoiled
      flash = 0.3;
      flashColor = '#d7263d';
      newOrder();
    }
  }
  document.addEventListener('keydown', (e) => {
    const i = ['1', '2', '3', '4'].indexOf(e.key);
    if (i >= 0 && running) { e.preventDefault(); press(i); }
  });
  document.querySelectorAll('#chefControls button').forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i); });
  });

  // ---------- Start / finish ----------
  // opts.hungry: true if the chef is hungry (less time)
  // opts.onFinish(meals): called with how many meals you cooked
  function start(opts) {
    options = opts;
    running = false;
    timeLimit = (opts.hungry ? TIME_HUNGRY : TIME_NORMAL) + ((opts.skill || 3) - 3) * 3;   // better chefs: more time
    time = 0;
    meals = 0;
    showDialog(opts.title || 'QUICK CHEF',
      howToPlay([
        'The order ticket shows <b>3 ingredients</b>.',
        'Press them in the same order, from left to right. Use keys <b>1 2 3 4</b> or the coloured buttons.',
        'Each finished dish is one meal for your crew.',
        '<span class="red">A wrong ingredient spoils the dish</span>, and you start a new one.',
      ], (c) => {
        c.fillStyle = '#f5f0e6'; c.fillRect(8, 3, 48, 18);           // the ticket
        INGREDIENTS.slice(0, 3).forEach((ing, i) => {
          const colors = { X: ing.color, G: '#3ddc84', W: '#ffffff' };
          ing.sprite.forEach((row, r) => [...row].forEach((ch, col) => {
            if (colors[ch]) { c.fillStyle = colors[ch]; c.fillRect(14 + i * 14 + col * 2, 6 + r * 2, 2, 2); }
          }));
        });
        c.fillStyle = '#ffd166'; c.fillRect(13, 15, 10, 2);         // the next one to press
      }) +
      (opts.hungry ? '<p class="red">Your chef is hungry or unhappy and works slower: less time!</p>' : '') +
      `<p class="sky">You have ${timeLimit} seconds.</p>`,
      [{ label: 'START COOKING', onClick: begin }]);
  }

  function begin() {
    hideDialog();
    document.getElementById('hudTitle').textContent = 'CANTEEN: QUICK CHEF';
    running = true;
    time = 0;
    meals = 0;
    steam = [];
    newOrder();
  }

  function finish() {
    running = false;
    options.onFinish(meals);
  }

  function update(dt) {
    if (flash > 0) flash -= dt;
    for (const s of steam) { s.y -= 12 * dt; s.life -= dt; }
    steam = steam.filter((s) => s.life > 0);
    if (!running) return;
    time += dt;
    if (time >= timeLimit) finish();
  }

  // ---------- Draw ----------
  function drawIngredient(ing, x, y, size) {
    const colors = { X: ing.color, G: '#3ddc84', W: '#f5f0e6' };
    drawSprite(ing.sprite, colors, x, y, size);
  }

  function draw() {
    // Kitchen wall and tiled floor
    ctx.fillStyle = '#3b2f2a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#463830';
    for (let y = 0; y < 70; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) ctx.fillRect(x, y, 6, 6);
    ctx.fillStyle = '#2a211d';
    ctx.fillRect(0, 70, W, H - 70);

    // The order ticket
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(40, 14, 80, 30);
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(41, 15, 78, 28);
    for (let i = 0; i < DISH_SIZE; i++) {
      const x = 48 + i * 24, y = 21;
      if (running && i < step) {                       // already added: ticked off
        ctx.fillStyle = '#3ddc84';
        ctx.fillRect(x, y, 16, 16);
      } else if (running && i === step) {              // the next one: highlighted
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(x - 1, y - 1, 18, 18);
        ctx.fillStyle = '#f5f0e6';
        ctx.fillRect(x, y, 16, 16);
      }
      if (running) drawIngredient(INGREDIENTS[order[i]], x, y, 4);
    }

    // Stove and pot
    ctx.fillStyle = '#5a6684';
    ctx.fillRect(56, 88, 48, 22);
    ctx.fillStyle = '#ff8c42';
    ctx.fillRect(66, 86, 28, 2);                       // flames under the pot
    ctx.fillStyle = '#8a8fb0';
    ctx.fillRect(64, 72, 32, 14);                      // pot
    ctx.fillStyle = '#4a4f72';
    ctx.fillRect(62, 72, 36, 3);
    ctx.fillStyle = flash > 0 ? flashColor : '#c8a165';
    ctx.fillRect(66, 75, 28, 3);                       // the stew inside
    ctx.fillStyle = '#e8e6ff';
    for (const s of steam) ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);

    // Meals cooked so far, shown as little bowls on a shelf
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(110, 60, 44, 2);
    for (let i = 0; i < Math.min(meals, 10); i++) {
      ctx.fillStyle = '#e8e6ff';
      ctx.fillRect(112 + (i % 5) * 8, 55 - Math.floor(i / 5) * 6, 6, 4);
      ctx.fillStyle = '#c8a165';
      ctx.fillRect(113 + (i % 5) * 8, 55 - Math.floor(i / 5) * 6, 4, 1);
    }

    timerEl.textContent = running ? Math.ceil(timeLimit - time) : timeLimit;
    qualityEl.textContent = `MEALS ${meals}`;
  }

  return { start, update, draw };
})();
