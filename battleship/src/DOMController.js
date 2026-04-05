import { SHIP_DEFS } from './GameController.js';

const COLS = 'ABCDEFGHIJ'.split('');
const ROWS = '1234567890'.split('');
const CELL = 36;

/**
 * @class DOMController
 * @description All DOM manipulation lives here. Receives game state events from GameController
 * and renders accordingly. Never directly mutates game objects.
 */
export class DOMController {
  /**
   * @param {GameController} game
   */
  constructor(game) {
    this.game = game;
    this.placeShipIdx = 0;
    this.placeHorizontal = true;
    this.placeHoverCell = null;

    // Canvas refs
    this.enemyCanvas = document.getElementById('enemy-canvas');
    this.playerCanvas = document.getElementById('player-canvas');
    this.placeCanvas = document.getElementById('place-canvas');
    this.ectx = this.enemyCanvas.getContext('2d');
    this.pctx = this.playerCanvas.getContext('2d');
    this.plctx = this.placeCanvas.getContext('2d');

    this._buildLabels();
    this._bindEvents();

    // Wire game events
    game.onStateChange((event, data) => this._handleGameEvent(event, data));
  }

  // ─── Game Event Handler ────────────────────────────────────────────────────

  _handleGameEvent(event, data) {
    switch (event) {
      case 'init':
        this.placeShipIdx = 0;
        this.placeHorizontal = true;
        this._showPlacementOverlay();
        this.render();
        break;

      case 'battleStart':
        document.getElementById('place-overlay').classList.add('hidden');
        this.setStatus('Your turn — click enemy waters to attack', 'accent');
        this.render();
        break;

      case 'humanAttack':
        this.render();
        this.logAttack('You', data.row, data.col, data.result);
        break;

      case 'computerAttack':
        this.render();
        this.logAttack('Enemy', data.row, data.col, data.result);
        break;

      case 'turnChange':
        if (data.turn === 'computer') {
          this.setStatus('Enemy is targeting...', 'dim');
          setTimeout(() => this.game.computerAttack(), 600 + Math.random() * 500);
        } else {
          this.setStatus('Your turn — click enemy waters to attack', 'accent');
        }
        break;

      case 'gameOver':
        this._showWinScreen(data.winner, data.moves);
        break;
    }
  }

  // ─── Labels ────────────────────────────────────────────────────────────────

