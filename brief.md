# Game Brief: Red Lantern Rumble

## In your words
- "builld a street fighter game thats runs locally"
- "i just gave you referene a street fighter type game rest you decide"
- "build the whole street out of thousand of copies ... add the bricks, the rust and the mark on the player ... turn the road into a mirror ... lights up every sign and window ... see the beam in the air ... color grading makes it like a movie"
- "i want relative graphics/models to that but not like minecraft type model character"

**Pitch:** Two street fighters settle it in a rain-soaked lantern alley, where blocking the big hit and punishing it wins the round. *(provisional)*

**Genre:** one-on-one fighting game

**Controls:** A/D walk (hold away to block), W jump, S crouch, J light, K heavy, L special (also down, forward + J or K), P pause, M mute. *(guessed)*

**Question:** Is blocking a heavy and punishing it satisfying enough to want a rematch? *(guessed)*

**Hooks:** Every blocked heavy leaves its user open, and the alley lanterns flare to show it. *(guessed)*

**Intent:**

## Look and references
- Look: realistic 3D fighters with real faces, muscle and cloth, a glowing edge, and big neon paint splashes on every hit, in a dark, rainy, lantern-lit alley with a mirror-wet road. Fighters brightest and large on screen.
- Signature: hits throw neon paint (lime to cyan for a punish), and lanterns swing with the impact. *(guessed)*
- References: Street Fighter (the type of game: side view, health bars, rounds, special moves); the screenshot in assets/, for picture quality and paint effects only.
- View: 3D picture, 2D rules · Camera: side view, moves closer when the fighters do. `?look=comic` shows the earlier drawn look.

## First minute
Pick a fighter and a difficulty, then "Round 1, Fight!" The rival walks in and throws a slow, obvious heavy, and a small prompt shows the block key. You block it, the lanterns flare, and your counter lands with a big paint splash. *(guessed)*

## Challenge
On Normal, the rival fights for real within 20 seconds and can beat a beginner. It blocks more and punishes careless heavies in later rounds. Losing a round costs only that round; losing two loses the match. Easy and Hard change its reactions and blocking. *(provisional)*

## Core loop
- Move in and out of range, and read the rival.
- Attack, or block and punish the opening.
- Drain the health bar to win the round. Win two rounds, then rematch.

## Goal & fail state
- Win two of three rounds. You lose a round when your health is empty, or lower when time runs out. *(provisional)*

## Features
- [ ] Two fighters with their own outline, speed and special: Suzu, quick, throws a lantern flame; Tetsu, big and slow, with an armoured shoulder charge *(guessed)*
- [ ] Select screen, with Easy, Normal and Hard
- [ ] Light and heavy attacks, standing, crouching and jumping
- [ ] Blocking, with a punishable opening after a blocked heavy
- [ ] Special moves with forgiving inputs and a one-key shortcut
- [ ] Computer rival that reacts with a human delay
- [ ] Health bars, round timer, best of three, winner screen and rematch
- [ ] Pause screen with move list, hit effects, sound and mute

## Keep

## Avoid
- Street Fighter's name, characters, art, music and screens

## Out of scope
- Online play: needs a server, not built yet
- A big roster, or an arcade ladder with stories: grow it
- Super meter or training mode: change it after play
- Long combos and juggles: add it as a feature

## Build order
1. One full match, from title screen to winner screen: Suzu and Tetsu, blocking and punishing, specials, and the computer rival.

---
**Kill condition:** if block-and-punish still feels dull after two tuning rounds. *(guessed)*

**Who it's for / what they feel:** players who like quick matches; sharp, earned mastery. *(guessed)*

**Games you love / don't:** Street Fighter (the type of game).
