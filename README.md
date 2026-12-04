# Space Race

An original browser game: lead the USA or the Soviet Union through the space age,
build your ship part by part in mini games, and race to Mars.

## Play it

Open `index.html` in any web browser (double-click it).

## What's here so far

- **Moon missions**: research the MOON ROCKET and MOON LANDER (after the Crewed Capsule) and send a person to space first. Then LAUNCH → MOON MISSION: fly to the Moon dodging space rocks, land the lander gently on the flat pad (too fast or too rocky = abort and try again), do a Moon walk with big floaty jumps to collect Moon rocks and plant your flag, then splash down. Landing gives FIRST ON THE MOON (if you're first), a big jump on the Mars bar, lots of money, and Moon rocks that speed up research.
- **Crew skills**: every crew member has FLYING, BUILDING, COOKING and DRIVING stars (see their crew card in the Hangar). Doing a job gives practice; good work counts double. Enough practice = LEVEL UP. Better skills make that job's mini game easier (more time, a slower zone, faster truck). Try Your Luck remembers how good someone turned out to be.
- **Medical Bay**: in the Research Lab. The doctor gives hurt or unhappy crew a Heartbeat Check-up (press in time with the heartbeats). Good timing heals them straight away and cheers them up.
- **Space station**: research STATION MODULES (after the Moon Rocket). Build each of the 5 pieces (core, living quarters, solar panels, science lab, docking port) in the Workshop, launch it from the Hangar (LAUNCH > STATION PIECE), then steer it gently onto the docking port in the Docking mini game. The SPACE STATION button in the Hangar shows it floating above the Earth. Send a trained astronaut on a 3-season LONG STAY to train for Mars (they come home a better flyer), and do science: grow plants and study space mice. Science points make your next research faster. The first piece wins FIRST SPACE STATION.
- **Mission to Mars (the ending)**: research NUCLEAR ENGINE, MARS SHIP, MARS LANDER and MARS BASE KIT (after the station). LAUNCH > MARS MISSION with a crew of 3 (one must have done a long stay). The journey has four problems: fix the computer (wiring), a sick astronaut (heartbeat check-up), a SOLAR STORM (fly through the gaps) and the GREENHOUSE (keep the plants watered). Then the MARS LANDING (parachute in the green band, rockets, dust storm; 2 tries), BUILD THE MARS BASE (place the bubble domes, solar panels and rover garage in good spots), the MARS ROVER (collect samples, plant the first flag on Mars) and splashdown. Get home and you WIN, with a final score.
- **Test Mode skip**: in Test Mode, a red SKIP button in the bottom-right corner finishes any mini game with a good score, so you can jump to the part you want to try. It never shows in a normal game (delete `js/skip.js` and the button to remove it).
- **Secret**: click your country's flag in the main room for a message from your leaders.
- **1 or 2 players**: the start screen asks how many players. In 2-player mode, player 1 sits on the left and picks a country, and player 2 (on the right) gets the other one. There is no computer rival. You take turns: press END TURN, then the other player presses READY. Each turn starts with a newspaper of what the other player did, both rockets on the Mars bar, and whether you're ahead or behind. World Firsts are shared, and the Embassy countries are shared too: making a country like you more makes them like the other player a little less. The first to reach Mars wins, with a scoreboard.
- **Country picker**: lead the USA or the Soviet Union. Each side has different money and materials.
- **Space centre**: the home screen is a hallway with doors. Click a door to go into a room (Embassy, Workshop, Lab, Canteen, Kennel), and BACK to return. Each room has its own picture, the crew member who works there, and a panel of buttons. The flag, window, Mars poster, arcade and Supply Depot stay in the hallway.
  - **Workshop**: build your Mk1 engine (Fuel Mix mini game) and guidance computer (Wire the Brain mini game).
  - **Supply Depot**: collect metal, fuel and electronics.
  - **Canteen**: cook meals in the Quick Chef mini game and feed your crew. Meals go off after 2 seasons.
  - **Arcade**: replay the mini games for fun.
  - **Hangar**: see your rocket being built and check on your crew.
- **Top bar**: season and year, budget, action points, materials, and the race to Mars.
- **Crew**: six astronauts (pilot, 2 astronauts, engineer, doctor, chef). Work makes them hungry; hungry crew work slower and get unhappy.
- **Crew in the main room**: the pilot and the two astronauts walk around the hallway (the engineer, chef and doctor stay in their Workshop, Canteen and Lab), blink, and stop to chat. Click the speech bubble to join in. Kind answers make them happier. Happy, well-fed crew have exciting chats; hungry or upset crew moan.
- **Sprites**: three women and three men per crew, in work clothes for their job. The USA and Soviet rockets look different.
- **Fuel tank**: weld it in Steady Seam (Easy, Normal or Hard: Hard has a faster torch). The engineer welds, or try your luck with someone else.
- **Launch day**: once the engine, guidance and tank are built, press LAUNCH in the Hangar. Countdown, Fuel Mix for liftoff, steer past birds, balloons and space rocks, then fix the leaks to put a satellite in orbit. ABORT saves your parts for money.
- **Supply Run**: at the Supply Depot, drive the truck around a map collecting crates (5 at a time), then unload at the depot. Astronauts drive, or try your luck with someone else.
- **Test Mode and Restart**: TEST MODE on the first screen starts with everything ready; RESTART in the main room starts a new game.
- **Embassy**: make friends with the UK, France, India and Japan. Answer their messages kindly, trade materials, do favours (Radio Signal). Best friends send gifts; ignored friends drift away.
- **Research Lab**: go through the LAB door. Pick a project, pay for it, and it finishes after a few seasons. Play a puzzle once per project to speed it up; every successful launch also takes a season off. The tree: Mk2 engine, guidance and tank, then Mk3, then the crewed capsule. Researched parts are built in the Workshop: they give more fuel, better steering and fewer leaks, last longer, and look cooler on the rocket.
- **Animal Kennel**: under the left half of the window. Dogs (Soviet side), monkeys (USA) and a mouse. Feed them, and train them in the Spinning Chair (Calm Pet mini game: pat them as the pod passes the green zone). Trained, fed animals can fly: press LAUNCH in the Hangar and pick an animal. After the flight, bring the capsule home in the Safe Home landing mini game (open the chute in the green band, then steer to the target). The animals always come home safe. An animal must fly before a person can.
- **First person in space**: research the Crewed Capsule and fly an animal first. Train crew in the Flight Simulator (ASTRONAUT TRAINING in the Hangar). Then LAUNCH a CREWED FLIGHT: launch, Earth Photos in orbit, a Spacewalk to fix loose panels, and the parachute landing. If it goes wrong you can abort, or the escape rocket saves them (a little hurt, the doctor looks after them) and you try again. The first success brings newspapers, money, happier crew and friends, and a gold star.
- **Smarter rival and World Firsts**: the rival really reaches the same milestones (satellite, animal, person, spacewalk). Whoever is first wins that World First (shown on the Goals poster). The rival speeds up when you're far ahead and slows down when behind. Win firsts and their morale drops; 3 in a row knocks them back on the Mars bar; under 20% morale they start to give up and try to tempt your Embassy friends instead. If they win a first back while they're that low, they cheer up and offer you a friendship deal: +2 of every material for 3 seasons. If they win a first, your crew read the news and get sad, and unhappy crew do worse work, like hungry crew.
- **Moon missions**: research the MOON ROCKET and MOON LANDER (after the Crewed Capsule) and send a person to space first. Then LAUNCH → MOON MISSION: fly to the Moon dodging space rocks, land the lander gently on the flat pad (too fast or too rocky = abort and try again), do a Moon walk with big floaty jumps to collect Moon rocks and plant your flag, then splash down. Landing gives FIRST ON THE MOON (if you're first), a big jump on the Mars bar, lots of money, and Moon rocks that speed up research.
- **Crew skills**: every crew member has FLYING, BUILDING, COOKING and DRIVING stars (see their crew card in the Hangar). Doing a job gives practice; good work counts double. Enough practice = LEVEL UP. Better skills make that job's mini game easier (more time, a slower zone, faster truck). Try Your Luck remembers how good someone turned out to be.
- **Medical Bay**: in the Research Lab. The doctor gives hurt or unhappy crew a Heartbeat Check-up (press in time with the heartbeats). Good timing heals them straight away and cheers them up.
- **Space station**: research STATION MODULES (after the Moon Rocket). Build each of the 5 pieces (core, living quarters, solar panels, science lab, docking port) in the Workshop, launch it from the Hangar (LAUNCH > STATION PIECE), then steer it gently onto the docking port in the Docking mini game. The SPACE STATION button in the Hangar shows it floating above the Earth. Send a trained astronaut on a 3-season LONG STAY to train for Mars (they come home a better flyer), and do science: grow plants and study space mice. Science points make your next research faster. The first piece wins FIRST SPACE STATION.
- **Mission to Mars (the ending)**: research NUCLEAR ENGINE, MARS SHIP, MARS LANDER and MARS BASE KIT (after the station). LAUNCH > MARS MISSION with a crew of 3 (one must have done a long stay). The journey has four problems: fix the computer (wiring), a sick astronaut (heartbeat check-up), a SOLAR STORM (fly through the gaps) and the GREENHOUSE (keep the plants watered). Then the MARS LANDING (parachute in the green band, rockets, dust storm; 2 tries), BUILD THE MARS BASE (place the bubble domes, solar panels and rover garage in good spots), the MARS ROVER (collect samples, plant the first flag on Mars) and splashdown. Get home and you WIN, with a final score.
- **Test Mode skip**: in Test Mode, a red SKIP button in the bottom-right corner finishes any mini game with a good score, so you can jump to the part you want to try. It never shows in a normal game (delete `js/skip.js` and the button to remove it).
- **Secret**: click your country's flag in the main room for a message from your leaders.
- **1 or 2 players**: the start screen asks how many players. In 2-player mode, player 1 sits on the left and picks a country, and player 2 (on the right) gets the other one. There is no computer rival. You take turns: press END TURN, then the other player presses READY. Each turn starts with a newspaper of what the other player did, both rockets on the Mars bar, and whether you're ahead or behind. World Firsts are shared, and the Embassy countries are shared too: making a country like you more makes them like the other player a little less. The first to reach Mars wins, with a scoreboard.
- **Country picker**: shows each country's money and the materials it has plenty of.
- **Save**: the SAVE button keeps your game in this browser. CONTINUE SAVED GAME on the first screen carries on.
- **Goals**: click the Mars poster to see what you've done and your next step.
- **How to play**: every mini game starts with a short how-to-play box.
- **Rewards**: after building a part, choose 1 of 3 rewards.
- **End turn**: a new season, more money, and news about your rival.

## Finishing touches

- **Sound**: 8-bit sound effects for buttons, money, levelling up, World Firsts and launches, plus calm space music in the main rooms. The speaker button in the bottom-left corner of the game screen mutes everything.
- **Difficulty**: pick EASY, NORMAL or HARD when you start a game, and change it before any mini game. The hardest mini games (Moon Landing, Mars Landing, Docking) can't be played on EASY.
- **Arcade**: replay every mini game. Your best score for each one is saved, with a NEW HIGH SCORE! message when you beat it.
- **Looks**: a pixel-art title screen, trophies on the hallway wall for each big first, and a rocket in the Hangar that grows as you research (capsule, side boosters, docking ring, solar panels, a glowing nuclear engine).
- **Sprites**: more detailed crew (shading, collars, zips, belts, rosy cheeks), animals, and mini-game sprites (asteroids, ships, landers, rover, station, truck, trees).
- **Rooms and secrets**: brighter rooms with new objects (posters, bunting, clocks, a globe, a microscope...) and 7 hidden secrets to click on. Each gives a small reward the first time.
- **Help**: a HOW TO PLAY guide on the start screen and a HINT button that tells you the next big step.

## Files

- `index.html`: the page skeleton
- `style.css`: colours and layout
- `js/space.js`: shared drawing tools (stars, nebula, sprites)
- `js/sprites.js`: pixel-art crew, spacesuits, rockets and parts (Mk1 to Mk3)
- `js/steadyseam.js`: the Steady Seam mini game (welding the fuel tank)
- `js/launch.js`: launch day (countdown, steering past obstacles, fixing leaks)
- `js/supplyrun.js`: the Supply Run mini game (drive the truck, collect crates)
- `js/favour.js`: the Favour mini game, Radio Signal (repeat the light pattern)
- `js/rooms.js`: the rooms off the hallway (room pictures, doors, the room panel)
- `js/research.js`: the Research Lab (research tree, lab room, speed-up puzzle)
- `js/animals.js`: the Animal Kennel and the animal sprites
- `js/calmpet.js`: the Calm Pet mini game (the Spinning Chair)
- `js/landing.js`: the Safe Home landing mini game
- `js/simulator.js`: the Astronaut Training flight simulator
- `js/orbit.js`: the Earth Photos mini game in orbit
- `js/spacewalk.js`: the Spacewalk mini game
- `js/crewflight.js`: training, crewed flights, and getting hurt crew better
- `js/moon.js`: Moon missions and their three mini games
- `js/skills.js`: crew skills, levelling up, the Medical Bay and the Heartbeat Check-up
- `js/station.js`: the space station, docking mini game, long stays and science
- `js/mars.js`: the Mars mission and its mini games, and the winning screen
- `js/skip.js`: the Test Mode SKIP button
- `js/rival.js`: the rival space program and World Firsts
- `js/twoplayer.js`: 2-player mode (taking turns)
- `js/roomcrew.js`: crew walking and chatting in the main room
- `js/fuelmix.js`: the Fuel Mix mini game
- `js/wirebrain.js`: the Wire the Brain mini game
- `js/quickchef.js`: the Quick Chef mini game
- `js/main.js`: the main game (countries, space centre, crew, food, turns)
- `js/decor.js`: extra room decorations and the hidden secrets
- `js/polish.js`: finishing touches (sounds, music, mute, difficulty, arcade high scores, title screen, How to Play guide, hints, the growing rocket)
