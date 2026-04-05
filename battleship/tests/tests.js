/**
 * Battleship Unit Tests
 * Run with: node tests/tests.js
 * Tests cover all public interfaces of Ship, Gameboard, and Player.
 */

// Simple test runner (no external deps)
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    → ${err.message}`);
    failed++;
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

function assertEqual(a, b, message) {
  if (a !== b) throw new Error(message || `Expected ${b}, got ${a}`);
}

function assertThrows(fn, message) {
  let threw = false;
  try { fn(); } catch { threw = true; }
  if (!threw) throw new Error(message || 'Expected function to throw');
}

// ─── Inline class definitions (mirrors src/) for Node.js testing ──────────────

class Ship {
  constructor(length, name) {
    if (!Number.isInteger(length) || length < 1 || length > 5)
      throw new Error(`Invalid ship length: ${length}`);
    this.length = length;
    this.name = name;
    this._hits = 0;
  }
  hit() { if (!this.isSunk()) this._hits++; }
  get hits() { return this._hits; }
  isSunk() { return this._hits >= this.length; }
}

class Gameboard {
  constructor() {
    this.size = 10;
    this.grid = Array.from({ length: 10 }, () => Array(10).fill(null));
    this.ships = [];
    this.missedShots = new Set();
    this.hitShots = new Set();
  }
  canPlace(length, row, col, horizontal) {
    for (let i = 0; i < length; i++) {
      const r = horizontal ? row : row + i;
      const c = horizontal ? col + i : col;
      if (r < 0 || r >= 10 || c < 0 || c >= 10) return false;
      if (this.grid[r][c] !== null) return false;
    }
    return true;
  }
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
  receiveAttack(row, col) {
    if (row < 0 || row >= 10 || col < 0 || col >= 10) return null;
    const key = `${row},${col}`;
    if (this.missedShots.has(key) || this.hitShots.has(key))
      return { hit: false, ship: null, alreadyAttacked: true };
    const ship = this.grid[row][col];
    if (ship) { ship.hit(); this.hitShots.add(key); return { hit: true, ship, alreadyAttacked: false }; }
    this.missedShots.add(key);
    return { hit: false, ship: null, alreadyAttacked: false };
  }
  isAttacked(r, c) { const k = `${r},${c}`; return this.missedShots.has(k) || this.hitShots.has(k); }
  isHit(r, c) { return this.hitShots.has(`${r},${c}`); }
  isMiss(r, c) { return this.missedShots.has(`${r},${c}`); }
  getShipAt(r, c) { return this.grid[r][c]; }
  getShipCells(ship) { const e = this.ships.find(s => s.ship === ship); return e ? e.cells : []; }
  allSunk() { return this.ships.length > 0 && this.ships.every(({ ship }) => ship.isSunk()); }
  reset() { this.grid = Array.from({ length: 10 }, () => Array(10).fill(null)); this.ships = []; this.missedShots = new Set(); this.hitShots = new Set(); }
}

class Player {
  constructor(type) {
    if (type !== 'human' && type !== 'computer') throw new Error(`Invalid type: ${type}`);
    this.type = type;
    this.board = new Gameboard();
    this._huntStack = [];
  }
  randomAttack(board) {
    if (this.type !== 'computer') throw new Error('Not a computer player');
    let row, col, attempts = 0;
    do { row = Math.floor(Math.random() * 10); col = Math.floor(Math.random() * 10); attempts++; }
    while (board.isAttacked(row, col) && attempts < 200);
    const result = board.receiveAttack(row, col);
    return { row, col, result };
  }
}

// ═══════════════════════════════════════════════════════════════
// SHIP TESTS
// ═══════════════════════════════════════════════════════════════
console.log('\n📦 Ship');

test('creates ship with correct length', () => {
  const s = new Ship(4, 'Battleship');
  assertEqual(s.length, 4);
});

test('creates ship with correct name', () => {
  const s = new Ship(3, 'Cruiser');
  assertEqual(s.name, 'Cruiser');
});

test('starts with 0 hits', () => {
  const s = new Ship(3, 'Test');
  assertEqual(s.hits, 0);
});

test('hit() increments hit count', () => {
  const s = new Ship(3, 'Test');
  s.hit();
  assertEqual(s.hits, 1);
});

test('multiple hit() calls accumulate', () => {
  const s = new Ship(3, 'Test');
  s.hit(); s.hit();
  assertEqual(s.hits, 2);
});

test('isSunk() returns false initially', () => {
  const s = new Ship(3, 'Test');
  assert(!s.isSunk(), 'Should not be sunk');
});

test('isSunk() returns false when partially hit', () => {
  const s = new Ship(3, 'Test');
  s.hit(); s.hit();
  assert(!s.isSunk());
});

test('isSunk() returns true when all cells hit', () => {
  const s = new Ship(3, 'Test');
  s.hit(); s.hit(); s.hit();
  assert(s.isSunk());
});

test('hit() does not exceed ship length', () => {
  const s = new Ship(2, 'Destroyer');
  s.hit(); s.hit(); s.hit(); s.hit();
  assertEqual(s.hits, 2);
});

test('throws on invalid length (0)', () => {
  assertThrows(() => new Ship(0, 'X'), 'Should throw for length 0');
});

test('throws on invalid length (6)', () => {
  assertThrows(() => new Ship(6, 'X'), 'Should throw for length 6');
});

test('throws on non-integer length', () => {
  assertThrows(() => new Ship(2.5, 'X'), 'Should throw for float');
});

// ═══════════════════════════════════════════════════════════════
// GAMEBOARD TESTS
// ═══════════════════════════════════════════════════════════════
console.log('\n🗂  Gameboard');

test('places ship horizontally', () => {
  const gb = new Gameboard();
  const ship = new Ship(3, 'C');
  assert(gb.placeShip(ship, 0, 0, true));
  assertEqual(gb.getShipAt(0, 0), ship);
  assertEqual(gb.getShipAt(0, 1), ship);
  assertEqual(gb.getShipAt(0, 2), ship);
});

test('places ship vertically', () => {
  const gb = new Gameboard();
  const ship = new Ship(3, 'C');
  assert(gb.placeShip(ship, 0, 0, false));
  assertEqual(gb.getShipAt(0, 0), ship);
  assertEqual(gb.getShipAt(1, 0), ship);
  assertEqual(gb.getShipAt(2, 0), ship);
});

test('prevents out-of-bounds horizontal placement', () => {
  const gb = new Gameboard();
  const ship = new Ship(5, 'Carrier');
  assert(!gb.placeShip(ship, 0, 7, true), 'Should reject out-of-bounds');
});

test('prevents out-of-bounds vertical placement', () => {
  const gb = new Gameboard();
  const ship = new Ship(5, 'Carrier');
  assert(!gb.placeShip(ship, 7, 0, false));
});

test('prevents overlapping ships', () => {
  const gb = new Gameboard();
  const a = new Ship(3, 'A');
  const b = new Ship(3, 'B');
  gb.placeShip(a, 0, 0, true);
  assert(!gb.placeShip(b, 0, 2, false), 'Should reject overlap');
});

test('receiveAttack registers a hit', () => {
  const gb = new Gameboard();
  const ship = new Ship(3, 'C');
  gb.placeShip(ship, 0, 0, true);
  const result = gb.receiveAttack(0, 0);
  assert(result.hit);
  assertEqual(result.ship, ship);
});

test('receiveAttack registers a miss', () => {
  const gb = new Gameboard();
  const result = gb.receiveAttack(5, 5);
  assert(!result.hit);
  assert(gb.isMiss(5, 5));
});

test('receiveAttack returns alreadyAttacked for repeated attack', () => {
  const gb = new Gameboard();
  gb.receiveAttack(0, 0);
  const r2 = gb.receiveAttack(0, 0);
  assert(r2.alreadyAttacked);
});

test('receiveAttack delegates hit to ship', () => {
  const gb = new Gameboard();
  const ship = new Ship(3, 'C');
  gb.placeShip(ship, 0, 0, true);
  gb.receiveAttack(0, 0);
  assertEqual(ship.hits, 1);
});

test('missedShots tracks missed coordinates', () => {
  const gb = new Gameboard();
  gb.receiveAttack(4, 4);
  assert(gb.isMiss(4, 4));
  assert(!gb.isHit(4, 4));
});

test('hitShots tracks hit coordinates', () => {
  const gb = new Gameboard();
  const ship = new Ship(1, 'Boat');
  gb.placeShip(ship, 2, 2, true);
  gb.receiveAttack(2, 2);
  assert(gb.isHit(2, 2));
  assert(!gb.isMiss(2, 2));
});

test('allSunk returns false when ships remain', () => {
  const gb = new Gameboard();
  gb.placeShip(new Ship(2, 'D'), 0, 0, true);
  assert(!gb.allSunk());
});

test('allSunk returns true when all ships sunk', () => {
  const gb = new Gameboard();
  const ship = new Ship(1, 'Boat');
  gb.placeShip(ship, 0, 0, true);
  gb.receiveAttack(0, 0);
  assert(gb.allSunk());
});

test('allSunk returns false for empty board', () => {
  const gb = new Gameboard();
  assert(!gb.allSunk(), 'Empty board should not be allSunk');
});

test('multiple ships: allSunk requires all ships sunk', () => {
  const gb = new Gameboard();
  const a = new Ship(1, 'A');
  const b = new Ship(1, 'B');
  gb.placeShip(a, 0, 0, true);
  gb.placeShip(b, 5, 5, true);
  gb.receiveAttack(0, 0);
  assert(!gb.allSunk(), 'Second ship still afloat');
  gb.receiveAttack(5, 5);
  assert(gb.allSunk());
});

test('reset clears all state', () => {
  const gb = new Gameboard();
  gb.placeShip(new Ship(2, 'D'), 0, 0, true);
  gb.receiveAttack(0, 0);
  gb.reset();
  assertEqual(gb.ships.length, 0);
  assertEqual(gb.getShipAt(0, 0), null);
  assert(!gb.isAttacked(0, 0));
});

test('getShipCells returns correct cells', () => {
  const gb = new Gameboard();
  const ship = new Ship(3, 'C');
  gb.placeShip(ship, 2, 3, true);
  const cells = gb.getShipCells(ship);
  assertEqual(cells.length, 3);
  assertEqual(cells[0][0], 2); assertEqual(cells[0][1], 3);
  assertEqual(cells[2][0], 2); assertEqual(cells[2][1], 5);
});

// ═══════════════════════════════════════════════════════════════
// PLAYER TESTS
// ═══════════════════════════════════════════════════════════════
console.log('\n👤 Player');

test('human player has correct type', () => {
  const p = new Player('human');
  assertEqual(p.type, 'human');
});

test('computer player has correct type', () => {
  const p = new Player('computer');
  assertEqual(p.type, 'computer');
});

test('player has own Gameboard instance', () => {
  const p = new Player('human');
  assert(p.board instanceof Gameboard);
});

test('two players have different boards', () => {
  const p1 = new Player('human');
  const p2 = new Player('computer');
  assert(p1.board !== p2.board);
});

test('throws on invalid player type', () => {
  assertThrows(() => new Player('robot'), 'Should throw for invalid type');
});

test('computer randomAttack returns a valid coordinate', () => {
  const computer = new Player('computer');
  const target = new Gameboard();
  const { row, col } = computer.randomAttack(target);
  assert(row >= 0 && row < 10);
  assert(col >= 0 && col < 10);
});

test('computer does not attack same cell twice', () => {
  const computer = new Player('computer');
  const target = new Gameboard();
  const attacked = new Set();
  for (let i = 0; i < 50; i++) {
    const { row, col } = computer.randomAttack(target);
    const key = `${row},${col}`;
    assert(!attacked.has(key), `Attacked ${key} twice!`);
    attacked.add(key);
  }
});

test('human player cannot call randomAttack', () => {
  const p = new Player('human');
  const target = new Gameboard();
  assertThrows(() => p.randomAttack(target), 'Human should not be able to randomAttack');
});

// ─── Summary ──────────────────────────────────────────────────────────────────
const total = passed + failed;
console.log(`\n${'─'.repeat(40)}`);
console.log(`Results: ${passed}/${total} tests passed`);
if (failed > 0) {
  console.error(`         ${failed} test(s) FAILED`);
  process.exit(1);
} else {
  console.log('         All tests passing ✓');
}
