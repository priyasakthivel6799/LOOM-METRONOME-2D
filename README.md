# Loom — Tapestry Loft

A dependency-free, single-screen HTML5 Canvas game with a hand-drawn pixel-art weaving loft.

## Run

Open `index.html` in a modern browser. Guide the racer around the loft with **WASD** or the **arrow keys**, press **Space** to jump, and hold **Shift** to slide. The player has idle, four-frame running, jumping, and sliding poses, all drawn inside a consistent sprite frame.

## Structure

- `index.html` — page structure and fixed 960 × 540 canvas.
- `style.css` — responsive presentation around the 16:9 playfield.
- `game.js` — input, game loop, pixel-art scene, drawing, and screen bounds.