  _buildLabels() {
    ['enemy-col-labels', 'player-col-labels', 'place-col-labels'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '<div></div>' + COLS.map(c => `<div>${c}</div>`).join('');
    });
    ['enemy-row-labels', 'player-row-labels', 'place-row-labels'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = ROWS.map(r => `<div>${r}</div>`).join('');
    });
  }

  // ─── Event Bindings ────────────────────────────────────────────────────────

  _bindEvents() {
    // Enemy board attacks
    this.enemyCanvas.addEventListener('click', (e) => {
      if (!this.game.isActive || this.game.currentTurn !== 'human') return;
      const { row, col } = this._cellFromEvent(e, this.enemyCanvas);
      this.game.humanAttack(row, col);
    });

    this.enemyCanvas.addEventListener('mousemove', (e) => {
      if (!this.game.isActive || this.game.currentTurn !== 'human') return;
      const { row, col } = this._cellFromEvent(e, this.enemyCanvas);
      this.enemyCanvas.style.cursor =
        this.game.computerPlayer.board.isAttacked(row, col) ? 'not-allowed' : 'crosshair';
    });

    this.enemyCanvas.addEventListener('mouseleave', () => {
      this.enemyCanvas.style.cursor = 'crosshair';
    });

    // Placement canvas
    this.placeCanvas.addEventListener('mousemove', (e) => {
      this.placeHoverCell = this._cellFromEvent(e, this.placeCanvas);
      this._drawPlacementGrid();
    });

    this.placeCanvas.addEventListener('mouseleave', () => {
      this.placeHoverCell = null;
      this._drawPlacementGrid();
    });

    this.placeCanvas.addEventListener('click', (e) => {
      if (this.placeShipIdx >= SHIP_DEFS.length) return;
      const { row, col } = this._cellFromEvent(e, this.placeCanvas);
      if (this.game.placeHumanShip(this.placeShipIdx, row, col, this.placeHorizontal)) {
        this.placeShipIdx++;
        this._updateShipQueue();
        this._drawPlacementGrid();
        if (this.placeShipIdx >= SHIP_DEFS.length) this.game.startBattle();
      }
    });

    // Keyboard rotation
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'r' || e.key === 'R') &&
          !document.getElementById('place-overlay').classList.contains('hidden')) {
        this.toggleRotation();
      }
    });

    // Buttons
    document.getElementById('new-game-btn')?.addEventListener('click', () => window.startNewGame());
    document.getElementById('random-place-btn')?.addEventListener('click', () => {
      this.game.placeShipsRandom('human');
      this._drawPlacementGrid();
    });
    document.getElementById('random-start-btn')?.addEventListener('click', () => {
      this.game.placeShipsRandom('human');
      this.placeShipIdx = SHIP_DEFS.length;
      this.game.startBattle();
    });
    document.getElementById('rotate-btn')?.addEventListener('click', () => this.toggleRotation());
  }

  _cellFromEvent(e, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scale = 360 / rect.width;
    const x = (e.clientX - rect.left) * scale;
    const y = (e.clientY - rect.top) * scale;
    return { row: Math.min(9, Math.max(0, Math.floor(y / CELL))),
             col: Math.min(9, Math.max(0, Math.floor(x / CELL))) };
  }

  // ─── Rendering ─────────────────────────────────────────────────────────────

  render() {
    this._drawBoard(this.ectx, this.game.computerPlayer.board, false);
    this._drawBoard(this.pctx, this.game.humanPlayer.board, true);
    this._renderFleetStatus('enemy-fleet-status', this.game.computerPlayer, false);
    this._renderFleetStatus('player-fleet-status', this.game.humanPlayer, true);
  }

  _drawBoard(ctx, board, revealShips) {
    ctx.clearRect(0, 0, 360, 360);

    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const x = c * CELL, y = r * CELL;
        const ship = board.getShipAt(r, c);

        // Ship body (only on player board or after reveal)
        if (ship && revealShips && !board.isHit(r, c)) {
          ctx.fillStyle = 'rgba(42,100,150,0.6)';
          ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
          ctx.strokeStyle = 'rgba(0,180,255,0.2)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
        }

        // Hit marker
        if (board.isHit(r, c)) {
          ctx.fillStyle = ship && ship.isSunk()
            ? 'rgba(180,0,0,0.8)'
            : 'rgba(139,0,0,0.65)';
          ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
          ctx.strokeStyle = '#ff4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 8, y + 8);   ctx.lineTo(x + CELL - 8, y + CELL - 8);
          ctx.moveTo(x + CELL - 8, y + 8); ctx.lineTo(x + 8, y + CELL - 8);
          ctx.stroke();
        }

        // Miss marker
        if (board.isMiss(r, c)) {
          ctx.fillStyle = 'rgba(60,120,160,0.12)';
          ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
          ctx.fillStyle = 'rgba(180,220,255,0.5)';
          ctx.beginPath();
          ctx.arc(x + CELL / 2, y + CELL / 2, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  _drawPlacementGrid() {
    const board = this.game.humanPlayer.board;
    this.plctx.clearRect(0, 0, 360, 360);

    // Already placed ships
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        if (board.getShipAt(r, c)) {
          const x = c * CELL, y = r * CELL;
          this.plctx.fillStyle = 'rgba(42,100,150,0.7)';
          this.plctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
          this.plctx.strokeStyle = 'rgba(0,180,255,0.3)';
          this.plctx.lineWidth = 1;
          this.plctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
        }
      }
    }

    // Hover preview
    if (this.placeHoverCell && this.placeShipIdx < SHIP_DEFS.length) {
      const { row, col } = this.placeHoverCell;
      const { length } = SHIP_DEFS[this.placeShipIdx];
      const valid = board.canPlace(length, row, col, this.placeHorizontal);

      for (let i = 0; i < length; i++) {
        const r = this.placeHorizontal ? row : row + i;
        const c = this.placeHorizontal ? col + i : col;
        if (r < 10 && c < 10) {
          const x = c * CELL, y = r * CELL;
          this.plctx.fillStyle = valid ? 'rgba(0,212,255,0.25)' : 'rgba(255,68,68,0.25)';
          this.plctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
          this.plctx.strokeStyle = valid ? 'rgba(0,212,255,0.6)' : 'rgba(255,68,68,0.6)';
          this.plctx.lineWidth = 1;
          this.plctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
        }
      }
    }
  }

  _renderFleetStatus(containerId, playerObj, isSelf) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = `<div class="fleet-title">${isSelf ? 'Your Fleet' : 'Enemy Fleet'}</div>`;

    playerObj.board.ships.forEach(({ ship }) => {
      const row = document.createElement('div');
      row.className = 'ship-status-row' + (ship.isSunk() ? ' sunk' : '');

      const icon = document.createElement('div');
      icon.className = 'ship-icon';
      for (let i = 0; i < ship.length; i++) {
        const s = document.createElement('span');
        if (i < ship.hits) s.className = 'hit';
        icon.appendChild(s);
      }
      row.appendChild(icon);

      const label = document.createElement('span');
      label.textContent = ship.name;
      row.appendChild(label);

      el.appendChild(row);
    });
  }

  // ─── Placement Overlay ─────────────────────────────────────────────────────

  _showPlacementOverlay() {
    document.getElementById('win-screen').classList.add('hidden');
    document.getElementById('place-overlay').classList.remove('hidden');
    document.getElementById('log').innerHTML = '';
    this.placeShipIdx = 0;
    this._updateShipQueue();
    this._drawPlacementGrid();
  }

  _updateShipQueue() {
    const el = document.getElementById('ship-queue');
    if (!el) return;
    el.innerHTML = '';
    SHIP_DEFS.forEach(({ name, length }, i) => {
      const item = document.createElement('div');
      item.title = `${name} (${length} cells)`;
      item.className = 'ship-queue-item' +
        (i === this.placeShipIdx ? ' active' : i < this.placeShipIdx ? ' done' : '');
      for (let j = 0; j < length; j++) {
        const s = document.createElement('span');
        item.appendChild(s);
      }
      el.appendChild(item);
    });
  }

  toggleRotation() {
    this.placeHorizontal = !this.placeHorizontal;
    this._drawPlacementGrid();
  }

  // ─── Status & Log ──────────────────────────────────────────────────────────

  setStatus(msg, style = 'accent') {
    const el = document.getElementById('status-bar');
    if (!el) return;
    el.textContent = msg;
    el.dataset.style = style;
    el.style.color = style === 'dim'
      ? 'var(--text-dim)'
      : style === 'danger'
        ? 'var(--hit)'
        : 'var(--accent)';
  }

  logAttack(attacker, row, col, result) {
    const coord = `${COLS[col]}${ROWS[row]}`;
    const log = document.getElementById('log');
    if (!log) return;
    const entry = document.createElement('div');
    entry.className = 'entry ' + (result.hit ? 'hit-log' : 'miss-log');
    if (result.hit) {
      const sunk = result.ship && result.ship.isSunk();
      entry.textContent = `${attacker}: HIT at ${coord}${sunk ? ` — ${result.ship.name} sunk!` : ''}`;
    } else {
      entry.textContent = `${attacker}: Miss at ${coord}`;
    }
    log.prepend(entry);
    while (log.children.length > 4) log.removeChild(log.lastChild);
  }

  // ─── Win Screen ────────────────────────────────────────────────────────────

  _showWinScreen(winner, moves) {
    const ws = document.getElementById('win-screen');
    const wt = document.getElementById('win-title');
    const wtxt = document.getElementById('win-text');
    const wstats = document.getElementById('win-stats');
    if (!ws) return;

    ws.classList.remove('hidden');
    if (winner === 'human') {
      wt.textContent = 'VICTORY';
      wt.className = 'win-title player';
      wtxt.textContent = 'You sank the entire enemy fleet! The seas belong to you.';
    } else {
      wt.textContent = 'DEFEATED';
      wt.className = 'win-title enemy';
      wtxt.textContent = 'Your fleet has been destroyed. Better luck next time, Admiral.';
    }
    wstats.innerHTML = `<span>Total moves: ${moves}</span>`;
  }
}
