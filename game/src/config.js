// Gobble Dash — tuning constants and the autumn palette. One job: numbers and colours.
export const VIEW = { width: 960, height: 540 };
export const HUD_HEIGHT = 56;
export const FIELD = { x: 16, y: HUD_HEIGHT + 10, width: 928, height: 540 - HUD_HEIGHT - 26 };
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-dash-best';

export const PLAYER = {
  width: 46,
  height: 40,
  speed: 265,
  dashSpeed: 520,
  dashTime: 0.22,
  dashCooldown: 1.1,
  featherTime: 2.2,
  invulnerableTime: 1.2,
};

export const FARMER = {
  width: 52,
  height: 58,
  baseSpeed: 162,
  speedPerStage: 24,
  catchRadius: 34,
  searchTime: 2.4,
  throwInterval: 4.2,
  throwIntervalPerStage: -0.5,
  windupTime: 0.55,
};

export const KNIFE = { width: 34, height: 12, speed: 380 };
export const OVEN = { width: 96, height: 74 };
export const CORN = { width: 26, height: 34, score: 50 };
export const HAY = { width: 92, height: 64 };

export const LIVES = 3;
export const STAGE_DISTANCE = 420; // metres of rightward running per stage
export const STAGE_NAMES = ['Farmyard', 'Kitchen', 'Woods'];
export const STAGE_COUNT = 3;

export const PALETTE = {
  skyTop: '#f7c873',
  skyMid: '#f2a65a',
  groundFarm: '#c98f4e',
  groundFarmDark: '#b57a3e',
  groundKitchen: '#e8d9b0',
  groundKitchenDark: '#d9c48f',
  groundWoods: '#7d9b57',
  groundWoodsDark: '#68854a',
  hud: '#3a2415',
  hudText: '#ffe9b8',
  accent: '#d94f2b',
  accentLight: '#ff8a3d',
  cream: '#fff3d6',
  dark: '#2b1a0e',
};

// Keys: arrows / WASD move, Space or Shift dashes, P pauses, Enter / Space confirms.
export const KEY_UP = ['ArrowUp', 'KeyW'];
export const KEY_DOWN = ['ArrowDown', 'KeyS'];
export const KEY_LEFT = ['ArrowLeft', 'KeyA'];
export const KEY_RIGHT = ['ArrowRight', 'KeyD'];
export const KEY_DASH = ['Space', 'ShiftLeft', 'ShiftRight'];
export const KEY_CONFIRM = ['Enter', 'Space'];
export const KEY_PAUSE = ['KeyP', 'Escape'];
