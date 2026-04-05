import { Ship } from './Ship.js';
import { Player } from './Player.js';

/**
 * Ship definitions used throughout the game.
 */
export const SHIP_DEFS = [
  { name: 'Carrier',    length: 5 },
  { name: 'Battleship', length: 4 },
  { name: 'Cruiser',    length: 3 },
  { name: 'Submarine',  length: 3 },
  { name: 'Destroyer',  length: 2 },
];

/**
 * @class GameController
 * @description Manages game state, turns, and win conditions.
 * Does NOT touch the DOM directly — delegates all rendering to DOMController.
 */
export class GameController {
  constructor() {
    this.humanPlayer = null;
    this.computerPlayer = null;
    this.currentTurn = null;
    this.isActive = false;
    this.moveCount = 0;
    this._onStateChange = null;
  }

  /**
   * Registers a callback for state updates (used by DOMController).
   * @param {Function} cb
   */
  onStateChange(cb) {
    this._onStateChange = cb;
  }

  _emit(event, data = {}) {
    if (this._onStateChange) this._onStateChange(event, data);
  }

  /** Initializes fresh players for a new game. */
  init() {
    this.humanPlayer = new Player('human');
    this.computerPlayer = new Player('computer');
    this.currentTurn = 'human';
    this.isActive = false;
    this.moveCount = 0;
    this._emit('init');
  }

  /**
   * Places ships randomly on a board.
   * @param {'human'|'computer'} target
   */
  placeShipsRandom(target) {
    const board = target === 'human'
      ? this.humanPlayer.board
      : this.computerPlayer.board;

    board.reset();

    SHIP_DEFS.forEach(({ name, length }) => {
      const ship = new Ship(length, name);
      let placed = false;
      let attempts = 0;
      while (!placed && attempts < 500) {
        const row = Math.floor(Math.random() * 10);
        const col = Math.floor(Math.random() * 10);
        const horiz = Math.random() < 0.5;
        placed = board.placeShip(ship, row, col, horiz);
        attempts++;
      }
      if (!placed) throw new Error(`Failed to place ${name} after 500 attempts`);
    });
  }

  /**
   * Places a ship on the human player's board.
   * @param {number} shipIndex - Index into SHIP_DEFS
   * @param {number} row
   * @param {number} col
   * @param {boolean} horizontal
   * @returns {boolean} Success
   */
  placeHumanShip(shipIndex, row, col, horizontal) {
    const { name, length } = SHIP_DEFS[shipIndex];
    const ship = new Ship(length, name);
    return this.humanPlayer.board.placeShip(ship, row, col, horizontal);
  }

  /**
   * Starts the battle phase.
   */
  startBattle() {
    this.isActive = true;
    this.currentTurn = 'human';
    this._emit('battleStart');
  }

  /**
   * Processes a human attack at (row, col) on the computer's board.
   * @param {number} row
   * @param {number} col
   * @returns {boolean} Whether the attack was valid and processed
   */
  humanAttack(row, col) {
    if (!this.isActive || this.currentTurn !== 'human') return false;
    if (this.computerPlayer.board.isAttacked(row, col)) return false;

    const result = this.computerPlayer.board.receiveAttack(row, col);
    if (!result || result.alreadyAttacked) return false;

    this.moveCount++;
    this._emit('humanAttack', { row, col, result });

    if (this.computerPlayer.board.allSunk()) {
      this.isActive = false;
      this._emit('gameOver', { winner: 'human', moves: this.moveCount });
      return true;
    }

    this.currentTurn = 'computer';
    this._emit('turnChange', { turn: 'computer' });
    return true;
  }

  /**
   * Executes the computer's turn.
   * @returns {{ row: number, col: number, result: object }}
   */
  computerAttack() {
    if (!this.isActive || this.currentTurn !== 'computer') return null;

    const attack = this.computerPlayer.randomAttack(this.humanPlayer.board);
    this.moveCount++;
    this._emit('computerAttack', { ...attack });

    if (this.humanPlayer.board.allSunk()) {
      this.isActive = false;
      this._emit('gameOver', { winner: 'computer', moves: this.moveCount });
      return attack;
    }

    this.currentTurn = 'human';
    this._emit('turnChange', { turn: 'human' });
    return attack;
  }
}
