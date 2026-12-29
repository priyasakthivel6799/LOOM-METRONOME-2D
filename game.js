(() => {
  "use strict";

  const WIDTH = 960;
  const HEIGHT = 540;
  const ART_WIDTH = 240;
  const ART_HEIGHT = 135;
  const PLAYER_RADIUS = 5;
  const PLAYER_SPEED = 48;

  const canvas = document.getElementById("game");
  const context = canvas.getContext("2d");
  const artCanvas = document.createElement("canvas");
  artCanvas.width = ART_WIDTH;
  artCanvas.height = ART_HEIGHT;
  const art = artCanvas.getContext("2d");
  const keysDown = new Set();
  const player = {
    x: ART_WIDTH / 2,
    y: 120,
    radius: PLAYER_RADIUS
  };

  let previousTime = 0;

  function block(x, y, width, height, color) {
    art.fillStyle = color;
    art.fillRect(x, y, width, height);
  }

  function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(WIDTH * pixelRatio);
    canvas.height = Math.round(HEIGHT * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.imageSmoothingEnabled = false;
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
    player.x = Math.max(player.radius, Math.min(ART_WIDTH - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(ART_HEIGHT - player.radius, player.y));
  }

  function drawRug(x, y, width, height, colors) {
    const [base, trim, accent, light] = colors;
    block(x - 1, y - 2, width + 2, 2, "#49382e");
    block(x, y, width, height, base);
    block(x + 2, y + 2, width - 4, height - 4, trim);
    block(x + 3, y + 3, width - 6, height - 6, base);

    for (let row = y + 4; row < y + height - 4; row += 6) {
      block(x + 4, row, width - 8, 1, accent);
      block(x + 4, row + 2, width - 8, 1, trim);
    }

    const centerX = x + Math.floor(width / 2);
    const centerY = y + Math.floor(height / 2);
    block(centerX - 3, centerY - 5, 6, 10, accent);
    block(centerX - 5, centerY - 2, 10, 4, accent);
    block(centerX - 2, centerY - 3, 4, 6, light);
    block(centerX - 1, centerY - 1, 2, 2, trim);

    for (let fringe = x + 2; fringe < x + width - 1; fringe += 4) {
      block(fringe, y + height, 2, 2, light);
    }
  }

  function drawSpool(x, y, thread) {
    block(x, y + 1, 7, 8, "#49352a");
    block(x + 1, y, 5, 1, "#d5ad76");
    block(x + 1, y + 2, 5, 5, thread);
    block(x + 2, y + 3, 3, 1, "#f1d59a");
    block(x + 2, y + 5, 3, 1, thread);
    block(x + 1, y + 8, 5, 1, "#d5ad76");
  }

  function drawGear(x, y, color) {
    block(x - 1, y - 5, 3, 11, "#45352d");
    block(x - 5, y - 1, 11, 3, "#45352d");
    block(x - 3, y - 4, 7, 8, color);
    block(x - 4, y - 2, 9, 4, color);
    block(x - 1, y - 1, 3, 3, "#5a4031");
    block(x, y, 1, 1, "#e5bd72");
  }

  function drawLoom(x, y, width, height, colors) {
    const [cloth, stripe, highlight] = colors;

    block(x + 2, y + 2, width - 4, 3, "#543a2d");
    block(x + 4, y + 2, width - 8, 1, "#bd8851");
    block(x + 5, y + 5, 3, height - 7, "#51382c");
    block(x + width - 8, y + 5, 3, height - 7, "#51382c");
    block(x + 6, y + 7, 1, height - 13, "#c08b53");
    block(x + width - 7, y + 7, 1, height - 13, "#c08b53");
    block(x + 1, y + height - 5, width - 2, 4, "#62432f");
    block(x + 4, y + height - 2, 5, 2, "#3d3029");
    block(x + width - 9, y + height - 2, 5, 2, "#3d3029");

    block(x + 9, y + 9, width - 18, height - 22, "#f1d59a");
    for (let thread = x + 11; thread < x + width - 10; thread += 2) {
      block(thread, y + 9, 1, height - 22, thread % 4 === 1 ? "#9a7958" : "#dfc797");
    }

    block(x + 10, y + 13, width - 20, height - 31, cloth);
    for (let row = y + 14; row < y + height - 20; row += 4) {
      block(x + 10, row, width - 20, 1, stripe);
    }
    block(x + 11, y + 16, 2, 3, highlight);
    block(x + width - 13, y + 16, 2, 3, highlight);
    block(x + 10, y + height - 19, width - 20, 2, "#5c4333");
    for (let tassel = x + 11; tassel < x + width - 10; tassel += 3) {
      block(tassel, y + height - 17, 1, 3, "#edc879");
    }

    block(x + 3, y + 9, 1, 2, "#d7aa69");
    block(x + width - 4, y + 9, 1, 2, "#d7aa69");
    drawGear(x + width - 3, y + height - 12, "#bd8650");
    drawGear(x + 3, y + height - 12, "#9d7046");
  }

  function drawLoft() {
    block(0, 0, ART_WIDTH, ART_HEIGHT, "#8d7256");
    block(0, 0, ART_WIDTH, 104, "#b99b73");

    block(0, 0, ART_WIDTH, 9, "#493930");
    block(0, 7, ART_WIDTH, 3, "#74533b");
    for (let beam = 5; beam < ART_WIDTH; beam += 38) {
      block(beam, 1, 2, 6, "#886343");
      block(beam + 2, 1, 1, 6, "#b1804e");
    }
    block(4, 9, 3, 95, "#70513b");
    block(6, 9, 1, 95, "#b1804e");
    block(233, 9, 3, 95, "#70513b");
    block(233, 9, 1, 95, "#b1804e");

    for (let course = 15; course < 101; course += 17) {
      block(8, course, 224, 1, "rgba(77, 54, 41, 0.22)");
      block(30, course + 1, 1, 4, "rgba(77, 54, 41, 0.18)");
      block(156, course + 1, 1, 4, "rgba(77, 54, 41, 0.18)");
    }

    block(14, 16, 39, 38, "#513b30");
    block(16, 18, 35, 34, "#e5d6a5");
    block(18, 20, 31, 30, "#bdd8be");
    block(19, 38, 12, 12, "#8aab84");
    block(33, 34, 15, 16, "#87a28a");
    block(19, 44, 8, 6, "#697e64");
    block(35, 40, 11, 10, "#667a5e");
    block(31, 20, 2, 30, "#765039");
    block(18, 33, 31, 2, "#765039");
    block(13, 16, 3, 39, "#3f3029");
    block(52, 16, 3, 39, "#3f3029");
    block(14, 15, 41, 3, "#c58d55");

    block(62, 16, 2, 20, "#704c34");
    block(61, 34, 37, 2, "#704c34");
    block(63, 35, 34, 1, "#c18a51");
    drawSpool(65, 24, "#ba5448");
    drawSpool(74, 24, "#e6bd64");
    drawSpool(83, 24, "#528f83");
    drawSpool(92, 24, "#986b9b");

    block(140, 16, 2, 21, "#704c34");
    block(139, 35, 38, 2, "#704c34");
    block(141, 36, 34, 1, "#c18a51");
    drawSpool(144, 25, "#528f83");
    drawSpool(153, 25, "#df755b");
    drawSpool(162, 25, "#dfbd67");
    drawSpool(171, 25, "#8074ad");

    drawRug(183, 15, 39, 32, ["#754554", "#d4a554", "#4d827b", "#f0d99e"]);
    block(180, 12, 45, 2, "#503a2f");
    for (let cord = 184; cord < 222; cord += 6) {
      block(cord, 9, 1, 6, "#806342");
    }

    block(116, 10, 1, 7, "#47372c");
    block(113, 15, 7, 2, "#49362b");
    block(114, 17, 5, 4, "#e4ae59");
    block(115, 18, 3, 2, "#ffe4a0");
    block(113, 21, 7, 1, "#9a6940");
    block(115, 22, 3, 2, "#f2c774");

    for (let cord = 70; cord < 101; cord += 5) {
      block(cord, 37, 1, 13, "#a7835d");
    }
    drawRug(68, 47, 36, 23, ["#39776f", "#d6ac60", "#b94f45", "#f1d69b"]);
    block(66, 45, 40, 2, "#503a2e");
    for (let fringe = 69; fringe < 103; fringe += 5) {
      block(fringe, 70, 2, 3, "#ead08d");
    }

    drawLoom(50, 55, 55, 48, ["#b94f45", "#e7bd65", "#f4d899"]);
    drawLoom(137, 50, 58, 53, ["#3e8177", "#dfb75d", "#f1d59a"]);
    drawGear(117, 86, "#c18b51");
    drawGear(205, 86, "#b87847");

    block(111, 32, 1, 16, "#70513b");
    block(109, 47, 5, 2, "#8a6241");
    block(116, 32, 1, 12, "#70513b");
    block(114, 43, 5, 2, "#8a6241");

    block(0, 101, ART_WIDTH, 4, "#50392d");
    block(0, 105, ART_WIDTH, 30, "#765039");
    for (let plank = 0; plank < 4; plank += 1) {
      const y = 108 + plank * 7;
      block(0, y, ART_WIDTH, 1, "#4e382d");
      block(0, y + 1, ART_WIDTH, 1, "#986a43");
      for (let seam = (plank % 2) * 18; seam < ART_WIDTH; seam += 36) {
        block(seam, y + 2, 1, 5, "#583d2e");
      }
      block(14 + plank * 37, y + 4, 8, 1, "rgba(215, 164, 99, 0.35)");
      block(76 + plank * 19, y + 6, 5, 1, "rgba(215, 164, 99, 0.22)");
    }
    block(0, 105, ART_WIDTH, 2, "#bd8851");
    block(0, 132, ART_WIDTH, 3, "#4a352b");

    block(9, 93, 8, 2, "#503a2e");
    block(11, 87, 4, 6, "#4d7b58");
    block(8, 89, 3, 4, "#619364");
    block(16, 85, 3, 6, "#6a9c6a");
    block(10, 84, 3, 3, "#83a96e");
    block(19, 92, 1, 9, "#946843");
    block(18, 91, 4, 1, "#946843");

    block(218, 91, 10, 3, "#51392e");
    block(220, 85, 6, 6, "#c08a50");
    block(221, 86, 4, 4, "#e4bd70");
    block(222, 87, 2, 2, "#49352a");
    block(220, 94, 2, 7, "#533a2d");
    block(225, 94, 2, 7, "#533a2d");

    block(8, 12, 1, 1, "#ebd397");
    block(227, 12, 1, 1, "#ebd397");
  }

  function drawShuttle() {
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    block(x - 4, y - 1, 7, 3, "#483329");
    block(x - 3, y - 2, 5, 1, "#d7aa68");
    block(x - 3, y, 5, 1, "#f1cf82");
    block(x - 2, y - 1, 2, 2, "#bd5548");
    block(x + 3, y - 1, 2, 3, "#ecc477");
    block(x - 4, y + 2, 1, 1, "#70a295");
  }

  function draw() {
    drawLoft();
    drawShuttle();
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.drawImage(artCanvas, 0, 0, WIDTH, HEIGHT);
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
