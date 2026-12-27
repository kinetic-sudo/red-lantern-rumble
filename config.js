// PROTOTYPE - NOT FOR PRODUCTION
// Question: Is blocking a heavy and punishing it satisfying enough to want a rematch?
// Date: 2026-12-27
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
// "frames" are steps of 1/60 second. Distances are pixels on the 1280 x 720 stage.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  music: { value: 0.5, min: 0, max: 1, step: 0.05 }, // music level, under volume

  // The cinematic look
  look_exposure: { value: 0.95, min: 0.3, max: 2.5, step: 0.05 }, // brightness of the whole picture
  look_bloom: { value: 0.32, min: 0, max: 2, step: 0.05 }, // glow round signs, windows and lanterns
  look_mirror: { value: 1, min: 0, max: 1.5, step: 0.05 }, // how much the wet road mirrors
  look_beams: { value: 1, min: 0, max: 3, step: 0.1 }, // strength of the lamp beams in the air
  look_grade: { value: 1, min: 0, max: 1.5, step: 0.05 }, // film colour, vignette and lens fringe
  look_grain: { value: 0.6, min: 0, max: 2, step: 0.1 }, // film grain

  // The match
  round_time: { value: 60, min: 20, max: 99, step: 1 }, // seconds
  rounds_to_win: { value: 2, min: 1, max: 5, step: 1 }, // rounds
  gravity: { value: 2700, min: 1200, max: 5000, step: 50 }, // px/s2

  // The hook: a blocked heavy leaves its user open
  blocked_heavy_open: { value: 42, min: 10, max: 90, step: 1 }, // frames the attacker is open
  punish_bonus: { value: 1.4, min: 1, max: 3, step: 0.05 }, // damage times this on an open rival
  lantern_flare: { value: 1, min: 0, max: 2, step: 0.1 }, // brightness of the flare

  // Hits and blocks
  hitstop_light: { value: 5, min: 0, max: 20, step: 1 }, // frames both freeze
  hitstop_heavy: { value: 11, min: 0, max: 30, step: 1 }, // frames
  hitstop_block: { value: 7, min: 0, max: 20, step: 1 }, // frames
  hitstun_light: { value: 17, min: 5, max: 40, step: 1 }, // frames
  hitstun_heavy: { value: 25, min: 5, max: 60, step: 1 }, // frames
  blockstun_light: { value: 11, min: 3, max: 40, step: 1 }, // frames
  blockstun_heavy: { value: 15, min: 3, max: 40, step: 1 }, // frames
  push_light: { value: 330, min: 0, max: 1200, step: 10 }, // px/s, slows by friction
  push_heavy: { value: 560, min: 0, max: 1600, step: 10 }, // px/s
  push_block: { value: 230, min: 0, max: 1200, step: 10 }, // px/s
  friction: { value: 0.87, min: 0.5, max: 0.99, step: 0.01 }, // speed kept each frame
  chip: { value: 0.12, min: 0, max: 1, step: 0.01 }, // share of heavy damage through a block
  combo_scale: { value: 0.82, min: 0.3, max: 1, step: 0.01 }, // damage kept by each next hit in a string
  combo_max: { value: 4, min: 2, max: 12, step: 1 }, // hits before a string knocks down
  knockdown: { value: 32, min: 5, max: 90, step: 1 }, // frames on the ground
  getup: { value: 20, min: 5, max: 60, step: 1 }, // frames, safe while rising
  lunge: { value: 170, min: 0, max: 600, step: 10 }, // px/s step into a grounded attack
  shake: { value: 1, min: 0, max: 3, step: 0.1 }, // screen shake

  // Inputs
  buffer: { value: 9, min: 0, max: 30, step: 1 }, // frames an early press is kept
  motion_window: { value: 28, min: 8, max: 60, step: 1 }, // frames for down, forward + attack
  motion_bonus: { value: 1.15, min: 1, max: 2, step: 0.05 }, // special damage when done by motion
  guard_range: { value: 300, min: 100, max: 600, step: 10 }, // px: holding away guards, not walks

  // Air attacks, both fighters
  air_light_startup: { value: 5, min: 1, max: 20, step: 1 }, // frames
  air_light_damage_share: { value: 1, min: 0.3, max: 2, step: 0.05 }, // of the light damage
  air_heavy_startup: { value: 9, min: 1, max: 30, step: 1 }, // frames
  air_heavy_damage_share: { value: 0.8, min: 0.3, max: 2, step: 0.05 }, // of the heavy damage
  air_active: { value: 12, min: 2, max: 30, step: 1 }, // frames

  // Suzu: quick, light hits, throws a burning lantern
  suzu_health: { value: 95, min: 30, max: 200, step: 5 }, // health
  suzu_walk: { value: 330, min: 80, max: 700, step: 10 }, // px/s
  suzu_back: { value: 260, min: 60, max: 600, step: 10 }, // px/s
  suzu_jump: { value: 980, min: 500, max: 1500, step: 10 }, // px/s up
  suzu_jump_x: { value: 370, min: 100, max: 700, step: 10 }, // px/s
  suzu_reach: { value: 10, min: -40, max: 80, step: 2 }, // px past the fist or foot
  suzu_light_startup: { value: 5, min: 2, max: 20, step: 1 }, // frames
  suzu_light_active: { value: 3, min: 1, max: 12, step: 1 }, // frames
  suzu_light_recovery: { value: 9, min: 2, max: 40, step: 1 }, // frames
  suzu_light_damage: { value: 5, min: 1, max: 30, step: 1 }, // health
  suzu_heavy_startup: { value: 16, min: 4, max: 50, step: 1 }, // frames
  suzu_heavy_active: { value: 4, min: 1, max: 12, step: 1 }, // frames
  suzu_heavy_recovery: { value: 21, min: 4, max: 60, step: 1 }, // frames
  suzu_heavy_damage: { value: 12, min: 1, max: 50, step: 1 }, // health
  suzu_sweep_startup: { value: 11, min: 3, max: 40, step: 1 }, // frames
  suzu_sweep_active: { value: 4, min: 1, max: 12, step: 1 }, // frames
  suzu_sweep_recovery: { value: 23, min: 4, max: 60, step: 1 }, // frames
  suzu_sweep_damage: { value: 9, min: 1, max: 50, step: 1 }, // health
  suzu_special_startup: { value: 17, min: 4, max: 50, step: 1 }, // frames
  suzu_special_active: { value: 2, min: 1, max: 40, step: 1 }, // frames
  suzu_special_recovery: { value: 25, min: 4, max: 60, step: 1 }, // frames
  suzu_special_damage: { value: 10, min: 1, max: 50, step: 1 }, // health
  suzu_special_speed: { value: 520, min: 150, max: 1200, step: 10 }, // the lantern flight, px/s

  // Tetsu: slow, hits hard, armoured shoulder charge
  tetsu_health: { value: 115, min: 30, max: 200, step: 5 }, // health
  tetsu_walk: { value: 225, min: 80, max: 700, step: 5 }, // px/s
  tetsu_back: { value: 180, min: 60, max: 600, step: 5 }, // px/s
  tetsu_jump: { value: 890, min: 500, max: 1500, step: 10 }, // px/s up
  tetsu_jump_x: { value: 280, min: 100, max: 700, step: 10 }, // px/s
  tetsu_reach: { value: 8, min: -40, max: 80, step: 2 }, // px past the fist
  tetsu_light_startup: { value: 7, min: 2, max: 20, step: 1 }, // frames
  tetsu_light_active: { value: 3, min: 1, max: 12, step: 1 }, // frames
  tetsu_light_recovery: { value: 11, min: 2, max: 40, step: 1 }, // frames
  tetsu_light_damage: { value: 7, min: 1, max: 30, step: 1 }, // health
  tetsu_heavy_startup: { value: 22, min: 4, max: 50, step: 1 }, // frames
  tetsu_heavy_active: { value: 4, min: 1, max: 12, step: 1 }, // frames
  tetsu_heavy_recovery: { value: 25, min: 4, max: 60, step: 1 }, // frames
  tetsu_heavy_damage: { value: 17, min: 1, max: 50, step: 1 }, // health
  tetsu_sweep_startup: { value: 15, min: 3, max: 40, step: 1 }, // frames
  tetsu_sweep_active: { value: 4, min: 1, max: 12, step: 1 }, // frames
  tetsu_sweep_recovery: { value: 26, min: 4, max: 60, step: 1 }, // frames
  tetsu_sweep_damage: { value: 12, min: 1, max: 50, step: 1 }, // health
  tetsu_special_startup: { value: 17, min: 4, max: 50, step: 1 }, // frames
  tetsu_special_active: { value: 24, min: 4, max: 60, step: 1 }, // frames
  tetsu_special_recovery: { value: 24, min: 4, max: 60, step: 1 }, // frames
  tetsu_special_damage: { value: 14, min: 1, max: 50, step: 1 }, // health
  tetsu_special_speed: { value: 640, min: 150, max: 1200, step: 10 }, // the charge, px/s
  tetsu_armour: { value: 1, min: 0, max: 5, step: 1 }, // hits the charge walks through
  tetsu_armour_damage: { value: 0.5, min: 0, max: 1, step: 0.05 }, // share of damage it still takes

  // The computer rival, by difficulty
  easy_react: { value: 25, min: 4, max: 60, step: 1 }, // frames before it sees what you did
  easy_block: { value: 0.25, min: 0, max: 1, step: 0.01 }, // chance to block an attack it sees
  easy_punish: { value: 0.25, min: 0, max: 1, step: 0.01 }, // chance to punish an opening
  easy_pause: { value: 44, min: 0, max: 120, step: 1 }, // frames it waits between attacks
  easy_windup: { value: 1.35, min: 1, max: 3, step: 0.05 }, // its heavies start this much slower
  normal_react: { value: 15, min: 4, max: 60, step: 1 }, // frames before it sees what you did
  normal_block: { value: 0.5, min: 0, max: 1, step: 0.01 }, // chance to block an attack it sees
  normal_punish: { value: 0.6, min: 0, max: 1, step: 0.01 }, // chance to punish an opening
  normal_pause: { value: 20, min: 0, max: 120, step: 1 }, // frames it waits between attacks
  normal_windup: { value: 1.1, min: 1, max: 3, step: 0.05 }, // its heavies start this much slower
  hard_react: { value: 11, min: 4, max: 60, step: 1 }, // frames before it sees what you did
  hard_block: { value: 0.76, min: 0, max: 1, step: 0.01 }, // chance to block an attack it sees
  hard_punish: { value: 0.9, min: 0, max: 1, step: 0.01 }, // chance to punish an opening
  hard_pause: { value: 9, min: 0, max: 120, step: 1 }, // frames it waits between attacks
  hard_windup: { value: 1, min: 1, max: 3, step: 0.05 }, // its heavies start this much slower
  cpu_round_gain: { value: 0.08, min: 0, max: 0.4, step: 0.01 }, // added to block and punish each round

  // The first lesson: one slow heavy to block
  lesson_windup: { value: 2.6, min: 1, max: 5, step: 0.1 }, // times slower than a normal heavy
  lesson_open: { value: 80, min: 20, max: 200, step: 5 }, // frames it stays open after your block
  lesson_limit: { value: 15, min: 5, max: 40, step: 1 }, // seconds before the real fight starts anyway
};
