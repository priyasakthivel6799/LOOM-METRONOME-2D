# Loom — Tapestry Loft

A dependency-free, single-screen HTML5 Canvas game with a hand-drawn pixel-art weaving loft.

## Run

Open `index.html` in a modern browser. Run with **A/D** or **Left/Right**, jump with **W**, **Up**, or **Space**, and slide with **S**, **Down**, or **Shift**. Jumping supports a short input buffer, coyote time, and variable height; jumping on the beat adds a small boost. Ride the moving lifts, jump between their decks, and safely drop back to the floor. Press **E** near a pendulum weight to grab or release its trolley; while grabbed, use **A/D** or **Left/Right** to move it along its track. Avoid the pendulum weights and collect all three thread spools to progress; each level increases motion speed up to a cap. The HUD tracks level, score, threads, and tempo. Sound is synchronized to the beat and can be toggled with the sound button; it starts after browser interaction. The player has idle, four-frame running, jumping, and sliding poses, with landing and impact effects.

## Structure

- `index.html` — page structure and fixed 960 × 540 canvas.
- `style.css` — responsive presentation around the 16:9 playfield.
- `game.js` — input, game loop, pixel-art scene, platform lifts, pendulum physics and collision, drawing, and screen bounds.
