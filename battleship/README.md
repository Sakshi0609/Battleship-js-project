# ⚓ Battleship

A fully functional, browser-based Battleship game built with **vanilla JavaScript ES Modules** — no frameworks, no bundlers, no dependencies.

![Battleship Screenshot](https://raw.githubusercontent.com/your-username/battleship/main/assets/screenshot.png)

---

## 🎮 Live Demo

> Open `index.html` in a browser (via a local server — see [Running Locally](#running-locally)).

---

## ✨ Features

| Feature | Details |
|---|---|
| 🚢 Ship placement | Click-to-place with hover preview; rotate with `R` or button |
| 🎲 Random placement | One-click random fleet deployment |
| 🤖 Smart AI | Hunt-and-destroy algorithm: targets adjacent cells after a hit, follows direction on consecutive hits |
| 🎯 Attack log | Last 4 moves shown with hit/miss colour coding |
| 📊 Fleet status | Live damage indicators per ship for both fleets |
| 🏆 Win detection | Game ends immediately when all ships on either side are sunk |
| 🔁 New game | Full reset with one click |

---

## 🗂 Project Structure

```
battleship/
├── index.html              # Entry point — all HTML lives here
├── package.json
├── styles/
│   └── main.css            # All styles (CSS variables + responsive)
├── src/
│   ├── main.js             # Wires GameController + DOMController; starts the game
│   ├── Ship.js             # Ship class — length, hit tracking, isSunk()
│   ├── Gameboard.js        # Gameboard class — placement, attacks, miss tracking
│   ├── Player.js           # Player class — human & computer (AI) types
│   ├── GameController.js   # Game state machine — turns, win detection, ship defs
│   └── DOMController.js    # All DOM rendering and event handling
└── tests/
    └── tests.js            # 37 unit tests (no external test runner needed)
```

---

## 🏛 Architecture

The project follows a strict **separation of concerns**:

```
         ┌─────────────────────────────────┐
         │           index.html            │
         └────────────────┬────────────────┘
                          │ loads
                          ▼
                      main.js
                    ┌────┴────┐
                    │         │
            GameController  DOMController
                    │         │
            ┌───────┴──┐      │ renders
            │          │      ▼
          Player   Gameboard  canvas / DOM
            │
           Ship
```

### `Ship`
Tracks `length`, `hits`, and whether the ship `isSunk()`. Hits are capped at `length` — no over-hitting.

### `Gameboard`
A 10×10 grid. Handles:
- `placeShip(ship, row, col, horizontal)` — validates bounds and overlaps
- `receiveAttack(row, col)` — routes to ship or records miss; returns result object
- `missedShots` / `hitShots` — `Set<string>` for O(1) lookups
- `allSunk()` — win condition check

### `Player`
Owns a `Gameboard`. Computer players have a **hunt-and-destroy** AI:
1. Fires randomly until a hit
2. Seeds a directional stack of adjacent cells
3. Continues along the direction on consecutive hits
4. Clears hunt state when a ship is sunk

### `GameController`
Pure game logic — no DOM access. Emits events via `onStateChange(callback)`:
- `init` · `battleStart` · `humanAttack` · `computerAttack` · `turnChange` · `gameOver`

### `DOMController`
Subscribes to `GameController` events and handles all rendering:
- Canvas drawing (ships, hits, misses, hover previews)
- Fleet status panels
- Placement overlay
- Win screen

---

## 🚀 Running Locally

**Option 1 — `npx serve` (recommended)**
```bash
npx serve . --listen 3000
# open http://localhost:3000
```

**Option 2 — `live-server`**
```bash
npx live-server --port=3000
```

**Option 3 — VS Code**
Install the [Live Server extension](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer), right-click `index.html` → *Open with Live Server*.

> ⚠️ **Do not open `index.html` directly as `file://`** — ES module imports require an HTTP server due to browser CORS policy.

---

## 🧪 Tests

37 unit tests cover every public method of `Ship`, `Gameboard`, and `Player`. Tests run in Node.js with no external dependencies.

```bash
npm test
# or
node tests/tests.js
```

**Test coverage:**

| Class | Tests |
|---|---|
| `Ship` | length, name, hits, hit(), isSunk(), over-hit guard, invalid inputs |
| `Gameboard` | horizontal/vertical placement, bounds, overlaps, receiveAttack, hit/miss tracking, allSunk, reset, getShipCells |
| `Player` | type, own board, randomAttack, no-repeat attacks, human guard |

---

## 🎯 How to Play

1. **Place your ships** — Click anywhere on the placement grid to position each ship. Press **R** or click **Rotate** to switch between horizontal and vertical. Or click **Random & Start** to skip manual placement.
2. **Attack** — Click any cell on the **Enemy Waters** board. Blue dots = misses, red X = hits. A fully red ship panel means it's sunk.
3. **Win** — Sink all 5 enemy ships before the computer sinks yours.

### Ships

| Ship | Length |
|---|---|
| Carrier | 5 |
| Battleship | 4 |
| Cruiser | 3 |
| Submarine | 3 |
| Destroyer | 2 |

---

## 🤖 Computer AI

The AI uses a **hunt-and-destroy** strategy:

- **Hunt phase** — fires at pseudo-random cells it hasn't attacked yet
- **Target phase** — after a hit, queues all 4 orthogonal neighbors
- **Destroy phase** — once a direction yields a second hit, it prioritises continuing along that axis
- **Clean-up** — when a ship sinks, AI resets its hunt state and returns to scatter mode

This creates a noticeably smarter opponent than pure random fire.

---

## 🛠 Extending the Project

| Idea | Where to start |
|---|---|
| Drag-and-drop placement | `DOMController._bindEvents()` — replace click with `dragstart`/`drop` |
| 2-player hot-seat | Add a "pass device" overlay in `DOMController`; add second human `Player` in `GameController` |
| Probability heatmap AI | Replace `_seedHuntStack` in `Player` with a density map approach |
| Sound effects | Hook into `GameController` events in `DOMController._handleGameEvent` |
| Persistent high scores | `localStorage` write on `gameOver` event |

---

## 📝 Design Decisions

- **No bundler** — ES modules work natively in all modern browsers. No Webpack/Vite setup needed for a project this size.
- **No test framework** — A hand-rolled `test()` / `assert()` keeps zero dependencies while covering the full public API.
- **Canvas rendering** — Canvas gives pixel-perfect control over hit/miss/ship visuals without fighting CSS grid cell sizing.
- **Event-driven architecture** — `GameController` never touches the DOM; `DOMController` never mutates game state. Swapping either is straightforward.

---

## 📄 License

MIT — do whatever you like with it.
