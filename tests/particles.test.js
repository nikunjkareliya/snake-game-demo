import { beforeEach, describe, expect, it } from 'vitest';

import { createBurst } from '../src/particles.js';
import { state } from '../src/state.js';

describe('particles', () => {
  beforeEach(() => {
    state.particles = [];
    state.currentSkin = { head: '#ffffff', tail: '#00eaff' };
    state.elapsedSec = 0;
  });

  it('creates particles from the named burst config', () => {
    const created = createBurst({
      x: 100,
      y: 120,
      count: 5,
      speedMin: 10,
      speedMax: 20,
      color: '#ffffff',
      size: 3,
    });

    expect(created).toBe(5);
    expect(state.particles).toHaveLength(5);
    expect(state.particles.every((particle) => particle.color === '#ffffff')).toBe(true);
  });

  it('guards against invalid burst configs', () => {
    const created = createBurst({
      x: 100,
      y: 120,
      count: 3,
      speedMin: Number.NaN,
      speedMax: 20,
    });

    expect(created).toBe(0);
    expect(state.particles).toHaveLength(0);
  });
});
