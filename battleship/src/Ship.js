/**
 * @class Ship
 * @description Represents a battleship with hit tracking and sunk detection.
 */
export class Ship {
  /**
   * @param {number} length - Number of cells the ship occupies
   * @param {string} name - Display name of the ship
   */
  constructor(length, name) {
    if (!Number.isInteger(length) || length < 1 || length > 5) {
      throw new Error(`Invalid ship length: ${length}. Must be between 1 and 5.`);
    }
    this.length = length;
    this.name = name;
    this._hits = 0;
  }

  /** Registers one hit on this ship. Hits cannot exceed ship length. */
  hit() {
    if (!this.isSunk()) {
      this._hits++;
    }
  }

  /** @returns {number} Current number of hits */
  get hits() {
    return this._hits;
  }

  /**
   * @returns {boolean} True if the ship has been hit on every cell
   */
  isSunk() {
    return this._hits >= this.length;
  }
}
