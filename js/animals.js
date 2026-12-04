// animals.js: the ANIMAL KENNEL and the space animals.
// Before people fly, animals go first, just like in real history: the Soviet
// Union flew dogs, the USA flew monkeys, and both sides flew mice.
// Feed your animals, train them in the Spinning Chair (Calm Pet mini game),
// then pick ANIMAL FLIGHT in the Hangar. In this game they always come home safe.

const ANIMAL_SPRITES = {
  dog: {          // a white space dog with brown patches, a red collar and a wagging tail
    rows: [
      '........OO..',
      '.......OBbO.',
      '.......OWWWO',
      '.O....OWKWwN',
      'OwO..ORRWwO.',
      '.OWOOBBWWWO.',
      '..OWBBWWWsO.',
      '..OWsOOOWsO.',
      '..OO....OO..',
    ],
    colors: { O: '#1a1426', W: '#f5f0e6', w: '#d8d0c0', s: '#b8ac98', B: '#a0682f', b: '#c8884a',
              K: '#1a1426', N: '#3a2418', R: '#d7263d' },
  },
  monkey: {       // a brown monkey with a tan face, rosy cheeks and a curly tail
    rows: [
      '...OOOO...',
      '..OBbbBO..',
      'OOBTTTTBOO',
      'OpBKTTKBpO',
      'OOBrTTrBOO',
      '..OTmmTO..',
      '.OBBTTBBO.',
      'OBOBTTBOBO',
      'O.OBssBO.O',
      '..OBOOBOB.',
      '..OO..OOB.',
    ],
    colors: { O: '#1a1426', B: '#8a5a3a', b: '#a8784e', s: '#6a4428', T: '#e8c39a', K: '#1a1426',
              p: '#ff9fb2', r: '#e8a08a', m: '#7a3a3a' },
  },
  mouse: {        // a grey mouse with pink ears, a shiny eye and a long tail
    rows: [
      '.OO.......',
      'OPpO......',
      'OGhGOOOO..',
      'KGGhhGGGO.',
      'NGGGGGGsGO',
      '.OOsOOsOOP',
    ],
    colors: { O: '#1a1426', G: '#b8bcc8', h: '#dfe2ea', s: '#8a8fa0', P: '#ff9fb2', p: '#ffd0da',
              K: '#1a1426', N: '#ff6b8a' },
  },
};
function drawAnimal(c, kind, x, y, size = 1) {
  const s = ANIMAL_SPRITES[kind];
  Sprites.paint(c, s.rows, s.colors, x, y, size);
}

// Your animals. The Soviet side has dogs, the USA has monkeys, both have a mouse.
const ANIMAL_TEAMS = {
  ussr: [{ name: 'BELKA', kind: 'dog' }, { name: 'STRELKA', kind: 'dog' }, { name: 'PIP', kind: 'mouse' }],
  usa:  [{ name: 'HAM', kind: 'monkey' }, { name: 'BAKER', kind: 'monkey' }, { name: 'PIP', kind: 'mouse' }],
};
const KIND_WORDS = { dog: 'DOG', monkey: 'MONKEY', mouse: 'MOUSE' };
const ANIMAL_FOOD_COST = 10;       // per animal
const ANIMAL_HUNGRY_BELOW = 40;
const ANIMAL_READY_TRAINING = 50;  // training needed before an animal can fly

function makeAnimals(countryKey) {
  return ANIMAL_TEAMS[countryKey].map((a) => ({ ...a, full: 80, training: 0, flights: 0 }));
}
function animalHungry(a) { return a.full < ANIMAL_HUNGRY_BELOW; }
function animalReady(a) { return !animalHungry(a) && a.training >= ANIMAL_READY_TRAINING; }

// ---------- The Kennel ----------
function openKennel() {
  const rows = game.animals.map((a, i) => {
    const status = animalHungry(a) ? '<span class="red">HUNGRY</span>' :
      animalReady(a) ? '<span class="green">READY TO FLY</span>' : '<span class="gold">NEEDS TRAINING</span>';
    return `<div class="petRow"><span class="gold">${a.name}</span> <span class="sky">${KIND_WORDS[a.kind]}</span><br>` +
      `FOOD <span class="bar" style="width:60px"><i style="width:${a.full}%;background:${animalHungry(a) ? 'var(--red)' : 'var(--green)'}"></i></span> ` +
      `TRAINING <span class="bar" style="width:60px"><i style="width:${a.training}%;background:var(--sky)"></i></span> ` +
      `${status}${a.flights ? ` <span class="gold">&#9733; ${a.flights} flight${a.flights === 1 ? '' : 's'}</span>` : ''}</div>`;
  }).join('');
  const hungry = game.animals.filter((a) => a.full < 100);
  const feedCost = hungry.length * ANIMAL_FOOD_COST;
  showRoom('kennel', 'ANIMAL KENNEL',
    '<p class="sky">Animals fly before people do. Keep them fed, train them in the Spinning Chair, ' +
    'then pick ANIMAL FLIGHT in the Hangar.</p>' + rows +
    `<p>Training needs a fed animal and 1 action. Training ${ANIMAL_READY_TRAINING}% or more = ready to fly.</p>`,
    [
      { label: hungry.length ? `FEED ALL (${game.me.money(feedCost)})` : "ALL FED", disabled: !hungry.length || game.budget < feedCost, onClick: feedAnimals },
      { label: 'TRAIN', disabled: game.ap < 1, onClick: chooseTrainee },
      { label: 'LEAVE', onClick: hideDialog },
    ]);
}

