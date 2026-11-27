// Gobble Dash — the screenshot scenes behind ?shot=start|play|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { FARMER, FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Is the turkey safe at (x, y) `t` seconds from now, with a little room to spare? */
function spotIsSafe(state, x, y, margin, t) {
  const box = { x, y, width: PLAYER.width, height: PLAYER.height };
  for (const oven of state.ovens) {
    if (box.x < oven.x + oven.width + margin && box.x + box.width + margin > oven.x && box.y < oven.y + oven.height + margin && box.y + box.height + margin > oven.y) return false;
  }
  for (const knife of state.knives) {
    // Knives fly: project them forward, don't test where they were.
    const kx = knife.x + knife.vx * t;
    const ky = knife.y + knife.vy * t;
    if (box.x < kx + knife.width + margin && box.x + box.width + margin > kx && box.y < ky + knife.height + margin && box.y + box.height + margin > ky) return false;
  }
  // The farmer walks too: project him toward the turkey's position right now
  // (one fixed heading for the whole look-ahead), so standing still while he
  // closes in does not look safe — but do not home him onto each sampled
  // future spot, which made every direction look doomed.
  const farmerSpeed = FARMER.baseSpeed + FARMER.speedPerStage * state.stage;
  const fdx = state.player.x + PLAYER.width / 2 - (state.farmer.x + state.farmer.width / 2);
  const fdy = state.player.y + PLAYER.height / 2 - (state.farmer.y + state.farmer.height / 2);
  const flen = Math.max(1, Math.sqrt(fdx * fdx + fdy * fdy));
  const fx = state.farmer.x + (fdx / flen) * farmerSpeed * t;
  const fy = state.farmer.y + (fdy / flen) * farmerSpeed * t;
  const farmerGap = Math.abs(x + PLAYER.width / 2 - (fx + state.farmer.width / 2)) + Math.abs(y + PLAYER.height / 2 - (fy + state.farmer.height / 2));
  return farmerGap > 90;
}

/** Steer right toward the gate, dodging ovens and knives, grabbing nearby corn. */
function autopilot(state, horizon, cautious) {
  const player = state.player;
  const options = [
    { x: 1, y: 0 },
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: 0, y: 0 },
    { x: -1, y: 0 },
  ];
  let best = options[5];
  let bestScore = -Infinity;
  for (const option of options) {
    let safe = Infinity;
    let score = option.x * 6; // moving right is progress — weight it hard
    for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
      const nx = Math.min(FIELD.x + FIELD.width - player.width, Math.max(FIELD.x, player.x + option.x * PLAYER.speed * t));
      const ny = Math.min(FIELD.y + FIELD.height - player.height, Math.max(FIELD.y, player.y + option.y * PLAYER.speed * t));
      if (!spotIsSafe(state, nx, ny, cautious ? 14 : 4, t)) {
        safe = t;
        break;
      }
    }
    if (safe !== Infinity) score -= (horizon - safe) * 40;
    // Keep the farmer behind the turkey: the gap that matters is the signed
    // one (turkey ahead, to the right), not the absolute distance — fleeing
    // left into the wall looks far away but ends cornered.
    const gapAfter = player.x + option.x * PLAYER.speed * horizon - state.farmer.x;
    score += Math.max(-30, Math.min(30, gapAfter / 10));
    if (gapAfter < 0) score -= 25;
    // A corn just ahead is worth a detour.
    for (const corn of state.corns) {
      const dx = corn.x - player.x;
      const dy = corn.y - player.y;
      if (Math.abs(dx) < 120 && Math.abs(dy) < 90) score += (option.x * Math.sign(dx) + option.y * Math.sign(dy)) * 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = option;
    }
  }
  const len = Math.max(1, Math.sqrt(best.x * best.x + best.y * best.y));
  return { x: best.x / len, y: best.y / len };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
    // Pose the pair for the cover: turkey bottom-right, farmer stalking from the left.
    world.state.player.x = 640;
    world.state.player.y = 400;
    world.state.farmer.x = 200;
    world.state.farmer.y = 350;
    world.state.farmer.mode = 'chase';
    return { screen: SCREEN_TITLE, best: 1250 };
  }
  if (name === 'play') {
    // Play a skilled run into stage 2 so the shot shows the kitchen, ovens and knives.
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const dir = autopilot(world.state, 0.7, true);
      const gap = world.state.player.x - world.state.farmer.x;
      const dash = gap < 300;
      if (world.step(STEP, dir, dash, false) & EVENT_OVER) break;
    }
    if (world.state.over) return { screen: SCREEN_OVER, best: 1250 };
    return { screen: SCREEN_PLAY, best: 1250 };
  }
  // End: a slow, careless run — the farmer catches the turkey.
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    const dir = autopilot(world.state, 0.12, false);
    const idle = { x: dir.x * 0.25, y: dir.y * 0.25 };
    if (world.step(STEP, idle, false, false) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: 1250 };
}
