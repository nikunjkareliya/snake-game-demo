import { describe, expect, it } from 'vitest';

import {
  findEmptyCells,
  isCellOccupied,
  willSnakeCollideWithSelf,
} from '../src/boardRules.js';

function createState(overrides = {}) {
  return {
    snake: [],
    food: { x: 10, y: 10 },
    hazards: [],
    boosters: [],
    coinShower: { coins: [] },
    ...overrides,
  };
}

describe('boardRules', () => {
  it('allows moving into the vacating tail cell on a non-growth move', () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 6 },
      { x: 5, y: 6 },
    ];

    expect(
      willSnakeCollideWithSelf(snake, { x: 5, y: 6 }, { willGrow: false }),
    ).toBe(false);
  });

  it('blocks moving into the tail cell when the snake keeps its tail', () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 6 },
      { x: 5, y: 6 },
    ];

    expect(
      willSnakeCollideWithSelf(snake, { x: 5, y: 6 }, { willGrow: true }),
    ).toBe(true);
  });

  it('blocks moving into an existing body segment', () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 5, y: 4 },
      { x: 4, y: 4 },
      { x: 4, y: 5 },
    ];

    expect(
      willSnakeCollideWithSelf(snake, { x: 5, y: 4 }, { willGrow: false }),
    ).toBe(true);
  });

  it('treats food, hazards, boosters, settled coins, and HUD rows as occupied', () => {
    const state = createState({
      snake: [{ x: 6, y: 6 }],
      food: { x: 7, y: 7 },
      hazards: [{ x: 8, y: 8 }],
      boosters: [{ id: 'shrink', type: 'shrinkRay', x: 9, y: 9 }],
      coinShower: { coins: [{ x: 12, y: 12 }] },
    });

    expect(isCellOccupied(state, { x: 6, y: 6 })).toBe(true);
    expect(isCellOccupied(state, { x: 7, y: 7 })).toBe(true);
    expect(isCellOccupied(state, { x: 8, y: 8 })).toBe(true);
    expect(isCellOccupied(state, { x: 9, y: 9 })).toBe(true);
    expect(isCellOccupied(state, { x: 10, y: 10 })).toBe(true);
    expect(isCellOccupied(state, { x: 12, y: 12 })).toBe(true);
    expect(isCellOccupied(state, { x: 5, y: 2 })).toBe(true);
  });

  it('finds empty cells that avoid occupied spaces and non-playable rows', () => {
    const state = createState({
      snake: [{ x: 0, y: 3 }],
      food: { x: 1, y: 3 },
      hazards: [{ x: 2, y: 3 }],
      boosters: [{ id: 'basket', type: 'coinShower', x: 3, y: 3 }],
      coinShower: { coins: [{ x: 4, y: 3 }] },
    });

    const cells = findEmptyCells(state, { width: 1, height: 1 });

    expect(cells.some((cell) => cell.y < 3)).toBe(false);
    expect(cells.some((cell) => cell.x === 0 && cell.y === 3)).toBe(false);
    expect(cells.some((cell) => cell.x === 1 && cell.y === 3)).toBe(false);
    expect(cells.some((cell) => cell.x === 2 && cell.y === 3)).toBe(false);
    expect(cells.some((cell) => cell.x === 3 && cell.y === 3)).toBe(false);
    expect(cells.some((cell) => cell.x === 4 && cell.y === 3)).toBe(false);
  });
});
