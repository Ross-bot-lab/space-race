// crewflight.js: sending a PERSON into space.
// Needs the CREWED CAPSULE (Research Lab) and a successful animal flight first.
// 1. Train a crew member in the Flight Simulator (Hangar: ASTRONAUT TRAINING).
// 2. Press LAUNCH and pick CREWED FLIGHT.
// 3. The flight: launch, then Earth Photos in orbit, then a Spacewalk,
//    then the parachute landing.
// If it goes wrong, you can ABORT, or the capsule's escape rocket saves
// them. They might be a little hurt, the doctor looks after them for a
// couple of seasons, and then you can try the mission again.

// How good each job is at flying (stars). Anyone else: try your luck!
const FLYER_STARS = { pilot: 4, astronaut1: 3, astronaut2: 3 };
const TRAINED_TO_FLY = 50;
const HURT_SEASONS = 2;

function crewSkill(c) { return skillOf(c, 'flying') || 3; }     // skills.js
function crewTrained(c) { return (c.trained || 0) >= TRAINED_TO_FLY; }
function crewHurt(c) { return (c.hurt || 0) > 0; }
function crewReadyToFly(c) { return crewTrained(c) && !crewHurt(c) && !isHungry(c) && !onStation(c); }
function crewedUnlocked() { return !!(game.research.done.capsule && game.done.animalFlight); }

// ---------- Training ----------
document.getElementById('trainBtn').addEventListener('click', () => { if (dialog.hidden) openTraining(); });

function openTraining() {
  const flyers = game.crew.filter((c) => FLYER_STARS[c.role]);
  const others = game.crew.filter((c) => !FLYER_STARS[c.role]);
  const rows = game.crew.map((c) =>
    `<p style="text-align:left"><span class="gold">${c.name}</span> ` +
    (crewHurt(c) ? '<span class="red">HURT: resting</span>' :
      crewTrained(c) ? `<span class="green">TRAINED ${c.trained}%</span>` :
        c.trained ? `<span class="sky">${c.trained}%</span>` : '<span style="opacity:0.7">not trained</span>') + '</p>').join('');
  showDialog('ASTRONAUT TRAINING',
    '<p class="sky">Train someone in the Flight Simulator (1 action). Score 50% or more and they can fly in the Crewed Capsule.</p>' +
    '<p>Flying stars grow with practice. Anyone else: try your luck!</p>' + rows,
    flyers.map((c) => ({
      label: `${c.name.replace('DR ', '').split(' ')[0]} ${starText(crewSkill(c))}`,
      disabled: game.ap < 1 || crewHurt(c),
      onClick: () => startTraining(c, crewSkill(c)),
    })).concat([
      { label: 'TRY YOUR LUCK', disabled: game.ap < 1,
        onClick: () => tryYourLuck('flying', others.filter((c) => !crewHurt(c)), openTraining, (c, skill) => startTraining(c, skill), 'START TRAINING') },
      { label: 'CLOSE', onClick: hideDialog },
    ]));
}

function startTraining(c, skill) {
  game.ap -= 1;
  setMode('sim');
  Simulator.start({
    person: c, skill,
    onFinish: (score) => {
      const before = c.trained || 0;
      c.trained = Math.max(before, score);
      const levelUp = practise(c, 'flying', score);
      c.full = Math.max(0, c.full - 15);
      c.jobs += 1;
      openHangar();
      showDialog('TRAINING DONE',
        `<p>${c.name} scored <span class="gold">${score}%</span> in the simulator.</p>` +
        (c.trained > before ? `<p class="green">Training is now ${c.trained}%!</p>` : `<p>Training stays at ${c.trained}%.</p>`) +
        (crewTrained(c) ? `<p class="green">${c.name} is ready to fly in the Crewed Capsule!</p>` :
          `<p class="sky">${TRAINED_TO_FLY}% is needed to fly. Try again next time!</p>`) + levelUp +
        (crewedUnlocked() ? '' : '<p style="opacity:0.8">You still need the CREWED CAPSULE (Research Lab) and a successful animal flight.</p>'),
        [{ label: 'OK', onClick: hideDialog }]);
    },
  });
}

// ---------- The crewed flight ----------
function chooseFlyer() {
  const ready = game.crew.filter(crewReadyToFly);
  showDialog('WHO FLIES?',
    '<p>Pick a trained, fed and healthy crew member.</p>' +
    (ready.length ? '' : '<p class="red">Nobody is ready! Train someone with ASTRONAUT TRAINING, and make sure they are fed.</p>'),
    ready.map((c) => ({ label: `${c.name.replace('DR ', '').split(' ')[0]} ${starText(crewSkill(c))}`, onClick: () => { hideDialog(); crewFlight(c); } }))
      .concat([{ label: 'CANCEL', onClick: hideDialog }]));
}

function crewFlight(c) {
  game.ap -= 1;
  renderTopBar();
  setMode('flight');
  Launch.countdown(() => {
    setMode('fuelmix');
    FuelMix.start({
      title: 'LIFTOFF: FUEL MIX',
      onFinish: (liftoff) => {
        setMode('flight');
        Launch.start({
          liftoff, country: game.countryKey,
          fuelBonus: ((game.parts.engine.mk || 1) - 1) * 10,
          guidance: game.parts.guidance.quality + ((game.parts.guidance.mk || 1) - 1) * 15,
          tank: game.parts.tank.quality + ((game.parts.tank.mk || 1) - 1) * 15,
          onFinish: (outcome, stats) => crewLaunchResult(outcome, stats, c),
        });
      },
    });
  });
}

