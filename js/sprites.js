// sprites.js: all the pixel-art characters, rocket parts and rockets.
// Each sprite is a list of strings: one letter = one pixel, '.' = empty.
// Every draw function takes "c", the canvas drawing context to paint on.

const Sprites = (function () {
  // Paint a sprite. size = how many screen pixels each sprite pixel uses.
  function paint(c, rows, colors, x, y, size = 1) {
    for (let r = 0; r < rows.length; r++) {
      for (let col = 0; col < rows[r].length; col++) {
        const ch = rows[r][col];
        if (ch === '.' || !colors[ch]) continue;
        c.fillStyle = colors[ch];
        c.fillRect(x + col * size, y + r * size, size, size);
      }
    }
  }

  // ---------- PEOPLE (12 x 20) ----------
  // K outline, H hair, S skin, E eyes, m mouth, C clothes, P trousers,
  // B boots, R red, W white, G goggles, F country patch
  // Extra detail letters: h hair shine, r rosy cheeks, n nose, s neck shadow,
  // L collar, z zip/buttons, c clothes shadow, k belt, u buckle, q trouser shadow, b boot shine
  const BODY = [
    '...KKKKKK...',
    '..KHHhhHHK..',
    '.KHhHHHHHHK.',
    '.KHSSSSSSHK.',
    '.KSSESSESSK.',
    '.KrSSnSSSrK.',
    '..KSSmmSSK..',
    '...KKssKK...',
    '..KCLCCLcK..',
    '.KFCCzCCccK.',
    'KCcKCzCcKCcK',
    'KCcKCzCcKCcK',
    'KCcKkukkKCcK',
    'KSSKCCCcKSSK',
    '.KKKPPPqKKK.',
    '...KPqPqK...',
    '...KPqPqK...',
    '...KqKKqK...',
    '...KBKKBK...',
    '..KbBKKbBK..',
  ];

  // A darker (f < 1) or lighter (f > 1) version of a colour like '#ff8c42'
  function shade(hex, f) {
    if (!hex || hex[0] !== '#' || hex.length !== 7) return hex;
    const ch = (i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f + (f > 1 ? 20 : 0))));
    return '#' + [1, 3, 5].map((i) => ch(i).toString(16).padStart(2, '0')).join('');
  }

  // Swap some rows of the body for a role's special look
  function withRows(base, changes) {
    const rows = [...base];
    for (const [i, row] of Object.entries(changes)) rows[i] = row;
    return rows;
  }

  // What each job wears on the ground
  const OUTFITS = {
    pilot: {        // brown leather flying jacket, goggles on the forehead
      rows: { 3: '.KHGGHHGGHK.' },
      colors: { C: '#8a5a3a', P: '#4a4f72', G: '#9be7ff' },
    },
    astronaut: {    // orange flight suit
      rows: {},
      colors: { C: '#ff8c42', P: '#ff8c42' },
    },
    engineer: {     // red overalls with a yellow tool belt
      rows: { 14: '.KKKYYYYKKK.' },
      colors: { C: '#d7263d', P: '#d7263d', Y: '#ffd166' },
    },
    doctor: {       // pale blue scrubs with a red cross
      rows: { 9: '.KFCCRRCCCK.', 10: 'KCCKRRRRKCCK', 11: 'KCCKCRRCKCCK' },
      colors: { C: '#9be7ff', P: '#9be7ff', R: '#d7263d' },
    },
    chef: {         // white jacket, chef's hat, checked trousers
      rows: { 0: '..KWWWWWWK..', 1: '.KWWWWWWWWK.', 2: '.KKKKKKKKKK.', 15: '...KPpPpK...', 16: '...KpPpPK...' },
      colors: { C: '#f5f0e6', P: '#4a4f72', p: '#c9cde0', W: '#ffffff' },
    },
  };

  // Spacesuit: helmet with a gold visor, a stripe in the job's colour
  const SPACESUIT = withRows(BODY, {
    0: '...KKKKKK...',
    1: '..KWWWWWWK..',
    2: '.KWVVVVVVWK.',
    3: '.KWVhVVVVWK.',
    4: '.KWVVVVVVWK.',
    5: '.KWWVVVVWWK.',
    6: '..KWWWWWWK..',
    7: '..KKWWWWKK..',
    8: '..KWWWWWWK..',
    9: '.KFWWWWWWWK.',
    11: 'KWWKJJJJKWWK',
    12: 'KWWKWWWWKWWK',
    13: 'KggKWWWWKggK',
    14: '.KKKWWWWKKK.',
  });

  const JOB_COLORS = { pilot: '#8a5a3a', astronaut: '#ff8c42', engineer: '#d7263d', doctor: '#9be7ff', chef: '#f5f0e6' };

  // look = { job, skin, hair, country: 'usa' | 'ussr', suit: true for spacesuit, long: true for long hair }
  // anim = { blink, step } to make them come alive (step: 0 standing, 1 or 2 walking)
  function drawPerson(c, look, x, y, size = 1, anim = {}) {
    const flag = look.country === 'usa' ? '#3b6dff' : '#d7263d';
    const base = { K: '#1a1426', S: look.skin, E: '#1a1426', m: '#a0524a', H: look.hair, B: '#3a2a20', F: flag };
    let rows, colors;
    if (look.suit) {
      rows = SPACESUIT;
      colors = { ...base, C: '#e8e6ff', P: '#e8e6ff', W: '#e8e6ff', V: '#ffd166', h: '#fff3b0',
                 J: JOB_COLORS[look.job], g: '#8a8fb0', B: '#8a8fb0' };
    } else {
      const o = OUTFITS[look.job];
      rows = withRows(BODY, o.rows);
      colors = { ...base, ...o.colors };
      if (look.job === 'pilot' && look.country === 'ussr') {
        // Soviet pilot: a leather flying cap with ear flaps instead of goggles
        rows = withRows(BODY, { 1: '..KLLLLLLK..', 2: '.KLLLLLLLLK.', 3: '.KLSSSSSSLK.', 4: '.KLSESSESLK.', 5: '.KLSSSSSSLK.' });
        colors.L = '#6a4428';
      }
    }
    // Shading: work out darker and lighter shades of each colour automatically
    colors = { h: shade(colors.H, 1.35), r: '#e8908a', n: shade(colors.S, 0.85), s: shade(colors.S, 0.75),
               L: shade(colors.C, 1.25), z: shade(colors.C, 0.7), c: shade(colors.C, 0.78), k: '#2a2030',
               u: '#ffd166', q: shade(colors.P, 0.75), b: '#6a5a50', ...colors };
    if (look.job === 'pilot' && look.country === 'ussr' && !look.suit) colors.L = '#6a4428';
    if (look.long && !look.suit) {
      // longer hair that falls past the ears to the shoulders
      rows = withRows(rows, { 4: '.KHSESSESHK.', 5: '.KHSSSSSSHK.', 6: 'KHHSSmmSSHHK', 7: 'KHHKKSSKKHHK', 8: '.KH' + rows[8].slice(3, 9) + 'HK.' });
    }
    // Walking: two stride poses for the legs (step 1 and step 2), 0 = standing
    if (anim.step === 1) rows = withRows(rows, { 16: '..KPPKKPPK..', 17: '.KPPK..KPK..', 18: '.KBK...KBK..', 19: 'KBBK...KBBK.' });
    if (anim.step === 2) rows = withRows(rows, { 16: '..KPPKKPPK..', 17: '..KPK..KPPK.', 18: '..KBK...KBK.', 19: '.KBBK...KBBK' });
    if (anim.blink) rows = withRows(rows, { 4: rows[4].replace(/E/g, 'S') });
    paint(c, rows, colors, x, y, size);
  }

  // A little green cloud: someone has farted!
  function drawFart(c, x, y, t, size = 1) {
    c.fillStyle = '#7fbf3f';
    const puff = [[0, 0], [2, -1], [1, 1], [3, 1], [-1, 2], [2, 3]];
    for (const [dx, dy] of puff) {
      const drift = Math.floor(t * 4);
      c.fillRect(x + (dx - drift) * size, y + (dy - drift) * size, size * 2, size * 2);
    }
  }

  // A speech bubble with dots, for crew chatting
  function drawChat(c, x, y, t, size = 1) {
    c.fillStyle = '#1a1426';
    c.fillRect(x - size, y - size, 12 * size, 8 * size);
    c.fillStyle = '#ffffff';
    c.fillRect(x, y, 10 * size, 6 * size);
    c.fillRect(x + 2 * size, y + 6 * size, 2 * size, 2 * size);
    c.fillStyle = '#1a1426';
    const dots = 1 + Math.floor(t * 3) % 3;
    for (let i = 0; i < dots; i++) c.fillRect(x + (2 + i * 3) * size, y + 2 * size, 2 * size, 2 * size);
  }

  // ---------- PARTS: Mk1, Mk2, Mk3 ----------
  const PARTS = {
    engine: [
      { // Mk1: plain steel bell
        rows: [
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
        ],
        colors: { O: '#8a8fb0', L: '#d9dcf0', D: '#4a4f72' },
      },
      { // Mk2: bigger, with gold fuel pipes
        rows: [
          '...OOOOOOOOOO...',
          '...OLLLLLLLLO...',
          '...OLOOLLOOLO...',
          '...OLLLLLLLLO...',
          '....OOOOOOOO....',
          '.....OYDDYO.....',
          '....OYDDDDYO....',
          '...ODDDLDDDDO...',
          '..ODDDDLDDDDDO..',
          '.ODDDDDLDDDDDDO.',
          'ODDDDDDLDDDDDDDO',
          'ODDDDDDLDDDDDDDO',
          'OOOOOOOOOOOOOOOO',
        ],
        colors: { O: '#6d7a9c', L: '#e8e6ff', D: '#3a4560', Y: '#ffd166' },
      },
      { // Mk3: sleek, polished and gold
        rows: [
          '.....OOOOOO.....',
          '....OYYYYYYO....',
          '....OYOOOOYO....',
          '....OYYYYYYO....',
          '.....OOOOOO.....',
          '......OLLO......',
          '.....OLLLLO.....',
          '....OLLDDLLO....',
          '...OLLDDDDLLO...',
          '..OLLDDDDDDLLO..',
          '.OLLDDDDDDDDLLO.',
          'OLLDDDDDDDDDDLLO',
          'OOOOOOOOOOOOOOOO',
        ],
        colors: { O: '#4a4f72', L: '#e8e6ff', D: '#6a4cff', Y: '#ffd166' },
      },
    ],
    guidance: [
      { // Mk1: a metal box of glowing vacuum tubes
        rows: [
          'OOOOOOOOOOOOOOOO',
          'OMMMMMMMMMMMMMMO',
          'OMTTMMTTMMTTMMMO',
          'OMTTMMTTMMTTMDMO',
          'OMMMMMMMMMMMMMMO',
          'OMDDMMRMGMYMMMMO',
          'OMMMMMMMMMMMMMMO',
          'OOOOOOOOOOOOOOOO',
        ],
        colors: { O: '#1a1426', M: '#5a6684', T: '#ff8c42', D: '#c9cde0', R: '#d7263d', G: '#3ddc84', Y: '#ffd166' },
      },
      { // Mk2: a green circuit board of transistors
        rows: [
          'OOOOOOOOOOOOOOOO',
          'ONNNNNNNNNNNNNNO',
          'ONKKNKKNKKNKKNNO',
          'ONKKNKKNKKNKKNNO',
          'ONNYNNYNNYNNYNNO',
          'ONRNGNYNRNGNYNNO',
          'ONNNNNNNNNNNNNNO',
          'OOOOOOOOOOOOOOOO',
        ],
        colors: { O: '#1a1426', N: '#1f5c3d', K: '#0b0f1a', Y: '#ffd166', R: '#d7263d', G: '#3ddc84' },
      },
      { // Mk3: a small computer with a screen
        rows: [
          'OOOOOOOOOOOOOOOO',
          'OMMMMMMMMMMMMMMO',
          'OMKKKKKKKKKKMMMO',
          'OMKGGKKGKKKKMRMO',
          'OMKKKGKKKGGKMGMO',
          'OMKKKKKKKKKKMYMO',
          'OMMMMMMMMMMMMMMO',
          'OOOOOOOOOOOOOOOO',
        ],
        colors: { O: '#1a1426', M: '#c9cde0', K: '#0b0f1a', G: '#3ddc84', R: '#d7263d', Y: '#ffd166' },
      },
    ],
    tank: [
      { // Mk1: riveted steel
        rows: [
          '...OOOOOOOOOO...',
          '..OLLLLLLLLLLO..',
          '.OSSSSSSSSSSSSO.',
          '.OSrSSSSSSSSrSO.',
          '.OSSSSSSSSSSSSO.',
          '.OSSSSSSSSSSSSO.',
          '.OSrSSSSSSSSrSO.',
          '.OSSSSSSSSSSSSO.',
          '.OSSSSSSSSSSSSO.',
          '.OSrSSSSSSSSrSO.',
          '.OSSSSSSSSSSSSO.',
          '..OLLLLLLLLLLO..',
          '...OOOOOOOOOO...',
        ],
        colors: { O: '#1a1426', L: '#8a8fb0', S: '#6d7a9c', r: '#c9cde0' },
      },
      { // Mk2: light aluminium with bands
        rows: [
          '...OOOOOOOOOO...',
          '..OLLLLLLLLLLO..',
          '.OAAAAAAAAAAAAO.',
          '.OBBBBBBBBBBBBO.',
          '.OAAAAAAAAAAAAO.',
          '.OAAAAAAAAAAAAO.',
          '.OBBBBBBBBBBBBO.',
          '.OAAAAAAAAAAAAO.',
          '.OAAAAAAAAAAAAO.',
          '.OBBBBBBBBBBBBO.',
          '.OAAAAAAAAAAAAO.',
          '..OLLLLLLLLLLO..',
          '...OOOOOOOOOO...',
        ],
        colors: { O: '#1a1426', L: '#c9cde0', A: '#e8e6ff', B: '#9be7ff' },
      },
      { // Mk3: wrapped in gold foil to keep the fuel super cold
        rows: [
          '...OOOOOOOOOO...',
          '..OLLLLLLLLLLO..',
          '.OGgGGgGGgGGgGO.',
          '.OGGGgGGGgGGGGO.',
          '.OgGGGGgGGGGgGO.',
          '.OGGgGGGGgGGGGO.',
          '.OGGGGgGGGGgGGO.',
          '.OgGGGGGgGGGGgO.',
          '.OGGgGGGGGgGGGO.',
          '.OGGGGgGGGGGgGO.',
          '.OGgGGGGgGGGGGO.',
          '..OLLLLLLLLLLO..',
          '...OOOOOOOOOO...',
        ],
        colors: { O: '#1a1426', L: '#c9cde0', G: '#ffd166', g: '#fff3b0' },
      },
    ],
  };

  // part = 'engine' | 'guidance' | 'tank', mk = 1, 2 or 3
  function drawPart(c, part, mk, x, y, size = 1) {
    const p = PARTS[part][mk - 1];
    paint(c, p.rows, p.colors, x, y, size);
  }

  // ---------- ROCKETS (Era 1) ----------
  // Both work the same in the game, but they look different.
  // USA: a slim single rocket, white with black roll-pattern checks.
  // Soviet Union: a core rocket with strap-on boosters that flare at the bottom.
  // "built" says which parts to fill in, e.g. { engine: true }, or their Mk (1, 2 or 3).
  function drawRocket(c, country, x, y, built = {}, size = 1) {
    const px = (dx, dy, w, h, color) => { c.fillStyle = color; c.fillRect(x + dx * size, y + dy * size, w * size, h * size); };
    const ghost = (dx, dy, w, h) => {      // dashed outline for parts not built yet
      c.fillStyle = '#5c6b78';
      for (let i = 0; i < w; i += 3) { px(dx + i, dy, 2, 1, '#5c6b78'); px(dx + i, dy + h - 1, 2, 1, '#5c6b78'); }
      for (let i = 0; i < h; i += 3) { px(dx, dy + i, 1, 2, '#5c6b78'); px(dx + w - 1, dy + i, 1, 2, '#5c6b78'); }
    };
    if (country === 'usa') {
      // nose cone
      for (let i = 0; i < 8; i++) px(11 - i, i * 1.5, 2 + i * 2, 2, i < 2 ? '#d7263d' : '#e8e6ff');
      // guidance section
      if (built.guidance) { px(4, 12, 16, 12, '#1a1426'); px(5, 12, 14, 12, '#e8e6ff'); px(5, 12, 7, 6, '#1a1426'); px(12, 18, 7, 6, '#1a1426'); }
      else ghost(4, 12, 16, 12);
      // fuel tank: tall and white with the flag
      if (built.tank) {
        px(4, 24, 16, 30, '#1a1426'); px(5, 24, 14, 30, '#e8e6ff');
        px(5, 30, 7, 6, '#1a1426'); px(12, 42, 7, 6, '#1a1426');
        px(8, 37, 8, 4, '#c8102e'); px(8, 38, 8, 1, '#ffffff'); px(8, 37, 3, 2, '#2a3f9e');
      } else ghost(4, 24, 16, 30);
      // engine and fins
      px(0, 46, 4, 10, '#d7263d'); px(20, 46, 4, 10, '#d7263d');
      if (built.engine) { px(6, 54, 12, 2, '#4a4f72'); px(5, 56, 14, 4, '#8a8fb0'); px(4, 60, 16, 2, '#4a4f72'); }
      else ghost(5, 54, 14, 8);
    } else {
      // core nose cone
      for (let i = 0; i < 6; i++) px(13 - i, i * 2, 2 + i * 2, 2, i < 1 ? '#d7263d' : '#c9cde0');
      // guidance section
      if (built.guidance) { px(7, 12, 14, 10, '#1a1426'); px(8, 12, 12, 10, '#9aa58a'); px(8, 16, 12, 1, '#5a6650'); }
      else ghost(7, 12, 14, 10);
      // core tank
      if (built.tank) {
        px(8, 22, 12, 34, '#1a1426'); px(9, 22, 10, 34, '#9aa58a');
        px(9, 30, 10, 1, '#5a6650'); px(9, 44, 10, 1, '#5a6650');
        px(11, 34, 6, 4, '#cc0000'); px(12, 35, 2, 1, '#ffd700');
      } else ghost(8, 22, 12, 34);
      // two strap-on boosters, cone tops that flare out at the bottom
      for (const side of [0, 1]) {
        const bx = side === 0 ? 0 : 20;
        for (let i = 0; i < 26; i++) {
          const w = 3 + Math.floor(i / 6);
          const lx = side === 0 ? bx + 8 - w : bx;
          px(lx, 30 + i, w, 1, i < 3 ? '#d7263d' : '#7f8a70');
        }
      }
      if (built.engine) { px(8, 56, 12, 2, '#4a4f72'); px(7, 58, 14, 4, '#8a8fb0'); px(6, 62, 16, 1, '#4a4f72'); }
      else ghost(7, 56, 14, 7);
    }
    // Researched parts look cooler: Mk2 gets sky-blue trim, Mk3 gets gold
    const trim = (mk) => (mk >= 3 ? '#ffd166' : '#4da3ff');
    const usa = country === 'usa';
    if (built.guidance >= 2) {                // an aerial on the guidance section
      const gx = usa ? 19 : 20;
      px(gx, 6, 1, 7, '#c9cde0'); px(gx - 1, 5, 3, 1, trim(built.guidance));
      px(usa ? 6 : 9, usa ? 21 : 19, usa ? 12 : 10, 1, trim(built.guidance));
    }
    if (built.tank >= 2) {                    // bands around the tank
      for (const dy of usa ? [26, 50] : [24, 52]) px(usa ? 5 : 9, dy, usa ? 14 : 10, 2, trim(built.tank));
    }
    if (built.engine >= 2) {                  // a shiny nozzle ring
      px(usa ? 5 : 7, usa ? 57 : 59, 14, 2, trim(built.engine));
    }
  }

  return { paint, drawPerson, drawFart, drawChat, drawPart, drawRocket, PARTS, JOB_COLORS };
})();
