// space.js: shared drawing tools: the canvas, the stars, the nebula
// and a helper to draw pixel-art sprites. Other files use these.

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const W = canvas.width;   // 160 pixels wide
const H = canvas.height;  // 120 pixels tall

const SPACE_COLORS = {
  space: '#07041a',
  nebula1: '#2a1060',
  nebula2: '#0e2a5c',
  stars: ['#ffffff', '#9be7ff', '#ffd166', '#c9b6ff'],
};

// ---------- Stars ----------
const stars = [];
for (let i = 0; i < 70; i++) {
  stars.push({
    x: Math.random() * W,
    y: Math.random() * H,
    speed: 2 + Math.random() * 10,          // pixels per second
    color: SPACE_COLORS.stars[Math.floor(Math.random() * SPACE_COLORS.stars.length)],
    twinkle: Math.random() * Math.PI * 2,
  });
}

function updateStars(dt, moving) {
  for (const s of stars) {
    if (moving) s.y += s.speed * dt;        // stars drift down, so it feels like we're rising
    s.twinkle += dt * 3;
    if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
  }
}

// ---------- Nebula, drawn once onto a hidden canvas ----------
const nebula = document.createElement('canvas');
nebula.width = W;
nebula.height = H;
(function drawNebula() {
  const n = nebula.getContext('2d');
  const blobs = [
    { x: 30, y: 30, r: 34, c: SPACE_COLORS.nebula1 },
    { x: 130, y: 85, r: 40, c: SPACE_COLORS.nebula2 },
    { x: 110, y: 20, r: 22, c: SPACE_COLORS.nebula1 },
  ];
  // Dithering: fill only some pixels in a checker pattern for retro shading
  for (const b of blobs) {
    for (let y = -b.r; y <= b.r; y++) {
      for (let x = -b.r; x <= b.r; x++) {
        const d = Math.sqrt(x * x + y * y) / b.r;
        const px = Math.round(b.x + x), py = Math.round(b.y + y);
        const checker = (px + py) % 2 === 0;
        if (d < 0.55 || (d < 1 && checker && Math.random() > d)) {
          n.fillStyle = b.c;
          n.fillRect(px, py, 1, 1);
        }
      }
    }
  }
})();

// Draw the whole space background: dark sky, nebula, twinkling stars
function drawSpace() {
  ctx.fillStyle = SPACE_COLORS.space;
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(nebula, 0, 0);
  for (const s of stars) {
    if (Math.sin(s.twinkle) > -0.6) {
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
    }
  }
}

// ---------- Sprites ----------
// A sprite is a list of strings. Each letter is one pixel, '.' means empty.
// "colors" says which colour each letter is.
function drawSprite(sprite, colors, left, top, size) {
  for (let row = 0; row < sprite.length; row++) {
    for (let col = 0; col < sprite[row].length; col++) {
      const ch = sprite[row][col];
      if (ch === '.') continue;
      ctx.fillStyle = colors[ch];
      ctx.fillRect(left + col * size, top + row * size, size, size);
    }
  }
}

// The rocket engine sprite, used by Fuel Mix and on the workbench
const ENGINE = [
  '....OOOOOOOO....',
  '....OLLLLLLO....',
  '....OLOOOOLO....',
  '....OLLLLLLO....',
  '.....OOOOOO.....',
  '......ODDO......',
  '......ODDO......',
  '.....ODDDDO.....',
  '....ODDLDDDO....',
  '...ODDDLDDDDO...',
  '..ODDDDLDDDDDO..',
  '.ODDDDDLDDDDDDO.',
  'OOOOOOOOOOOOOOOO',
];
const ENGINE_COLORS = { O: '#8a8fb0', L: '#d9dcf0', D: '#4a4f72' };

// ---------- "How to play" box for the start of every mini game ----------
// steps = a list of short sentences. drawPicture(c) paints a little example
// picture onto a 64 x 24 canvas, which is shown big and blocky.
function howToPlay(steps, drawPicture) {
  let img = '';
  if (drawPicture) {
    const pic = document.createElement('canvas');
    pic.width = 64; pic.height = 24;
    const c = pic.getContext('2d');
    c.fillStyle = '#0b0f1a';
    c.fillRect(0, 0, 64, 24);
    drawPicture(c);
    img = `<img class="howPic" src="${pic.toDataURL()}" alt="">`;
  }
  return '<div class="howto"><div class="howTitle">HOW TO PLAY</div>' + img +
    '<ol>' + steps.map((s) => `<li>${s}</li>`).join('') + '</ol></div>';
}
