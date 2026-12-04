// skip.js: TEST MODE ONLY. A SKIP button in the corner of every mini game,
// so you can jump straight to the part you want to try.
// It finishes the mini game you are in with a good score.
// (In a normal game the button never shows. Delete this file and the
// skipBtn button to remove it completely.)

// Each mini game, its screen mode, and the "good result" a skip gives it
const SKIPS = [
  { mod: FuelMix,     mode: 'fuelmix',  result: [90] },
  { mod: WireBrain,   mode: 'wire',     result: [90, true] },
  { mod: QuickChef,   mode: 'chef',     result: [6] },
  { mod: SteadySeam,  mode: 'seam',     result: [90] },
  { mod: Launch,      mode: 'flight',   result: ['orbit', { fuel: 60, hull: 3 }] },
  { mod: SupplyRun,   mode: 'supply',   result: [{ metal: 3, fuel: 3, electronics: 3 }] },
  { mod: Favour,      mode: 'favour',   result: [100] },
  { mod: CalmPet,     mode: 'calm',     result: [90] },
  { mod: Landing,     mode: 'landing',  result: [90] },
  { mod: Simulator,   mode: 'sim',      result: [90] },
  { mod: Orbit,       mode: 'orbit',    result: [90] },
  { mod: Spacewalk,   mode: 'walk',     result: [90] },
  { mod: MoonCruise,  mode: 'cruise',   result: [90, true] },
  { mod: MoonLand,    mode: 'moonland', result: [90, true] },
  { mod: MoonWalk,    mode: 'moonwalk', result: [90, 6] },
  { mod: Checkup,     mode: 'checkup',  result: [90] },
  { mod: Dock,        mode: 'dock',     result: [90, true] },
  { mod: SolarStorm,  mode: 'storm',    result: [90] },
  { mod: Greenhouse,  mode: 'greenhouse', result: [90] },
  { mod: MarsLand,    mode: 'marsland', result: [90, true] },
  { mod: MarsBase,    mode: 'marsbase', result: [100, {}] },
  { mod: MarsRover,   mode: 'rover',    result: [90, 6] },
];

let skipTarget = null;     // the mini game that started most recently, and its options
for (const s of SKIPS) {
  const start = s.mod.start;
  s.mod.start = (opts) => { skipTarget = { s, opts }; start(opts); };
}
// The launch countdown is part of the 'flight' screen too
const countdownFirst = Launch.countdown;
Launch.countdown = (onDone) => { skipTarget = { countdown: onDone }; countdownFirst(onDone); };

document.getElementById('skipBtn').addEventListener('click', () => {
  if (!game || !game.test || !skipTarget) return;
  const t = skipTarget;
  skipTarget = null;
  hideDialog();
  if (t.countdown) t.countdown();
  else t.opts.onFinish(...t.s.result);
});