function crewLaunchResult(outcome, stats, c) {
  if (outcome === 'orbit') {
    const skill = crewSkill(c);
    setMode('orbit');
    Orbit.start({
      person: c, skill,
      onFinish: (photos) => {
        setMode('walk');
        Spacewalk.start({
          person: c, skill,
          onFinish: (walk) => {
            setMode('landing');
            Landing.start({ country: game.countryKey, animal: c, onFinish: (land) => crewLanded(c, photos, walk, land) });
          },
        });
      },
    });
    return;
  }
  // Something went wrong. Everyone gets home, but the mission must be tried again.
  const crash = outcome !== 'abort';
  const cost = crash ? 150 : 100;
  game.budget = Math.max(0, game.budget - cost);
  const lost = wearParts(crash ? 0.4 : 1);
  if (crash) { c.hurt = HURT_SEASONS; c.mood = Math.max(0, c.mood - 10); }
  logEvent(crash ? `A crewed flight went wrong! ${c.name} escaped, a little hurt.` : 'Aborted a crewed flight. Everyone is safe.');
  const doctor = crewMember('doctor');
  setMode('base');
  showDialog(crash ? 'ESCAPE ROCKET FIRED!' : 'FLIGHT ABORTED',
    (crash ? `<p class="green">The escape rocket pulled the capsule clear and it floated down on its parachute. ${c.name} is safe!</p>` +
      `<p class="red">${c.name} got a little hurt. ${doctor ? doctor.name : 'The doctor'} will look after them for ${HURT_SEASONS} seasons.</p>` :
      `<p class="green">The capsule floated down safely. ${c.name} is fine.</p>`) +
    `<p class="red">The recovery costs ${game.me.money(cost)}.</p>` +
    (lost.length ? `<p class="red">Lost: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : '') +
    '<p class="sky">The mission must be tried again.</p>',
    [{ label: 'OK', onClick: hideDialog }]);
}

function crewLanded(c, photos, walk, land) {
  setMode('base');
  const first = !game.done.personInSpace;
  game.done.personInSpace = true;
  game.crewFlights = (game.crewFlights || 0) + 1;
  c.flights = (c.flights || 0) + 1;
  logEvent(`${c.name} flew into space and came home safely!`);
  c.full = Math.max(0, c.full - 30);
  const score = Math.round((photos + walk + land) / 3);
  const bonus = (first ? 600 : 200) + score * 2;
  game.budget += bonus;
  game.progress = Math.min(100, game.progress + (first ? 15 : 3));
  // the whole crew reads the newspapers and cheers
  for (const p of game.crew) p.mood = Math.min(100, p.mood + (first ? 25 : 5));
  // other countries read the news too, and want to be your friends
  const friendGain = first ? 10 : 2;
  for (const ally of Object.values(game.allies)) changeFriendship(ally, friendGain);
  const lost = wearParts(1);
  const hadResearch = !!game.research.current;
  const researchNote = cutResearch(1);
  let firstNote = practise(c, 'flying', score) + claimFirst('person');
  if (walk >= 50) { game.done.spacewalk = true; firstNote += claimFirst('spacewalk'); }
  renderTopBar();
  const headlines = first ? [
    `"${c.name.replace('DR ', '')}: FIRST PERSON IN SPACE!"`,
    `"${game.me.name} WINS THE RACE TO ORBIT!"`,
    '"THE WHOLE WORLD LOOKS UP!"',
  ] : [`"${c.name.replace('DR ', '')} FLIES AGAIN!"`];
  showDialog(first ? 'FIRST PERSON IN SPACE!' : 'ANOTHER CREWED FLIGHT!',
    '<div class="newspaper">' + headlines.map((h) => `<p>${h}</p>`).join('') + '</div>' +
    `<p>Photos ${photos}% &middot; Spacewalk ${walk}% &middot; Landing ${land}%</p>` +
    `<p class="green">Leaders reward you with ${game.me.money(bonus)}!</p>` +
    (first ? '<p class="green">Your crew read the newspapers and cheer: everyone is much happier!</p>' +
      '<p class="sky">Countries around the world read the news too. Your friends like you more (+10)!</p>' +
      '<p class="gold">&#9733; A gold star goes up on the Goals poster!</p>' : '') +
    (lost.length ? `<p class="red">Worn out after the flight: ${lost.join(', ')}. Rebuild in the Workshop.</p>` : '') +
    (researchNote ? `<p class="gold">${researchNote}</p>` : hadResearch ? '<p class="sky">Inspired scientists: your research is 1 season sooner!</p>' : '') +
    firstNote,
    [{ label: 'HOORAY!', onClick: hideDialog }]);
}

// Each season, hurt crew get better (the doctor looks after them)
function seasonForCrew() {
  const notes = [];
  const doctor = crewMember('doctor');
  for (const c of game.crew) {
    if (!crewHurt(c)) continue;
    c.hurt -= 1;
    notes.push(c.hurt > 0 ? `${doctor ? doctor.name : 'The doctor'} is looking after ${c.name} (${c.hurt} more season${c.hurt === 1 ? '' : 's'}).`
      : `${c.name} is all better and ready to fly again!`);
  }
  return notes;
}
