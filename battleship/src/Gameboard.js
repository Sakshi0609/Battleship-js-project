import { Ship } from './Ship.js';

/**
 * @class Gameboard
 * @description 10x10 grid managing ship placement, attack tracking, and win detection.
 */
export class Gameboard {
  constructor() {
    this.size = 10;
    /** @type {(Ship|null)[][]} */
    this.grid = Array.from({ length: 10 }, () => Array(10).fill(null));
    /** @type {Array<{ship: Ship, cells: [number,number][]}>} */
    this.ships = [];
    /** @type {Set<string>} */
    this.missedShots = new Set();
    /** @type {Set<string>} */
    this.hitShots = new Set();
  }

  /**
   * Checks if a ship can be legally placed at the given position.
   * @param {number} length - Length of ship to test
   * @param {number} row - Starting row
   * @param {number} col - Starting column
   * @param {boolean} horizontal - True for horizontal, false for vertical
   * @returns {boolean}
   */
  canPlace(length, row, col, horizontal) {
    for (let i = 0; i < length; i++) {
      const r = horizontal ? row : row + i;
      const c = horizontal ? col + i : col;
      if (r < 0 || r >= 10 || c < 0 || c >= 10) return false;
      if (this.grid[r][c] !== null) return false;
    }
    return true;
  }

  /**
   * Places a ship on the board at the specified position.
   * @param {Ship} ship - Ship instance to place
   * @param {number} row - Starting row (0-9)
   * @param {number} col - Starting column (0-9)
   * @param {boolean} horizontal - Orientation
   * @returns {boolean} True if placement succeeded
   */
  placeShip(ship, row, col, horizontal) {
    if (!this.canPlace(ship.length, row, col, horizontal)) return false;

    const cells = [];
    for (let i = 0; i < ship.length; i++) {
      const r = horizontal ? row : row + i;
      const c = horizontal ? col + i : col;
      this.grid[r][c] = ship;
      cells.push([r, c]);
    }
    this.ships.push({ ship, cells });
    return true;
  }

  /**
   * Processes an attack at the given coordinates.
   * @param {number} row
   * @param {number} col
   * @returns {{ hit: boolean, ship: Ship|null, alreadyAttacked: boolean }|null}
   */
  receiveAttack(row, col) {
    if (row < 0 || row >= 10 || col < 0 || col >= 10) return null;

    const key = `${row},${col}`;
    if (this.missedShots.has(key) || this.hitShots.has(key)) {
      return { hit: false, ship: null, alreadyAttacked: true };
    }

    const ship = this.grid[row][col];
    if (ship) {
      ship.hit();
      this.hitShots.add(key);
      return { hit: true, ship, alreadyAttacked: false };
    } else {
      this.missedShots.add(key);
      return { hit: false, ship: null, alreadyAttacked: false };
    }
  }

  /**
   * @param {number} row
   * @param {number} col
   * @returns {boolean}
   */
  isAttacked(row, col) {
    const key = `${row},${col}`;
    return this.missedShots.has(key) || this.hitShots.has(key);
  }

  /**
   * @param {number} row
   * @param {number} col
   * @returns {boolean}
   */
  isHit(row, col) {
    return this.hitShots.has(`${row},${col}`);
  }

  /**
   * @param {number} row
   * @param {number} col
   * @returns {boolean}
   */
  isMiss(row, col) {
    return this.missedShots.has(`${row},${col}`);
  }

  /**
   * @param {number} row
   * @param {number} col
   * @returns {Ship|null}
   */
  getShipAt(row, col) {
    return this.grid[row][col];
  }

  /**
   * Returns the cells occupied by a given ship.
   * @param {Ship} ship
   * @returns {[number,number][]}
   */
  getShipCells(ship) {
    const entry = this.ships.find(s => s.ship === ship);
    return entry ? entry.cells : [];
  }

  /**
   * @returns {boolean} True if every ship on this board has been sunk
   */
  allSunk() {
    return this.ships.length > 0 && this.ships.every(({ ship }) => ship.isSunk());
  }

  /** Resets the board to empty state */
  reset() {
    this.grid = Array.from({ length: 10 }, () => Array(10).fill(null));
    this.ships = [];
    this.missedShots = new Set();
    this.hitShots = new Set();
  }
}
