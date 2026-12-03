// roomcrew.js: your crew walking around the main room.
// They wander about, blink, sometimes fart (oops), and stop to chat.
// When two of them are chatting, click the speech bubble to join in.
// What you say changes how they feel about you.

const RoomCrew = (function () {
  const SCALE = 2;           // crew are drawn twice as big as their sprite
  const FLOOR = 79;          // top of a person standing on the floor
  const MIN_X = 1, MAX_X = 135;
  const WALK_SPEED = 10;     // canvas pixels per second
  const CHAT_LENGTH = 9;     // seconds a chat lasts

  // Things the crew chat about. What they talk about depends on how they feel:
  // well fed and happy crew have exciting chats; hungry or upset crew moan.
  // Your three answers: kind, okay, mean.
  const TOPICS = {
    happy: [
      { a: 'I dreamt I was walking on the Moon last night!', b: 'Me too! We bounced like kangaroos!',
        replies: ['Keep dreaming. We will get you there!', 'Ha, maybe one day.', 'Dreams do not build rockets.'] },
      { a: 'Did you see the new engine? It is beautiful!', b: 'I could watch it all day.',
        replies: ['You helped make it happen!', 'It is not bad.', 'Stop staring and get back to work.'] },
      { a: 'I think we are going to win this race!', b: 'Mars, here we come!',
        replies: ['That is the spirit, team!', 'Let us not get ahead of ourselves.', 'Calm down, you two.'] },
      { a: 'Lunch today was the best yet!', b: 'Our chef deserves a medal.',
        replies: ['I will tell the chef you said so!', 'Glad you liked it.', 'It was only stew.'] },
      { a: 'When we reach orbit, I am going to wave at my mum.', b: 'She will need a very big telescope!',
        replies: ['I will make sure she gets a front row seat!', 'Ha, good luck.', 'No waving. Stay focused.'] },
      { a: 'I counted 200 stars from the window last night.', b: 'Only 200? I counted 300!',
        replies: ['Soon you will be up there with them!', 'That is a lot of stars.', 'Stop counting and start working.'] },
    ],
    normal: [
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
      { a: 'The radio said it might snow this week.', b: 'Good thing rockets do not mind the cold.',
        replies: ['Stay warm, both of you!', 'Wrap up, then.', 'Weather is not my problem.'] },
    ],
    hungry: [
      { a: 'I am SO hungry. My tummy keeps rumbling.', b: 'Mine sounds like a rocket engine!',
        replies: ['I will get the chef cooking right away!', 'Food is coming... at some point.', 'Stop thinking about your stomach.'] },
      { a: 'I cannot think straight. I need a sandwich.', b: 'I would trade my spanner for a biscuit.',
        replies: ['Sorry! Meals are top of my list.', 'Hang in there.', 'Work first, food later.'] },
      { a: 'When did we last eat? I have forgotten.', b: 'Was it last season?',
        replies: ['That is not good enough. I will fix it!', 'It has been a while.', 'You will survive.'] },
      { a: 'I dreamt about a giant pie last night.', b: 'Stop it, you are making me hungrier!',
        replies: ['Let us get you a real one!', 'Mmm, pie.', 'No pies until the rocket is done.'] },
    ],
    grumpy: [
      { a: 'I am so bored. Nothing ever happens here.', b: 'Same old, same old.',
        replies: ['Big things are coming, I promise!', 'Hmm.', 'Bored? Then work harder.'] },
      { a: 'Does the Director even notice what we do?', b: 'I do not think so.',
        replies: ['I notice, and I am grateful. Truly.', 'I am busy, you know.', 'Not if you keep moaning.'] },
      { a: 'I am tired. We work and work and work.', b: 'And for what?',
        replies: ['For the stars! And I will make it easier.', 'That is the job.', 'Stop whining.'] },
      { a: 'My chair squeaks and nobody fixes it.', b: 'My desk lamp has been broken for weeks.',
        replies: ['Sorry, I will get those fixed!', 'I will add it to the list.', 'Fix them yourselves.'] },
    ],
  };
  // Which kind of chat two crew members have
  function chatMood(a, b) {
    if (a.full < HUNGRY_BELOW || b.full < HUNGRY_BELOW) return 'hungry';
    const mood = (a.mood + b.mood) / 2;
    if (mood < 45) return 'grumpy';
    if (mood >= 75 && a.full >= 60 && b.full >= 60) return 'happy';
    return 'normal';
  }
  let lastTopic = null;
  function pickTopic(a, b) {
    const pool = TOPICS[chatMood(a, b)].filter((t) => t !== lastTopic);
    lastTopic = pool[Math.floor(Math.random() * pool.length)];
    return lastTopic;
  }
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
      c, x: 4 + i * 26, target: null, wait: rand(0, 3), fart: 0, meeting: false, ready: false,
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
      chatBtn.style.left = ((mid + 1) / W * 100) + '%';
      chatBtn.style.top = ((FLOOR - 20) / H * 100) + '%';
      chatBtn.style.width = (24 / W * 100) + '%';
      chatBtn.style.height = (18 / H * 100) + '%';
    } else if (chat.stage === 'talk' && !chat.joined) {
      chat.time -= dt;
      if (chat.time <= 0) endChat();
    }
  }

  function startChat() {
    const shuffled = [...people].sort(() => Math.random() - 0.5);
    const [a, b] = shuffled;
    const mid = Math.min(Math.max((a.x + b.x) / 2, MIN_X + 13), MAX_X - 13);
    const [left, right] = a.x < b.x ? [a, b] : [b, a];
    left.target = mid - 13;
    right.target = mid + 13;
    for (const p of [a, b]) { p.meeting = true; p.ready = false; p.fart = 0; }
    chat = { a, b, topic: null, stage: 'meet', time: 0, joined: false };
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
    if (!chat.topic) chat.topic = pickTopic(chat.a.c, chat.b.c);   // depends on how they feel right now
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
      // they glide along the floor: no bouncing and no leg movement
      const blink = (t + i * 0.9) % 3.4 > 3.25;
      Sprites.drawPerson(ctx, crewLook(p.c), Math.round(p.x), FLOOR, SCALE, { blink });
      if (p.fart > 0) Sprites.drawFart(ctx, Math.round(p.x) - 2, FLOOR + 22, 1.6 - p.fart, SCALE);
    });
    if (chat && chat.stage === 'talk') {
      const mid = Math.round((chat.a.x + chat.b.x) / 2);
      Sprites.drawChat(ctx, mid + 2, FLOOR - 18, t, SCALE);
      chatBtn.hidden = !dialog.hidden;
    }
  }

  return { update, draw, reset };
})();
