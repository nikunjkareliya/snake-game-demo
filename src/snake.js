import { state } from './state.js';
import { Direction, COLUMNS, ROWS, CELL_SIZE, PARTICLE_COUNT_EAT, PARTICLE_SPEED_EAT_MIN, PARTICLE_SPEED_EAT_MAX, MOTION_TRAIL_INTERVAL, MOTION_TRAIL_PARTICLE_LIFE, MOTION_TRAIL_PARTICLE_SIZE, GROW_ANIMATION_DURATION, MOUTH_ANIM_DURATION } from './config.js';
import { ECONOMY, HAZARDS, MOBILE_PERFORMANCE, VISUAL } from './gameConfig.js';
import { startDeathSequence } from './death.js';
import { spawnFood } from './food.js';
import { createBurst, addParticle } from './particles.js';
import { updateDifficultySnapshot } from './difficulty.js';
import { onFoodEaten, getCurrentFlowMultiplier } from './flow.js';
import { checkHazardCollision } from './hazards.js';
import { explodeBasket, collectShowerCoin, activateShrinkRay, findBoosterAtPosition } from './boosters.js';
import { emitStatsChanged } from './gameEvents.js';
import { saveCurrency } from './persistence.js';
import { isSameCell, willSnakeCollideWithSelf } from './boardRules.js';

export function stepSnake() {
  // Apply direction change immediately (before position calculation)
  state.direction = state.nextDirection;

  const head = state.snake[0];
  const next = { ...head };

  if (state.direction === Direction.Up) next.y -= 1;
  if (state.direction === Direction.Down) next.y += 1;
  if (state.direction === Direction.Left) next.x -= 1;
  if (state.direction === Direction.Right) next.x += 1;

  const foodWillBeEaten = isSameCell(next, state.food);
  const collidingBooster = findBoosterAtPosition(next);
  const willKeepTail = foodWillBeEaten || Boolean(collidingBooster);

  // Check wall collision
  if (next.x < 0 || next.x >= COLUMNS || next.y < 0 || next.y >= ROWS) {
    startDeathSequence();
    return;
  }

  // Check self collision
  if (willSnakeCollideWithSelf(state.snake, next, { willGrow: willKeepTail })) {
    startDeathSequence();
    return;
  }

  // Check hazard collision
  if (checkHazardCollision(next)) {
    console.log('[Snake] Collided with hazard!');
    // Add screen shake on hazard collision
    state.hitShakeTimer = HAZARDS.collisionShakeDuration;
    startDeathSequence();
    return;
  }

  // Move snake
  state.snake.unshift(next);

  // Check food collision
  if (foodWillBeEaten) {
    // Update progression tracking
    state.foodCollectedTotal++;
    state.foodCollected = state.foodCollectedTotal;  // Keep foodCollected in sync

    // Update difficulty tier and speed (food-based progression)
    updateDifficultySnapshot();

    // Update flow system (chain eating)
    onFoodEaten();

    // Calculate score with flow multiplier
    const baseScore = 10;
    const flowMultiplier = getCurrentFlowMultiplier();
    const scoreGained = Math.floor(baseScore * flowMultiplier);
    state.score += scoreGained;

    // Award currency for eating food
    state.currency += ECONOMY.coinPerFood;
    saveCurrency(state.currency);

    emitStatsChanged();
    spawnFood();
    createEatEffect(next);
    // Start grow animation
    state.growTimer = GROW_ANIMATION_DURATION;
  } else {
    // Check booster collision (only if not eating food)
    let boosterCollected = false;
    if (collidingBooster) {
      if (collidingBooster.type === 'coinShower') {
        explodeBasket(collidingBooster.x, collidingBooster.y);
      } else if (collidingBooster.type === 'shrinkRay') {
        activateShrinkRay();
      }
      // TODO: Add handlers for other booster types (gravityWell, etc.)

      createEatEffect(next);

      const boosterIndex = state.boosters.findIndex(
        (booster) => booster.id === collidingBooster.id,
      );
      if (boosterIndex !== -1) {
        state.boosters.splice(boosterIndex, 1);
      }

      boosterCollected = true;
      console.log(`[Snake] Collected booster: ${collidingBooster.type}`);
    }

    // Check shower coin collision (if coin shower is active)
    if (state.coinShower.active) {
      const coinCollected = collectShowerCoin(next.x, next.y);
      if (coinCollected) {
        createCoinCollectionEffect(next);
      }
    }

    // Only pop tail if no food or booster was collected
    if (!boosterCollected) {
      state.snake.pop();
    }
  }
}

