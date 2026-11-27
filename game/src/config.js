// Gobble Run — Thanksgiving Escape: tuning and constants.
// One place for every number the game balances on, so tuning stays honest.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600; // y of the ground line (feet of the turkey)
export const TURKEY_X = 300; // fixed screen x of the turkey

export const PHYSICS = {
  gravity: 2600, // px / s^2
  jumpVelocity: -950, // first flap
  flapVelocity: -820, // second flap in the air
  maxFall: 1200,
  baseSpeed: 340, // px / s world scroll
  sprintSpeed: 470, // holding Right / dash burst
  dashSpeed: 640,
  dashTime: 1.4, // seconds of dash
  dashCooldown: 4.0,
  hideTime: 2.2, // seconds hidden in a haystack
};

export const RULES = {
  maxLives: 3,
  cornScore: 50,
  distanceScorePerMetre: 2,
  escapeDistance: 1500, // metres to the forest gate
  stage2At: 600, // farmyard -> kitchen
  stage3At: 1200, // kitchen -> forest sprint
  farmerStartGap: 260, // px behind the turkey at run start
  farmerCatchGap: 0,
  farmerBaseSpeed: 318, // px / s; slightly slower than the turkey
  farmerSearchPenalty: 90, // px the farmer loses while searching a haystack
  invincibleTime: 1.6, // seconds after taking a hit
};

export const STAGES = [
  { key: 'farmyard', name: 'FARMYARD', from: 0, sky: ['#ff9a3d', '#ffd27d', '#ffe9b0'] },
  { key: 'kitchen', name: 'KITCHEN', from: 600, sky: ['#7d5a3a', '#a97e4f', '#d9b380'] },
  { key: 'forest', name: 'FOREST GATE', from: 1200, sky: ['#2f6b3a', '#5da85f', '#a8d08d'] },
];

export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#5e3a17',
  turkeyLight: '#c98d4b',
  turkeyRed: '#d92b2b',
  turkeyBeak: '#ff9f1c',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2b4a7a',
  farmerSkin: '#f0c08a',
  farmerHat: '#e8c33c',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#4a2c14',
  ovenBody: '#3a3a3a',
  flame1: '#ff7b00',
  flame2: '#ffc400',
  flame3: '#ff3d00',
  cornYellow: '#ffd23e',
  cornGreen: '#3f9e4d',
  hay: '#e8c33c',
  hayDark: '#b98f1f',
  hudBg: 'rgba(20, 12, 4, 0.72)',
  hudText: '#fff3d6',
  accent: '#ff9f1c',
};
