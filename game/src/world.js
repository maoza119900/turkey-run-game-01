// Gobble Dash — the world: the turkey, the farmer, knives, ovens, corn, haystacks
// and the three stages. Fixed-step logic, driven only by the seeded PRNG.
import {
  CORN,
  FARMER,
  FIELD,
  HAY,
  KNIFE,
  LIVES,
  OVEN,
  PLAYER,
  STAGE_COUNT,
  STAGE_DISTANCE,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_STAGE = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_THROW = 32;

export const CAUGHT_FARMER = 'farmer';
export const CAUGHT_OVEN = 'oven';
export const CAUGHT_KNIFE = 'knife';

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function centre(entity) {
  return { x: entity.x + entity.width / 2, y: entity.y + entity.height / 2 };
}

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createWorld(rng) {
  // Layout rolls (ovens, hay, corn) run on their own stream so a gameplay roll
  // can never shift where the furniture lands.
  const layout = typeof rng.fork === 'function' ? rng.fork() : rng;
  const state = {
    player: { x: 0, y: 0, width: PLAYER.width, height: PLAYER.height },
    farmer: { x: 0, y: 0, width: FARMER.width, height: FARMER.height, mode: 'chase', timer: 0, windup: 0, throwCooldown: 2.5, wanderX: 0, wanderY: 0 },
    knives: [],
    ovens: [],
    corns: [],
    feathers: [],
    hays: [],
    stage: 0,
    distance: 0,
    stageDistance: 0,
    score: 0,
    lives: LIVES,
    time: 0,
    invulnerable: 0,
    dashTime: 0,
    dashCooldown: 0,
    featherTime: 0,
    hidden: false,
    over: false,
    escaped: false,
    caughtBy: null,
    stageFlash: 0,
    lapFlash: 0,
    throwFlash: 0,
    lastSeen: { x: 0, y: 0 },
  };

  function placeCorn() {
    return {
      x: layout.range(FIELD.x + 40, FIELD.x + FIELD.width - 80),
      y: layout.range(FIELD.y + 30, FIELD.y + FIELD.height - 70),
      width: CORN.width,
      height: CORN.height,
      bob: layout.range(0, 6.28),
    };
  }

  function buildStage(stage) {
    state.ovens = [];
    state.hays = [];
    state.knives = [];
    state.feathers = [];
    state.corns = [];
    const ovenCount = stage === 1 ? 3 : 2;
    for (let i = 0; i < ovenCount; i += 1) {
      state.ovens.push({
        x: FIELD.x + 220 + i * 260 + layout.range(-40, 40),
        y: stage === 1 && i === 1 ? FIELD.y + FIELD.height - OVEN.height - 30 : FIELD.y + layout.range(20, 90),
        width: OVEN.width,
        height: OVEN.height,
        flame: layout.range(0, 6.28),
      });
    }
    const hayCount = stage === 2 ? 3 : 2;
    for (let i = 0; i < hayCount; i += 1) {
      state.hays.push({
        x: FIELD.x + 140 + i * 330 + layout.range(-30, 30),
        y: FIELD.y + FIELD.height - HAY.height - layout.range(10, 120),
        width: HAY.width,
        height: HAY.height,
      });
    }
    for (let i = 0; i < 4; i += 1) state.corns.push(placeCorn());
    state.feathers.push({
      x: FIELD.x + FIELD.width - 120,
      y: FIELD.y + 60,
      width: 24,
      height: 24,
    });
    state.player.x = FIELD.x + 90;
    state.player.y = FIELD.y + FIELD.height / 2 - PLAYER.height / 2;
    state.farmer.x = FIELD.x + 10;
    state.farmer.y = FIELD.y + 40;
    state.farmer.mode = 'chase';
    state.farmer.timer = 0;
    state.farmer.windup = 0;
    state.farmer.throwCooldown = 2.2;
    state.stageDistance = 0;
    state.stageFlash = 1.6;
  }

  function reset() {
    state.stage = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.time = 0;
    state.invulnerable = 0;
    state.dashTime = 0;
    state.dashCooldown = 0;
    state.featherTime = 0;
    state.hidden = false;
    state.over = false;
    state.escaped = false;
    state.caughtBy = null;
    state.stageFlash = 0;
    state.lapFlash = 0;
    state.throwFlash = 0;
    buildStage(0);
  }

  function hurt(cause) {
    if (state.invulnerable > 0 || state.over) return 0;
    state.lives -= 1;
    state.invulnerable = PLAYER.invulnerableTime;
    state.caughtBy = cause;
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function advanceStage() {
    state.stage += 1;
    state.score += 200;
    state.dashCooldown = 0; // a fresh stage starts with a full dash
    if (state.stage >= STAGE_COUNT) {
      state.escaped = true;
      state.over = true;
      return EVENT_STAGE | EVENT_ESCAPED | EVENT_OVER;
    }
    buildStage(state.stage);
    return EVENT_STAGE;
  }

  function step(dt, dir, dash, attract) {
    let events = 0;
    state.time += dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.dashCooldown > 0) state.dashCooldown -= dt;
    if (state.featherTime > 0) state.featherTime -= dt;
    if (state.stageFlash > 0) state.stageFlash -= dt;
    if (state.lapFlash > 0) state.lapFlash -= dt;
    if (state.throwFlash > 0) state.throwFlash -= dt;
    if (state.over) return events;

    const player = state.player;
    const farmer = state.farmer;

    // --- the turkey moves ---
    let moveX = dir.x;
    let moveY = dir.y;
    if (attract) {
      // Title-screen demo: the turkey wanders in a lazy loop on its own.
      moveX = Math.sin(state.time * 0.5) * 0.7;
      moveY = Math.cos(state.time * 0.33) * 0.5;
    }
    if (dash && state.dashCooldown <= 0 && (moveX !== 0 || moveY !== 0)) {
      state.dashTime = PLAYER.dashTime;
      state.dashCooldown = PLAYER.dashCooldown;
    }
    let speed = PLAYER.speed;
    if (state.dashTime > 0) {
      state.dashTime -= dt;
      speed = PLAYER.dashSpeed;
    }
    if (state.featherTime > 0) speed *= 1.25;
    const prevX = player.x;
    player.x = Math.min(FIELD.x + FIELD.width - player.width, Math.max(FIELD.x, player.x + moveX * speed * dt));
    player.y = Math.min(FIELD.y + FIELD.height - player.height, Math.max(FIELD.y, player.y + moveY * speed * dt));
    if (!attract) {
      const gained = Math.max(0, player.x - prevX) / 9;
      state.distance += gained;
      state.stageDistance += gained;
      state.score += gained * 0.5;
      // The gate at the right edge is a portal, not a wall: running through it
      // loops the turkey back to the left side and keeps the escape going.
      // Without this the field would only ever hold ~93 m of rightward running
      // and no stage could be finished.
      if (moveX > 0 && player.x >= FIELD.x + FIELD.width - player.width - 1) {
        player.x = FIELD.x + 10;
        state.score += 25;
        state.lapFlash = 0.9;
      }
    }

    // --- hiding in a haystack ---
    state.hidden = false;
    for (const hay of state.hays) {
      if (overlaps(player, hay)) {
        state.hidden = true;
        break;
      }
    }
    if (!state.hidden) state.lastSeen = centre(player);

    // --- the farmer: chase, search, wind up a knife throw ---
    const farmerSpeed = FARMER.baseSpeed + FARMER.speedPerStage * state.stage;
    const pc = centre(player);
    const fc = centre(farmer);
    if (attract) {
      farmer.x += Math.sin(state.time * 0.4) * 40 * dt;
      farmer.y += Math.cos(state.time * 0.27) * 30 * dt;
    } else if (farmer.windup > 0) {
      farmer.windup -= dt;
      if (farmer.windup <= 0) {
        const dx = pc.x - fc.x;
        const dy = pc.y - fc.y;
        const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        state.knives.push({
          x: fc.x,
          y: fc.y,
          vx: (dx / len) * KNIFE.speed,
          vy: (dy / len) * KNIFE.speed,
          width: KNIFE.width,
          height: KNIFE.height,
          angle: Math.atan2(dy, dx),
        });
        events |= EVENT_THROW;
        state.throwFlash = 0.25;
      }
    } else if (state.hidden) {
      farmer.mode = 'search';
      farmer.timer -= dt;
      if (farmer.timer <= 0) {
        farmer.timer = FARMER.searchTime;
        farmer.wanderX = state.lastSeen.x + rng.range(-160, 160);
        farmer.wanderY = state.lastSeen.y + rng.range(-120, 120);
      }
      const dx = farmer.wanderX - fc.x;
      const dy = farmer.wanderY - fc.y;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      const stepSpeed = farmerSpeed * 0.55;
      farmer.x += (dx / len) * stepSpeed * dt;
      farmer.y += (dy / len) * stepSpeed * dt;
    } else {
      farmer.mode = 'chase';
      const dx = pc.x - fc.x;
      const dy = pc.y - fc.y;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      farmer.x += (dx / len) * farmerSpeed * dt;
      farmer.y += (dy / len) * farmerSpeed * dt;
      farmer.throwCooldown -= dt;
      if (farmer.throwCooldown <= 0 && len < 520) {
        farmer.windup = FARMER.windupTime;
        farmer.throwCooldown = Math.max(1.4, FARMER.throwInterval + FARMER.throwIntervalPerStage * state.stage);
      }
    }
    farmer.x = Math.min(FIELD.x + FIELD.width - farmer.width, Math.max(FIELD.x, farmer.x));
    farmer.y = Math.min(FIELD.y + FIELD.height - farmer.height, Math.max(FIELD.y, farmer.y));

    // --- flying knives ---
    for (let i = state.knives.length - 1; i >= 0; i -= 1) {
      const knife = state.knives[i];
      knife.x += knife.vx * dt;
      knife.y += knife.vy * dt;
      if (
        knife.x < FIELD.x - 60 ||
        knife.x > FIELD.x + FIELD.width + 60 ||
        knife.y < FIELD.y - 60 ||
        knife.y > FIELD.y + FIELD.height + 60
      ) {
        state.knives.splice(i, 1);
        continue;
      }
      if (!attract && overlaps(player, knife)) {
        state.knives.splice(i, 1);
        events |= hurt(CAUGHT_KNIFE);
      }
    }

    // --- ovens burn ---
    if (!attract) {
      for (const oven of state.ovens) {
        oven.flame += dt * 6;
        if (overlaps(player, oven)) events |= hurt(CAUGHT_OVEN);
      }
    }

    // --- corn and feathers ---
    if (!attract) {
      for (let i = state.corns.length - 1; i >= 0; i -= 1) {
        const corn = state.corns[i];
        corn.bob += dt * 3;
        if (overlaps(player, corn)) {
          state.corns.splice(i, 1);
          state.score += CORN.score;
          state.corns.push(placeCorn());
          events |= EVENT_PICKUP;
        }
      }
      for (let i = state.feathers.length - 1; i >= 0; i -= 1) {
        const feather = state.feathers[i];
        if (overlaps(player, feather)) {
          state.feathers.splice(i, 1);
          state.featherTime = PLAYER.featherTime;
          state.dashCooldown = 0;
          state.score += 25;
          events |= EVENT_PICKUP;
        }
      }
    }

    // --- caught by the farmer ---
    if (!attract && dist(pc, fc) < FARMER.catchRadius) {
      state.over = true;
      state.caughtBy = CAUGHT_FARMER;
      state.lives = 0;
      events |= EVENT_OVER;
    }

    // --- stage complete ---
    if (!attract && state.stageDistance >= STAGE_DISTANCE) {
      events |= advanceStage();
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
