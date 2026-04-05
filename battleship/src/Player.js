import { Gameboard } from './Gameboard.js';

/**
 * @class Player
 * @description Represents a human or computer player, each with their own Gameboard.
 */
export class Player {
  /**
   * @param {'human'|'computer'} type
   */
  constructor(type) {
    if (type !== 'human' && type !== 'computer') {
      throw new Error(`Invalid player type: ${type}`);
    }
    this.type = type;
    this.board = new Gameboard();

    // AI state
    this._huntStack = [];
    this._huntOrigin = null;
    this._lastDir = null;
  }

  /**
   * Makes a random legal attack. Computer uses smart hunt-and-destroy strategy.
   * After a hit, targets adjacent cells; continues along a direction on subsequent hits.
   * @param {Gameboard} opponentBoard
   * @returns {{ row: number, col: number, result: object }}
   */
  randomAttack(opponentBoard) {
    if (this.type !== 'computer') {
      throw new Error('randomAttack() is only for computer players');
    }

    if (this._huntStack.length > 0) {
      return this._huntAttack(opponentBoard);
    }

    // Random scatter attack
    let row, col;
    let attempts = 0;
    do {
      row = Math.floor(Math.random() * 10);
      col = Math.floor(Math.random() * 10);
      attempts++;
      if (attempts > 200) break;
    } while (opponentBoard.isAttacked(row, col));

    const result = opponentBoard.receiveAttack(row, col);
    if (result && result.hit && !result.ship.isSunk()) {
      this._huntOrigin = [row, col];
      this._seedHuntStack(row, col, opponentBoard);
    }
    return { row, col, result };
  }

  /**
   * Attempts a targeted attack from the hunt stack.
   * @param {Gameboard} opponentBoard
   * @returns {{ row: number, col: number, result: object }}
   */
  _huntAttack(opponentBoard) {
    while (this._huntStack.length > 0) {
      const [r, c, dr, dc] = this._huntStack.pop();
      if (opponentBoard.isAttacked(r, c)) continue;

      const result = opponentBoard.receiveAttack(r, c);

      if (result.hit) {
        if (result.ship.isSunk()) {
          // Ship sunk: clear hunt state
          this._huntStack = [];
          this._huntOrigin = null;
          this._lastDir = null;
        } else {
          // Continue in the same direction
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 10 && nc >= 0 && nc < 10 && !opponentBoard.isAttacked(nr, nc)) {
            this._huntStack.unshift([nr, nc, dr, dc]);
          }
        }
      }
      return { row: r, col: c, result };
    }

    // Hunt stack exhausted, fall back to random
    return this.randomAttack(opponentBoard);
  }

  /**
   * Seeds the hunt stack with all 4 neighbors of the hit cell.
   * @param {number} row
   * @param {number} col
   * @param {Gameboard} board
   */
  _seedHuntStack(row, col, board) {
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    dirs.forEach(([dr, dc]) => {
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < 10 && c >= 0 && c < 10 && !board.isAttacked(r, c)) {
        this._huntStack.push([r, c, dr, dc]);
      }
    });
  }

  /** Resets AI state between games */
  resetAI() {
    this._huntStack = [];
    this._huntOrigin = null;
    this._lastDir = null;
  }
}
