import { COLUMNS, ROWS } from './config.js';

const HUD_ROW_COUNT = 3;

export function isSameCell(a, b) {
  return Boolean(a && b) && a.x === b.x && a.y === b.y;
}

export function isPlayableRow(y) {
  return y >= HUD_ROW_COUNT && y < ROWS;
}

export function isWithinBounds(position, width = 1, height = 1) {
  if (!position) return false;

  return (
    position.x >= 0 &&
    position.y >= 0 &&
    position.x + width <= COLUMNS &&
    position.y + height <= ROWS
  );
}

export function getBoosterFootprint(booster) {
  if (booster?.type === 'shrinkRay') {
    return { width: 2, height: 2 };
  }

  return { width: 1, height: 1 };
}

export function getBoosterCells(booster) {
  const { width, height } = getBoosterFootprint(booster);
  const cells = [];

  for (let x = booster.x; x < booster.x + width; x++) {
    for (let y = booster.y; y < booster.y + height; y++) {
      cells.push({ x, y });
    }
  }

  return cells;
}

export function isPositionInBooster(position, booster) {
  return getBoosterCells(booster).some((cell) => isSameCell(cell, position));
}

export function willSnakeCollideWithSelf(snake, nextPosition, options = {}) {
  if (!Array.isArray(snake) || snake.length === 0 || !nextPosition) {
    return false;
  }

  const willGrow = Boolean(options.willGrow);
  const occupiedSegments = willGrow ? snake : snake.slice(0, -1);

  return occupiedSegments.some((segment) => isSameCell(segment, nextPosition));
}

export function isCellOccupied(state, position, options = {}) {
  if (!position) return true;

  const {
    includeSnake = true,
    includeFood = true,
    includeHazards = true,
    includeBoosters = true,
    includeSettledCoins = true,
    requirePlayableRow = true,
  } = options;

  if (!isWithinBounds(position)) return true;
  if (requirePlayableRow && !isPlayableRow(position.y)) return true;

  if (includeSnake && state.snake?.some((segment) => isSameCell(segment, position))) {
    return true;
  }

  if (includeFood && isSameCell(state.food, position)) {
    return true;
  }

  if (includeHazards && state.hazards?.some((hazard) => isSameCell(hazard, position))) {
    return true;
  }

  if (
    includeBoosters &&
    state.boosters?.some((booster) => isPositionInBooster(position, booster))
  ) {
    return true;
  }

  if (
    includeSettledCoins &&
    state.coinShower?.coins?.some((coin) => isSameCell(coin, position))
  ) {
    return true;
  }

  return false;
}

export function isAreaFree(state, origin, options = {}) {
  const {
    width = 1,
    height = 1,
    predicate = null,
  } = options;

  if (!isWithinBounds(origin, width, height)) {
    return false;
  }

  for (let x = origin.x; x < origin.x + width; x++) {
    for (let y = origin.y; y < origin.y + height; y++) {
      const cell = { x, y };

      if (!isPlayableRow(cell.y)) {
        return false;
      }

      if (isCellOccupied(state, cell, options)) {
        return false;
      }

      if (typeof predicate === 'function' && !predicate(cell, origin)) {
        return false;
      }
    }
  }

  return true;
}

export function findEmptyCells(state, options = {}) {
  const {
    width = 1,
    height = 1,
    minY = HUD_ROW_COUNT,
    predicate = null,
  } = options;
  const emptyCells = [];

  for (let x = 0; x <= COLUMNS - width; x++) {
    for (let y = minY; y <= ROWS - height; y++) {
      const origin = { x, y };

      if (isAreaFree(state, origin, { ...options, width, height, predicate })) {
        emptyCells.push(origin);
      }
    }
  }

  return emptyCells;
}
