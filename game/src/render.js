// Gobble Dash — every pixel: the farm, the kitchen, the woods, the turkey, the
// farmer, the oven, the knives, the HUD and the title / pause / end screens.
// All art is hand-drawn Canvas 2D shapes; no image files, no network.
import { FIELD, HUD_HEIGHT, PALETTE, STAGE_NAMES, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let facing = 1;
  let lastPlayerX = 0;

  function drawBackground(stage, time) {
    // Sky band.
    const sky = ctx.createLinearGradient(0, 0, 0, HUD_HEIGHT + 40);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyMid);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, HUD_HEIGHT + 40);
    // Sun and drifting leaves.
    ctx.fillStyle = '#fff2b0';
    ellipse(ctx, 860, 34, 26, 26);
    ctx.fillStyle = 'rgba(217, 79, 43, 0.55)';
    for (let i = 0; i < 5; i += 1) {
      const lx = ((i * 197 + time * 12) % 1000) - 20;
      const ly = 20 + i * 9 + Math.sin(time + i) * 4;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(time * 0.5 + i);
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
    // Ground.
    const ground = stage === 1 ? PALETTE.groundKitchen : stage === 2 ? PALETTE.groundWoods : PALETTE.groundFarm;
    const groundDark = stage === 1 ? PALETTE.groundKitchenDark : stage === 2 ? PALETTE.groundWoodsDark : PALETTE.groundFarmDark;
    ctx.fillStyle = ground;
    ctx.fillRect(0, FIELD.y - 6, VIEW.width, VIEW.height - FIELD.y + 6);
    if (stage === 1) {
      // Kitchen checker tiles.
      ctx.fillStyle = groundDark;
      const tile = 46;
      for (let ty = FIELD.y; ty < VIEW.height; ty += tile) {
        for (let tx = 0; tx < VIEW.width; tx += tile) {
          if (((tx / tile) | 0) % 2 === ((ty / tile) | 0) % 2) ctx.fillRect(tx, ty, tile, tile);
        }
      }
    } else {
      // Grass / dirt speckles.
      ctx.fillStyle = groundDark;
      for (let i = 0; i < 60; i += 1) {
        const sx = ((i * 137) % 940) + 10;
        const sy = FIELD.y + ((i * 89) % 430) + 10;
        ctx.fillRect(sx, sy, 5, 3);
      }
    }
    // Back fence.
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, FIELD.y - 14, VIEW.width, 6);
    for (let fx = 20; fx < VIEW.width; fx += 90) ctx.fillRect(fx, FIELD.y - 26, 8, 26);
    if (stage === 0) {
      // Pumpkins along the fence.
      for (let i = 0; i < 4; i += 1) {
        const px = 90 + i * 230;
        ctx.fillStyle = '#e86a17';
        ellipse(ctx, px, FIELD.y + 8, 16, 12);
        ctx.fillStyle = '#3f7a2e';
        ctx.fillRect(px - 2, FIELD.y - 6, 4, 8);
      }
    }
    if (stage === 2) {
      // Pine trees along the top and sides.
      ctx.fillStyle = '#2f5d33';
      for (let i = 0; i < 6; i += 1) {
        const tx = 60 + i * 160;
        ctx.beginPath();
        ctx.moveTo(tx, FIELD.y - 8);
        ctx.lineTo(tx - 26, FIELD.y + 42);
        ctx.lineTo(tx + 26, FIELD.y + 42);
        ctx.closePath();
        ctx.fill();
      }
    }
    // The escape gate at the far right, glowing when the stage is nearly done.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(VIEW.width - 26, FIELD.y + 60, 14, 150);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(VIEW.width - 26, FIELD.y + 60, 14, 10);
    ctx.fillStyle = '#ffd76a';
    ellipse(ctx, VIEW.width - 19, FIELD.y + 52, 7, 7);
  }

  function drawHay(hay) {
    ctx.fillStyle = '#e3b93e';
    ellipse(ctx, hay.x + hay.width / 2, hay.y + hay.height / 2, hay.width / 2, hay.height / 2);
    ctx.strokeStyle = '#b98a1e';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(hay.x + hay.width / 2 + i * 12, hay.y + 8);
      ctx.quadraticCurveTo(hay.x + hay.width / 2 + i * 16, hay.y + hay.height / 2, hay.x + hay.width / 2 + i * 12, hay.y + hay.height - 8);
      ctx.stroke();
    }
    text(ctx, 'HIDE', hay.x + hay.width / 2, hay.y + hay.height / 2, 11, '#7a5510', 'center');
  }

  function drawOven(oven, time) {
    ctx.fillStyle = '#7a3b22';
    roundRect(ctx, oven.x, oven.y, oven.width, oven.height, 8);
    ctx.fill();
    ctx.fillStyle = '#a8542f';
    roundRect(ctx, oven.x + 6, oven.y + 6, oven.width - 12, 16, 4);
    ctx.fill();
    // Fire in the door.
    const flicker = Math.sin(oven.flame + time) * 3;
    ctx.fillStyle = '#ff7a1a';
    ellipse(ctx, oven.x + oven.width / 2, oven.y + oven.height - 22, 24 + flicker, 16);
    ctx.fillStyle = '#ffd23d';
    ellipse(ctx, oven.x + oven.width / 2, oven.y + oven.height - 20, 13 + flicker, 9);
    ctx.fillStyle = '#5c2a16';
    ctx.fillRect(oven.x + oven.width / 2 - 30, oven.y + oven.height - 8, 60, 8);
    // Chimney and heat shimmer.
    ctx.fillStyle = '#5c2a16';
    ctx.fillRect(oven.x + oven.width - 26, oven.y - 18, 18, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 3; i += 1) {
      ellipse(ctx, oven.x + 20 + i * 26, oven.y - 8 - Math.sin(time * 2 + i) * 3, 4, 7);
    }
    text(ctx, 'HOT OVEN', oven.x + oven.width / 2, oven.y + 14, 10, '#ffe9b8', 'center');
  }

  function drawCorn(corn, time) {
    const bob = Math.sin(corn.bob + time) * 3;
    ctx.fillStyle = '#3f7a2e';
    ctx.fillRect(corn.x + 8, corn.y + corn.height - 8 + bob, 10, 10);
    ctx.fillStyle = '#ffd23d';
    ellipse(ctx, corn.x + corn.width / 2, corn.y + corn.height / 2 + bob, 11, 15);
    ctx.strokeStyle = '#e0a800';
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(corn.x + corn.width / 2 + i * 6, corn.y + 6 + bob);
      ctx.lineTo(corn.x + corn.width / 2 + i * 6, corn.y + corn.height - 10 + bob);
      ctx.stroke();
    }
  }

  function drawFeather(feather, time) {
    const bob = Math.sin(time * 3) * 3;
    ctx.fillStyle = '#fff3d6';
    ctx.save();
    ctx.translate(feather.x + 12, feather.y + 12 + bob);
    ctx.rotate(0.6);
    ellipse(ctx, 0, 0, 5, 12);
    ctx.restore();
    ctx.fillStyle = '#d94f2b';
    ellipse(ctx, feather.x + 12, feather.y + 20 + bob, 3, 3);
  }

  function drawKnife(knife) {
    ctx.save();
    ctx.translate(knife.x + knife.width / 2, knife.y + knife.height / 2);
    ctx.rotate(knife.angle);
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(-18, -3, 10, 6);
    ctx.restore();
  }

  function drawTurkey(player, state, time) {
    if (player.x > lastPlayerX + 0.5) facing = 1;
    else if (player.x < lastPlayerX - 0.5) facing = -1;
    lastPlayerX = player.x;
    const cx = player.x + player.width / 2;
    const cy = player.y + player.height / 2;
    const blink = state.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    const dashing = state.dashTime > 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    ctx.translate(cx, cy);
    ctx.scale(facing, 1);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, 0, 20, 20, 5);
    // Tail fan.
    const fanColors = ['#8a4b1f', '#b06a28', '#d94f2b', '#e88a2e', '#7a3b22'];
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.rotate(-0.9 + i * 0.45);
      ctx.fillStyle = fanColors[i];
      ellipse(ctx, -24, -6, 7, 17);
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#6b4423';
    ellipse(ctx, 0, 2, 20, 16);
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, 2, 4, 15, 11);
    // Wing.
    ctx.fillStyle = '#5c3a1e';
    ellipse(ctx, -2, 4, 11, 7);
    // Head and neck.
    ctx.fillStyle = '#e8d9c0';
    ellipse(ctx, 14, -14, 9, 10);
    ctx.fillStyle = '#d94f2b';
    ellipse(ctx, 17, -6, 3, 6);
    // Beak.
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath();
    ctx.moveTo(21, -16);
    ctx.lineTo(30, -12);
    ctx.lineTo(21, -9);
    ctx.closePath();
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 16, -17, 2, 2);
    // Legs, running.
    const run = dashing ? Math.sin(time * 30) * 6 : Math.sin(time * 14) * 4;
    ctx.strokeStyle = '#ff8a3d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.lineTo(-6 + run, 22);
    ctx.moveTo(6, 16);
    ctx.lineTo(6 - run, 22);
    ctx.stroke();
    ctx.restore();
    // Dash streak.
    if (dashing) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ellipse(ctx, cx - facing * 30, cy, 16, 5);
    }
  }

  function drawFarmer(farmer, state, time) {
    const cx = farmer.x + farmer.width / 2;
    const cy = farmer.y + farmer.height / 2;
    const windup = farmer.windup > 0;
    const dir = state.player.x + 23 > cx ? 1 : -1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(dir, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, 0, 28, 22, 5);
    // Legs.
    const step = Math.sin(time * 10) * 5;
    ctx.strokeStyle = '#2e4a7a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-6 + step, 28);
    ctx.moveTo(6, 12);
    ctx.lineTo(6 - step, 28);
    ctx.stroke();
    // Overalls.
    ctx.fillStyle = '#2e4a7a';
    roundRect(ctx, -16, -6, 32, 24, 6);
    ctx.fill();
    // Shirt.
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, -16, -20, 32, 16, 6);
    ctx.fill();
    // Raised arm while winding up a throw, or reaching while chasing.
    ctx.strokeStyle = '#e8b88a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(14, -14);
    if (windup) ctx.lineTo(30, -30);
    else ctx.lineTo(28, -6);
    ctx.stroke();
    if (windup) drawKnife({ x: 26, y: -36, width: 34, height: 12, angle: -0.7 });
    // Head.
    ctx.fillStyle = '#e8b88a';
    ellipse(ctx, 2, -28, 11, 11);
    // Straw hat.
    ctx.fillStyle = '#e3b93e';
    ellipse(ctx, 2, -36, 18, 5);
    ellipse(ctx, 2, -40, 10, 5);
    // Angry eyes and moustache.
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -32);
    ctx.lineTo(4, -30);
    ctx.moveTo(12, -32);
    ctx.lineTo(8, -30);
    ctx.stroke();
    ctx.fillStyle = '#5c3a1e';
    ellipse(ctx, 6, -22, 6, 2);
    ctx.restore();
    // "!" when close behind the turkey.
    const gap = Math.abs(state.player.x - farmer.x) + Math.abs(state.player.y - farmer.y);
    if (gap < 220 && farmer.mode === 'chase') {
      text(ctx, '!', cx, cy - 52, 26, PALETTE.accent, 'center');
    }
  }

  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 0, VIEW.width, HUD_HEIGHT);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(0, HUD_HEIGHT - 4, VIEW.width, 4);
    text(ctx, 'GOBBLE DASH', 16, 18, 20, PALETTE.hudText);
    text(ctx, `SCORE ${Math.floor(state.score)}`, 16, 40, 14, '#ffd76a');
    text(ctx, `DISTANCE ${Math.floor(state.distance)} m`, 250, 18, 15, PALETTE.hudText);
    text(ctx, `BEST ${best}`, 250, 40, 14, '#c9a86a');
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      const hx = 470 + i * 30;
      ctx.fillStyle = i < state.lives ? '#ff5a5a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, 34);
      ctx.bezierCurveTo(hx - 9, 24, hx - 16, 32, hx, 42);
      ctx.bezierCurveTo(hx + 16, 32, hx + 9, 24, hx, 34);
      ctx.fill();
    }
    text(ctx, 'LIVES', 470, 14, 11, '#c9a86a');
    // Stage and progress.
    text(ctx, `STAGE ${state.stage + 1}/3 · ${STAGE_NAMES[state.stage]}`, 590, 18, 14, PALETTE.hudText);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, 590, 30, 180, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.accentLight;
    const progress = Math.min(1, state.stageDistance / 420);
    roundRect(ctx, 590, 30, Math.max(8, 180 * progress), 12, 6);
    ctx.fill();
    // Dash cooldown.
    text(ctx, 'DASH', 800, 18, 11, '#c9a86a');
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, 800, 30, 90, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7fd4ff';
    const dashReady = state.dashCooldown <= 0 ? 1 : 1 - state.dashCooldown / 1.1;
    roundRect(ctx, 800, 30, Math.max(8, 90 * dashReady), 12, 6);
    ctx.fill();
    // The farmer's "!" above his head is the warning; the HUD stays clean.
    if (state.hidden) {
      text(ctx, 'HIDDEN IN THE HAY', VIEW.width / 2, HUD_HEIGHT + 24, 13, '#fff3d6', 'center');
    }
  }

  function buttonRect(cx, cy, w, h) {
    return { x: cx - w / 2, y: cy - h / 2, width: w, height: h };
  }

  function drawButton(rect, label, hover) {
    ctx.fillStyle = hover ? PALETTE.accentLight : PALETTE.accent;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
    ctx.stroke();
    text(ctx, label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1, 20, PALETTE.cream, 'center');
  }

  function draw(state, screen, best, mouse) {
    const time = state.time;
    drawBackground(state.stage, time);
    if (screen === SCREEN_TITLE) {
      // Title scene: the farm behind a warm overlay, turkey and farmer on show.
      for (const hay of state.hays) drawHay(hay);
      for (const oven of state.ovens) drawOven(oven, time);
      drawTurkey(state.player, state, time);
      drawFarmer(state.farmer, state, time);
      ctx.fillStyle = 'rgba(43, 26, 14, 0.55)';
      ctx.fillRect(0, HUD_HEIGHT, VIEW.width, VIEW.height - HUD_HEIGHT);
      // A big turkey on show, right of the title, drawn over the dimmed scene.
      ctx.save();
      ctx.translate(810, 420);
      ctx.scale(2.4, 2.4);
      ctx.translate(-23, -20);
      drawTurkey({ x: 0, y: 0, width: 46, height: 40 }, { ...state, invulnerable: 0, dashTime: 0 }, time);
      ctx.restore();
      text(ctx, 'GOBBLE DASH', VIEW.width / 2, 130, 64, '#ffd76a', 'center');
      text(ctx, 'A TURKEY’S GREAT ESCAPE', VIEW.width / 2, 178, 22, PALETTE.cream, 'center');
      text(ctx, 'Thanksgiving is coming. The farmer is hungry. Run, hide, and don’t get carved.', VIEW.width / 2, 214, 16, '#ffe9b8', 'center');
      text(ctx, 'Arrows / WASD to run · SPACE to dash · hide in haystacks · dodge ovens and flying knives', VIEW.width / 2, 244, 15, '#ffd76a', 'center');
      text(ctx, 'Run through the gate again and again — escape all three stages!', VIEW.width / 2, 268, 15, '#ffe9b8', 'center');
      const start = buttonRect(VIEW.width / 2, 330, 240, 56);
      const hover = mouse && mouse.x >= start.x && mouse.x <= start.x + start.width && mouse.y >= start.y && mouse.y <= start.y + start.height;
      drawButton(start, '▶  START THE ESCAPE', hover);
      text(ctx, 'Click the button or press Enter', VIEW.width / 2, 404, 13, '#c9a86a', 'center');
      if (best > 0) text(ctx, `BEST SCORE ${best}`, VIEW.width / 2, 432, 14, '#ffd76a', 'center');
      text(ctx, '3 lives · corn +50 · feathers refill your dash', VIEW.width / 2, 462, 13, '#c9a86a', 'center');
      return { startButton: start };
    }

    for (const hay of state.hays) drawHay(hay);
    for (const oven of state.ovens) drawOven(oven, time);
    for (const corn of state.corns) drawCorn(corn, time);
    for (const feather of state.feathers) drawFeather(feather, time);
    for (const knife of state.knives) drawKnife(knife);
    drawTurkey(state.player, state, time);
    // The hay hides the turkey: draw the stack over it when hidden.
    if (state.hidden) {
      for (const hay of state.hays) {
        if (hay.x < state.player.x + state.player.width && hay.x + hay.width > state.player.x && hay.y < state.player.y + state.player.height && hay.y + hay.height > state.player.y) {
          ctx.globalAlpha = 0.85;
          drawHay(hay);
          ctx.globalAlpha = 1;
        }
      }
    }
    drawFarmer(state.farmer, state, time);

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(state, best);
      if (state.lapFlash > 0) {
        ctx.globalAlpha = Math.min(1, state.lapFlash);
        text(ctx, 'THROUGH THE GATE! +25', VIEW.width / 2, VIEW.height - 24, 18, '#ffd76a', 'center');
        ctx.globalAlpha = 1;
      }
      if (state.stageFlash > 0) {
        ctx.fillStyle = `rgba(43, 26, 14, ${Math.min(0.7, state.stageFlash)})`;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        text(ctx, `STAGE ${state.stage + 1} — ${STAGE_NAMES[state.stage].toUpperCase()}`, VIEW.width / 2, VIEW.height / 2 - 10, 40, '#ffd76a', 'center');
        text(ctx, state.stage === 0 ? 'Outrun the farmer!' : state.stage === 1 ? 'Mind the ovens — it’s hot in here!' : 'Almost free — reach the gate!', VIEW.width / 2, VIEW.height / 2 + 34, 18, PALETTE.cream, 'center');
      }
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(43, 26, 14, 0.6)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        text(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 10, 44, PALETTE.cream, 'center');
        text(ctx, 'Press P or click to keep running', VIEW.width / 2, VIEW.height / 2 + 34, 16, '#ffe9b8', 'center');
      }
      return {};
    }

    // End screen.
    drawHud(state, best);
    ctx.fillStyle = state.escaped ? 'rgba(20, 60, 20, 0.62)' : 'rgba(60, 15, 10, 0.62)';
    ctx.fillRect(0, HUD_HEIGHT, VIEW.width, VIEW.height - HUD_HEIGHT);
    if (state.escaped) {
      text(ctx, 'ESCAPED!', VIEW.width / 2, 150, 64, '#9dff6a', 'center');
      text(ctx, 'The turkey made it to the woods — no Thanksgiving dinner this year.', VIEW.width / 2, 200, 17, PALETTE.cream, 'center');
    } else {
      text(ctx, 'CAUGHT!', VIEW.width / 2, 150, 64, '#ff6a4a', 'center');
      const cause = state.caughtBy === 'oven' ? 'The oven got you — too hot to handle.' : state.caughtBy === 'knife' ? 'A carving knife found its mark.' : 'The farmer caught you. Dinner is served…';
      text(ctx, cause, VIEW.width / 2, 200, 17, PALETTE.cream, 'center');
    }
    text(ctx, `SCORE ${Math.floor(state.score)}   ·   DISTANCE ${Math.floor(state.distance)} m   ·   STAGE ${Math.min(3, state.stage + 1)}/3`, VIEW.width / 2, 244, 18, '#ffd76a', 'center');
    if (Math.floor(state.score) >= best && best > 0) text(ctx, 'NEW BEST SCORE!', VIEW.width / 2, 276, 16, '#9dff6a', 'center');
    else if (best > 0) text(ctx, `BEST SCORE ${best}`, VIEW.width / 2, 276, 16, '#c9a86a', 'center');
    const again = buttonRect(VIEW.width / 2, 330, 240, 56);
    const hover = mouse && mouse.x >= again.x && mouse.x <= again.x + again.width && mouse.y >= again.y && mouse.y <= again.y + again.height;
    drawButton(again, '↻  RUN AGAIN', hover);
    text(ctx, 'Click the button or press Enter', VIEW.width / 2, 404, 13, '#c9a86a', 'center');
    return { againButton: again };
  }

  return { draw };
}
