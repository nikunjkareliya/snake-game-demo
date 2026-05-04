import { state } from './state.js';
import { MAX_PARTICLES } from './config.js';
import { getSkinParticlePalette } from './skinPalette.js';
import { MOBILE_PERFORMANCE } from './gameConfig.js';

/**
 * Get max particles based on device type
 * @returns {number} Maximum particle count for current device
 */
function getMaxParticles() {
  const isMobile = window.innerWidth <= 800 ||
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  return isMobile ? MOBILE_PERFORMANCE.maxParticles : MAX_PARTICLES;
}

/**
 * Add a single particle to the shared particle array, enforcing a max cap.
 * @param {object} particle
 */
export function addParticle(particle) {
  const maxParticles = getMaxParticles(); // Dynamic limit based on device
  if (state.particles.length >= maxParticles) {
    // Remove oldest particle to keep array under cap
    state.particles.shift();
  }
  state.particles.push(particle);
}

/**
 * Create a radial burst of particles centered at x,y.
 * @param {object} config
 */
export function createBurst(config) {
  const {
    x,
    y,
    count,
    speedMin,
    speedMax,
    life,
    color,
    shape,
    size,
    palette,
  } = config ?? {};
  const safeCount = Math.max(0, Math.floor(count ?? 0));

  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    safeCount <= 0 ||
    !Number.isFinite(speedMin) ||
    !Number.isFinite(speedMax)
  ) {
    return 0;
  }

  const minSpeed = Math.min(speedMin, speedMax);
  const maxSpeed = Math.max(speedMin, speedMax);
  const resolvedPalette = palette ?? getSkinParticlePalette(state.currentSkin, state.elapsedSec);

  for (let i = 0; i < safeCount; i++) {
    const angle = (i / safeCount) * Math.PI * 2;
    const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
    const colorChoice = color
      ? color
      : resolvedPalette[Math.floor(Math.random() * resolvedPalette.length)];
    const shapeChoice = shape ?? (Math.random() < 0.5 ? 'circle' : 'square');
    const p = {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: life ?? 0.5 + Math.random() * 0.3,
      color: colorChoice,
      shape: shapeChoice,
      size: size ?? 2 + Math.random() * 2
    };

    addParticle(p);
  }

  return safeCount;
}
