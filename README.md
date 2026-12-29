# Loom — Tapestry Loft

A dependency-free, single-screen HTML5 Canvas game with a hand-drawn pixel-art weaving loft.

## Run

Open `index.html` in a modern browser. Run with **A/D** or **Left/Right**, jump with **W**, **Up**, or **Space**, and slide with **S**, **Down**, or **Shift**. Jumping uses gravity and can only start from a supporting surface. Ride the three vertical lifts, jump between their decks, and safely drop back to the floor. Press **E** near a pendulum weight to grab or release its trolley; while grabbed, use **A/D** or **Left/Right** to smoothly move it along its track. Avoid the gravity-driven pendulum weights; collisions knock the racer back. The player has idle, four-frame running, jumping, and sliding poses, all drawn inside a consistent sprite frame.

## Structure

- `index.html` — page structure and fixed 960 × 540 canvas.
- `style.css` — responsive presentation around the 16:9 playfield.
- `game.js` — input, game loop, pixel-art scene, platform lifts, pendulum physics and collision, drawing, and screen bounds.
