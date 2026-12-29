(() => {
  "use strict";

  const WIDTH = 960;
  const HEIGHT = 540;
  const PLAYER_RADIUS = 13;
  const PLAYER_SPEED = 260;

  const canvas = document.getElementById("game");
  const context = canvas.getContext("2d");
  const keysDown = new Set();
  const player = {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    radius: PLAYER_RADIUS
  };

  let previousTime = 0;

  function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(WIDTH * pixelRatio);
    canvas.height = Math.round(HEIGHT * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) {
      event.preventDefault();
      keysDown.add(key);
    }
  }

  function update(deltaTime) {
    let horizontal = 0;
    let vertical = 0;

    if (keysDown.has("arrowleft") || keysDown.has("a")) horizontal -= 1;
    if (keysDown.has("arrowright") || keysDown.has("d")) horizontal += 1;
    if (keysDown.has("arrowup") || keysDown.has("w")) vertical -= 1;
    if (keysDown.has("arrowdown") || keysDown.has("s")) vertical += 1;

    if (horizontal !== 0 && vertical !== 0) {
      const diagonalScale = Math.SQRT1_2;
      horizontal *= diagonalScale;
      vertical *= diagonalScale;
    }

    player.x += horizontal * PLAYER_SPEED * deltaTime;
    player.y += vertical * PLAYER_SPEED * deltaTime;
    player.x = Math.max(player.radius, Math.min(WIDTH - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(HEIGHT - player.radius, player.y));
  }

  function draw() {
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = "#141b19";
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.strokeStyle = "rgba(151, 177, 161, 0.075)";
    context.lineWidth = 1;
    for (let x = 24; x < WIDTH; x += 48) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, HEIGHT);
      context.stroke();
    }
    for (let y = 24; y < HEIGHT; y += 48) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(WIDTH, y);
      context.stroke();
    }

    context.strokeStyle = "rgba(215, 243, 106, 0.28)";
    context.strokeRect(12.5, 12.5, WIDTH - 25, HEIGHT - 25);

    context.save();
    context.shadowColor = "rgba(215, 243, 106, 0.55)";
    context.shadowBlur = 24;
    context.fillStyle = "#d7f36a";
    context.beginPath();
    context.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.fillStyle = "rgba(222, 232, 223, 0.45)";
    context.font = "12px Segoe UI, sans-serif";
    context.fillText("Move around the field", 28, HEIGHT - 28);
  }

  function frame(timestamp) {
    const deltaTime = previousTime === 0 ? 0 : Math.min((timestamp - previousTime) / 1000, 1 / 30);
    previousTime = timestamp;

    update(deltaTime);
    draw();
    window.requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", (event) => keysDown.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keysDown.clear());
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  window.requestAnimationFrame(frame);
})();
