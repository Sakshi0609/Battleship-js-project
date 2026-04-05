/**
 * main.js — Entry point
 * Instantiates GameController and DOMController, then starts the game.
 */
import { GameController } from './GameController.js';
import { DOMController } from './DOMController.js';

const game = new GameController();
const dom  = new DOMController(game);

/** Global helper called by DOM buttons and the win screen "Play Again" button */
function startNewGame() {
  game.init();
  game.placeShipsRandom('computer');
}

// Expose to window so inline onclick attributes (if any) can call it
window.startNewGame = startNewGame;

// Wire "New Game" and "Play Again" buttons
document.getElementById('new-game-btn')?.addEventListener('click', startNewGame);
document.getElementById('play-again-btn')?.addEventListener('click', startNewGame);

// Kick off the first game
startNewGame();