export function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }
  
  // Spawn motion trail particles when playing (conditional for mobile performance)
  const shouldSpawnTrail = (() => {
    const isMobile = window.innerWidth <= 800 ||
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    return isMobile ? MOBILE_PERFORMANCE.enableMotionTrail : VISUAL.enableMotionTrail;
  })();

  if (shouldSpawnTrail && state.gameState === 'playing' && state.snake.length > 0) {
    state.motionTrailTimer += dt;
    if (state.motionTrailTimer >= MOTION_TRAIL_INTERVAL) {
      state.motionTrailTimer = 0;
      spawnMotionTrail();
    }
  }

  // Update square fragments created by death fragmentation: they now linger
  // and dissolve (fade + shrink) instead of converting into particle bursts.
  if (state.fragments && state.fragments.length) {
    for (let i = state.fragments.length - 1; i >= 0; i--) {
      const f = state.fragments[i];
      f.life -= dt;
      // update rotation
      if (f.angularVelocity) f.angle += f.angularVelocity * dt;
      // update position by slight velocity so pieces scatter
      if (f.vx) f.x += f.vx * dt;
      if (f.vy) f.y += f.vy * dt;
      // optional small gravity/drift could be added here
      // f.y += dt * 6;
      if (f.life <= 0) {
        // fully dissolved, remove fragment
        state.fragments.splice(i, 1);
      }
    }
  }
}

function spawnMotionTrail() {
  if (state.snake.length === 0) return;
  const head = state.snake[0];
  
  // Use interpolated position for smoother trail placement
  let centerX = head.x * CELL_SIZE + CELL_SIZE / 2;
  let centerY = head.y * CELL_SIZE + CELL_SIZE / 2;
  
  if (state.prevSnake && state.prevSnake[0] && state.moveProgress < 1) {
    const prevHead = state.prevSnake[0];
    const prevX = prevHead.x * CELL_SIZE + CELL_SIZE / 2;
    const prevY = prevHead.y * CELL_SIZE + CELL_SIZE / 2;
    const alpha = state.moveProgress;
    centerX = prevX + (centerX - prevX) * alpha;
    centerY = prevY + (centerY - prevY) * alpha;
  }
  
  addParticle({
    x: centerX + (Math.random() - 0.5) * CELL_SIZE * 0.5,
    y: centerY + (Math.random() - 0.5) * CELL_SIZE * 0.5,
    vx: (Math.random() - 0.5) * 20,
    vy: (Math.random() - 0.5) * 20,
    life: MOTION_TRAIL_PARTICLE_LIFE,
    color: Math.random() < 0.5 ? state.currentSkin.head : state.currentSkin.tail,
    shape: 'circle',
    size: MOTION_TRAIL_PARTICLE_SIZE,
  });
}

export function createEatEffect(pos) {
  const centerX = pos.x * CELL_SIZE + CELL_SIZE / 2;
  const centerY = pos.y * CELL_SIZE + CELL_SIZE / 2;
  
  // Create main particle burst with varied sizes and speeds
  createBurst({
    x: centerX,
    y: centerY,
    count: PARTICLE_COUNT_EAT,
    speedMin: PARTICLE_SPEED_EAT_MIN,
    speedMax: PARTICLE_SPEED_EAT_MAX,
    life: 0.6 + Math.random() * 0.4,
    size: 3 + Math.random() * 3,
  });
  
  // Add a bright flash ring effect
  for (let i = 0; i < 8; i++) {
    const speed = PARTICLE_SPEED_EAT_MAX * 1.5;
    createBurst({
      x: centerX,
      y: centerY,
      count: 1,
      speedMin: speed,
      speedMax: speed,
      life: 0.3,
      size: 5,
      color: '#ffffff',
      shape: 'circle',
    });
  }
  
  // Trigger mouth open animation
  state.mouthOpenTimer = state.mouthOpenTimer || 0;
  state.mouthOpenTimer = Math.max(state.mouthOpenTimer, MOUTH_ANIM_DURATION);
}

function createCoinCollectionEffect(pos) {
  const centerX = pos.x * CELL_SIZE + CELL_SIZE / 2;
  const centerY = pos.y * CELL_SIZE + CELL_SIZE / 2;

  createBurst({
    x: centerX,
    y: centerY,
    count: 6,
    speedMin: 80,
    speedMax: 140,
    life: 0.25,
    color: '#ffff00',
    size: 3,
  });

  createBurst({
    x: centerX,
    y: centerY,
    count: 2,
    speedMin: 120,
    speedMax: 120,
    life: 0.18,
    color: '#ffffff',
    shape: 'circle',
    size: 4,
  });
}

// Death effect is provided by the death module / particles system.
// The dedicated death logic will create bursts when appropriate.
// Keep snake clearing behavior in the death flow.