function feedAnimals() {
  const hungry = game.animals.filter((a) => a.full < 100);
  game.budget -= hungry.length * ANIMAL_FOOD_COST;
  for (const a of hungry) a.full = 100;
  renderTopBar();
  openKennel();
}

function chooseTrainee() {
  showDialog('WHO TRAINS TODAY?',
    '<p>Pick an animal for the Spinning Chair. Hungry animals get scared more easily, so feed them first!</p>',
    game.animals.map((a) => ({ label: a.name, onClick: () => trainAnimal(a) }))
      .concat([{ label: 'BACK', onClick: openKennel }]));
}

function trainAnimal(a) {
  game.ap -= 1;
  setMode('calm');
  CalmPet.start({
    animal: a,
    hungry: animalHungry(a),
    onFinish: (score) => {
      const before = a.training;
      a.training = Math.max(a.training, score);
      a.full = Math.max(0, a.full - 15);
      setMode('room');
      showDialog('TRAINING DONE',
        `<p>${a.name} stayed <span class="gold">${score}%</span> calm in the Spinning Chair.</p>` +
        (a.training > before ? `<p class="green">Training is now ${a.training}%!</p>` : `<p>Training stays at ${a.training}% (beat it next time).</p>`) +
        (animalReady(a) ? `<p class="green">${a.name} is ready to fly! Go to the Hangar.</p>` :
          a.training >= ANIMAL_READY_TRAINING ? `<p class="gold">${a.name} is trained, but hungry. Feed them before a flight.</p>` :
          `<p class="sky">${a.name} needs ${ANIMAL_READY_TRAINING}% to be ready to fly.</p>`) +
        `<p style="opacity:0.7">${a.name} is a bit peckish after all that spinning.</p>`,
        [{ label: 'OK', onClick: hideDialog }]);
    },
  });
}

// Every season animals get hungrier
function seasonForAnimals() {
  for (const a of game.animals) a.full = Math.max(0, a.full - 25);
  const hungry = game.animals.filter(animalHungry).map((a) => a.name);
  return hungry.length ? `Hungry animals in the Kennel: ${hungry.join(', ')}.` : null;
}

// ---------- Drawing the kennel in the main room (under the left half of the window) ----------
function drawKennel() {
  const t = performance.now() / 1000;
  // a wall shelf with a little kennel and a mouse cage
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(52, 56, 27, 2);
  ctx.fillStyle = '#3a2418'; ctx.fillRect(54, 58, 2, 3); ctx.fillRect(75, 58, 2, 3);
  // the kennel: a little wooden house with a roof
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#d7263d'; ctx.fillRect(59 - i, 44 + i, 2 + i * 2, 1); }
  ctx.fillStyle = '#a0682f'; ctx.fillRect(54, 50, 12, 6);
  ctx.fillStyle = '#1a1426'; ctx.fillRect(57, 52, 6, 4);
  // the animal peeking out
  const first = game && game.animals[0];
  if (first) {
    const peek = Math.floor(t * 0.7) % 3 === 0 ? 0 : 1;
    ctx.fillStyle = first.kind === 'dog' ? '#f5f0e6' : '#8a5a3a';
    ctx.fillRect(58, 52 + peek, 4, 3);
    ctx.fillStyle = '#1a1426'; ctx.fillRect(59, 53 + peek, 1, 1); ctx.fillRect(61, 53 + peek, 1, 1);
    if (first.kind === 'monkey') { ctx.fillStyle = '#e8c39a'; ctx.fillRect(59, 54 + peek, 2, 1); }
  }
  // the mouse cage with a wheel
  ctx.fillStyle = '#8a8fb0'; ctx.fillRect(68, 47, 10, 9);
  ctx.fillStyle = '#1b1240'; ctx.fillRect(69, 48, 8, 7);
  ctx.fillStyle = '#8a8fb0'; for (let x = 70; x < 77; x += 2) ctx.fillRect(x, 48, 1, 7);
  const spin = Math.floor(t * 6) % 2;
  ctx.fillStyle = '#ffd166'; ctx.fillRect(71, 50, 4, 4);
  ctx.fillStyle = '#1b1240'; ctx.fillRect(72 + spin, 51, 1, 2);
  ctx.fillStyle = '#b8bcc8'; ctx.fillRect(72, 53, 2, 1);
  // a hungry animal shows a little red bowl
  if (game && game.animals.some(animalHungry) && Math.floor(t * 2) % 2) {
    ctx.fillStyle = '#d7263d'; ctx.fillRect(66, 54, 3, 2);
  }
}
