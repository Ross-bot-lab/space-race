// roomcrew.js: your crew walking around the main room.
// They wander about, blink, sometimes fart (oops), and stop to chat.
// When two of them are chatting, click the speech bubble to join in.
// What you say changes how they feel about you.

const RoomCrew = (function () {
  const FLOOR = 99;          // top of a person standing on the floor
  const MIN_X = 2, MAX_X = 146;
  const WALK_SPEED = 10;     // canvas pixels per second
  const CHAT_LENGTH = 9;     // seconds a chat lasts

  // Things the crew chat about. Your three answers: kind, okay, mean.
  const TOPICS = [
    { a: 'Do you think we will beat them to the Moon?', b: 'Only if the canteen keeps the food coming!',
      replies: ['We will get there first, together!', 'We will see. Back to work soon.', 'Less chatting, more working!'] },
    { a: 'Can you smell that? Someone ate cabbage again.', b: 'It was NOT me!',
      replies: ['Ha! I will ask the chef for less cabbage.', 'Maybe open a window.', 'Stop moaning about smells.'] },
    { a: 'I watched the stars last night. Mars looked so red!', b: 'I wonder what it feels like to stand on it.',
      replies: ['One day you will find out!', 'It is a long way off yet.', 'Stargazing will not build rockets.'] },
    { a: 'My boots are worn out from all the supply runs.', b: 'Mine too. My feet ache!',
      replies: ['You have earned new ones. Great work!', 'I will think about it.', 'Stop complaining.'] },
    { a: 'What do you think the rival team is building?', b: 'Something big, I bet.',
      replies: ['Whatever it is, ours will be better!', 'Hard to say.', 'That is not your job to think about.'] },
  ];
  const MOOD_CHANGE = [6, 0, -10];
  const REACTIONS = [
    '<p class="green">They grin at you. Their mood goes up!</p>',
    '<p>They nod and get back to work.</p>',
    '<p class="red">They look upset. Their mood goes down.</p>',
  ];

  const chatBtn = document.getElementById('chatSpot');
  let people = [];
  let crewRef = null;
  let chat = null;           // { a, b, topic, stage: 'meet' | 'talk', time, joined }
  let chatTimer = 6, fartTimer = 9;

  const rand = (min, max) => min + Math.random() * (max - min);
  const firstName = (c) => c.name.replace('DR ', '').split(' ')[0];

  // Start everyone off spread out along the floor
  function reset() {
    crewRef = game.crew;
    people = game.crew.map((c, i) => ({
      c, x: 8 + i * 24, target: null, wait: rand(0, 3), fart: 0, meeting: false, ready: false,
    }));
    chat = null;
    chatBtn.hidden = true;
    chatTimer = 6;
    fartTimer = 9;
  }

  function update(dt) {
    if (!game) return;
    if (crewRef !== game.crew) reset();

    for (const p of people) {
      if (p.fart > 0) p.fart -= dt;
      if (p.target === null) {
        if (p.meeting) { p.ready = true; continue; }
        p.wait -= dt;
        if (p.wait <= 0) p.target = rand(MIN_X, MAX_X);
        continue;
      }
      const step = WALK_SPEED * dt;
      if (Math.abs(p.target - p.x) <= step) {
        p.x = p.target;
        p.target = null;
        p.wait = rand(1, 4);
      } else {
        p.x += Math.sign(p.target - p.x) * step;
      }
    }

    // Now and then, someone farts
    fartTimer -= dt;
    if (fartTimer <= 0) {
      const free = people.filter((p) => !p.meeting);
      if (free.length) free[Math.floor(Math.random() * free.length)].fart = 1.6;
      fartTimer = rand(10, 22);
    }

    // Now and then, two crew members meet up for a chat
    if (!chat) {
      chatTimer -= dt;
      if (chatTimer <= 0) startChat();
    } else if (chat.stage === 'meet' && chat.a.ready && chat.b.ready) {
      chat.stage = 'talk';
      chat.time = CHAT_LENGTH;
      const mid = (chat.a.x + chat.b.x) / 2;
      chatBtn.style.left = ((mid - 8) / W * 100) + '%';
      chatBtn.style.top = ((FLOOR - 14) / H * 100) + '%';
      chatBtn.style.width = (16 / W * 100) + '%';
      chatBtn.style.height = (13 / H * 100) + '%';
    } else if (chat.stage === 'talk' && !chat.joined) {
      chat.time -= dt;
      if (chat.time <= 0) endChat();
    }
  }

  function startChat() {
    const shuffled = [...people].sort(() => Math.random() - 0.5);
    const [a, b] = shuffled;
    const mid = Math.min(Math.max((a.x + b.x) / 2, MIN_X + 7), MAX_X - 7);
    const [left, right] = a.x < b.x ? [a, b] : [b, a];
    left.target = mid - 7;
    right.target = mid + 7;
    for (const p of [a, b]) { p.meeting = true; p.ready = false; p.fart = 0; }
    chat = { a, b, topic: TOPICS[Math.floor(Math.random() * TOPICS.length)], stage: 'meet', time: 0, joined: false };
  }

  function endChat() {
    if (!chat) return;
    for (const p of [chat.a, chat.b]) { p.meeting = false; p.ready = false; p.wait = rand(1, 3); }
    chat = null;
    chatBtn.hidden = true;
    chatTimer = rand(14, 26);
  }

  // Clicking the speech bubble: join the chat and pick what to say
  chatBtn.addEventListener('click', () => {
    if (!chat || chat.stage !== 'talk' || !dialog.hidden) return;
    chat.joined = true;
    const { a, b, topic } = chat;
    showDialog('CREW CHAT',
      `<p><span class="gold">${firstName(a.c)}:</span> ${topic.a}</p>` +
      `<p><span class="gold">${firstName(b.c)}:</span> ${topic.b}</p>` +
      '<p class="sky">What do you say?</p>',
      topic.replies.map((text, i) => ({ label: text, onClick: () => answer(i) })));
  });

  function answer(i) {
    const { a, b } = chat;
    for (const p of [a, b]) p.c.mood = Math.max(0, Math.min(100, p.c.mood + MOOD_CHANGE[i]));
    endChat();
    showDialog('CREW CHAT', REACTIONS[i], [{ label: 'OK', onClick: hideDialog }]);
  }

  function draw() {
    if (!game || !people.length) return;
    const t = performance.now() / 1000;
    people.forEach((p, i) => {
      const walking = p.target !== null;
      // step through the walk: stand, left foot, stand, right foot
      const step = walking ? [0, 1, 0, 2][Math.floor(t * 7 + i) % 4] : 0;
      const blink = (t + i * 0.9) % 3.4 > 3.25;
      Sprites.drawPerson(ctx, crewLook(p.c), Math.round(p.x), FLOOR, 1, { blink, step });
      if (p.fart > 0) Sprites.drawFart(ctx, Math.round(p.x) - 1, FLOOR + 11, 1.6 - p.fart);
    });
    if (chat && chat.stage === 'talk') {
      const mid = Math.round((chat.a.x + chat.b.x) / 2);
      Sprites.drawChat(ctx, mid - 5, FLOOR - 11, t);
      chatBtn.hidden = !dialog.hidden;
    }
  }

  return { update, draw, reset };
})();
