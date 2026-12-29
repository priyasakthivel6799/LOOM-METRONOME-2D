(() => {
  "use strict";

  const WIDTH = 960;
  const HEIGHT = 540;
  const FIXED_STEP = 1 / 120;
  const MAX_FRAME_DELTA = 0.1;
  const ART_WIDTH = 240;
  const ART_HEIGHT = 135;
  const PLATFORM_HEIGHT = 4;
  const SPRITE_WIDTH = 22;
  const SPRITE_HEIGHT = 22;
  const PLAYER_HALF_WIDTH = SPRITE_WIDTH / 2;
  const GROUND_Y = ART_HEIGHT - 1;
  const GRAVITY = 145;
  const JUMP_VELOCITY = -100;
  const PLAYER_SPEED = 58;
  const PLAYER_ACCELERATION = 320;
  const PLAYER_FRICTION = 420;
  const SLIDE_SPEED = 96;
  const SLIDE_DURATION = 0.32;
  const COYOTE_TIME = 0.1;
  const JUMP_BUFFER_TIME = 0.12;
  const JUMP_RELEASE_MULTIPLIER = 0.48;
  const METRONOME_BPM = 96;
  const BEAT_DURATION = 60 / METRONOME_BPM;
  const BEAT_WINDOW = 0.1;
  const ON_BEAT_JUMP_MULTIPLIER = 1.18;
  const PENDULUM_DAMPING = 0.045;
  const TRACK_SLIDE_ACCELERATION = 68;
  const PENDULUM_INTERACTION_RANGE = 12;

  const canvas = document.getElementById("game");
  const soundToggle = document.getElementById("sound-toggle");
  const hudLevel = document.getElementById("hud-level");
  const hudScore = document.getElementById("hud-score");
  const hudThreads = document.getElementById("hud-threads");
  const hudTempo = document.getElementById("hud-tempo");
  const hudBeat = document.getElementById("hud-beat");
  const context = canvas.getContext("2d");
  const artCanvas = document.createElement("canvas");
  artCanvas.width = ART_WIDTH;
  artCanvas.height = ART_HEIGHT;
  const art = artCanvas.getContext("2d");
  const keysDown = new Set();
  const player = {
    x: ART_WIDTH / 2,
    y: GROUND_Y - PLATFORM_HEIGHT,
    velocityX: 0,
    velocityY: 0,
    facing: 1,
    slideDirection: 1,
    slideTime: 0,
    onGround: true,
    coyoteTime: COYOTE_TIME,
    jumpBufferTime: 0,
    jumpHeld: false,
    queuedBeatJump: false,
    beatJumpFlash: 0,
    animationTime: 0,
    hitCooldown: 0,
    grabbedPendulum: null,
    supportPlatform: null,
    action: "idle",
  };
  const particles = [];
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  let audioEnabled = Boolean(AudioContextType);
  let audioContext = null;
  const pendulums = [
    {
      homeX: 75,
      slideAmplitude: 35,
      trackMin: 40,
      trackMax: 110,
      slideRate: 0.52,
      slidePhase: 0.2,
      pivotY: 62,
      length: 58,
      angle: 0.85,
      angularVelocity: 0,
      radius: 5,
      accent: "#d6ac60"
    },
    {
      homeX: 165,
      slideAmplitude: 35,
      trackMin: 130,
      trackMax: 200,
      slideRate: 0.46,
      slidePhase: 2.3,
      pivotY: 62,
      length: 58,
      angle: -0.95,
      angularVelocity: 0,
      radius: 5,
      accent: "#76a99b"
    }
  ];
  const platforms = [
    {
      x: 24,
      baseX: 24,
      width: 36,
      horizontalAmplitude: 0,
      horizontalPhase: 0,
      horizontalRate: 0,
      previousX: 24,
      topMin: 102,
      topMax: GROUND_Y,
      centerY: 118,
      amplitude: 16,
      phase: Math.PI / 2,
      rate: 0.72,
      topY: GROUND_Y,
      previousTopY: GROUND_Y,
      velocityY: 0,
      accent: "#c27a4d"
    },
    {
      x: 102,
      baseX: 102,
      width: 36,
      horizontalAmplitude: 7,
      horizontalPhase: 0,
      horizontalRate: 0.8,
      previousX: 102,
      topMin: 86,
      topMax: GROUND_Y,
      centerY: 110,
      amplitude: 24,
      phase: Math.PI / 2,
      rate: 0.56,
      topY: GROUND_Y,
      previousTopY: GROUND_Y,
      velocityY: 0,
      accent: "#6d9d90"
    },
    {
      x: 180,
      baseX: 180,
      width: 36,
      horizontalAmplitude: 0,
      horizontalPhase: 0,
      horizontalRate: 0,
      previousX: 180,
      topMin: 102,
      topMax: GROUND_Y,
      centerY: 118,
      amplitude: 16,
      phase: Math.PI / 2,
      rate: 0.68,
      topY: GROUND_Y,
      previousTopY: GROUND_Y,
      velocityY: 0,
      accent: "#d0a556"
    }
  ];
  player.supportPlatform = platforms[1];

  let previousTime = 0;
  let accumulator = 0;
  let gameTime = 0;
  let beatCount = 0;
  let beatPulse = 0;
  let level = 1;
  let score = 0;
  let levelBannerTime = 0;
  const collectibles = [
    { x: 43, y: GROUND_Y - 9, color: "#e6bd64", collected: false },
    { x: 154, y: GROUND_Y - 9, color: "#df755b", collected: false },
    { x: 202, y: GROUND_Y - 9, color: "#83c6b2", collected: false },
  ];

  function getDifficultyMultiplier() {
    return Math.min(2.2, 1 + (level - 1) * 0.12);
  }

  function updateHud() {
    hudLevel.textContent = String(level);
    hudScore.textContent = String(score);
    hudThreads.textContent = `${collectibles.filter((collectible) => collectible.collected).length} / ${collectibles.length}`;
    hudTempo.textContent = `${METRONOME_BPM} BPM`;
    hudBeat.textContent = `${beatCount % 4 + 1} / 4`;
  }

  function updateSoundToggle() {
    soundToggle.textContent = audioEnabled ? "Sound on" : "Sound off";
    soundToggle.setAttribute("aria-pressed", String(audioEnabled));
    soundToggle.disabled = !AudioContextType;
    if (!AudioContextType) soundToggle.textContent = "Sound unavailable";
  }

  function drawCollectibles() {
    for (const collectible of collectibles) {
      if (collectible.collected) continue;
      const bob = Math.round(Math.sin(gameTime * 4 + collectible.x) * 2);
      block(collectible.x - 1, collectible.y + bob + 1, 9, 10, "#49352a");
      block(collectible.x, collectible.y + bob, 7, 2, "#f1d59a");
      block(collectible.x, collectible.y + bob + 2, 7, 5, collectible.color);
      block(collectible.x + 1, collectible.y + bob + 3, 5, 1, "#fff0bc");
      block(collectible.x + 1, collectible.y + bob + 6, 5, 2, "#d5ad76");
      block(collectible.x + 1, collectible.y + bob - 2, 2, 1, "#fff0bc");
    }
  }

  function drawLevelBanner() {
    if (levelBannerTime <= 0) return;
    block(78, 42, 84, 20, "#49382f");
    block(80, 44, 80, 16, "#f0e2bd");
    art.fillStyle = "#49382f";
    art.font = "6px monospace";
    art.textAlign = "center";
    art.textBaseline = "middle";
    art.fillText(`LEVEL ${level} - THREADS RESET`, 120, 52);
  }

  function enableAudio() {
    if (!audioEnabled || !AudioContextType) return;
    if (!audioContext) audioContext = new AudioContextType();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {
        audioEnabled = false;
        updateSoundToggle();
      });
    }
  }

  function playTone(frequency, duration, waveform, volume) {
    if (!audioEnabled || !audioContext || audioContext.state !== "running") return;
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function toggleAudio() {
    audioEnabled = !audioEnabled;
    updateSoundToggle();
    if (audioEnabled) enableAudio();
  }

  function block(x, y, width, height, color) {
    art.fillStyle = color;
    art.fillRect(x, y, width, height);
  }

  function drawBeatCue() {
    const beat = beatCount % 4;
    const cueColor = beatPulse > 0 ? "#fff0bc" : "#b89a6a";
    block(108, 13, 24, 8, "#49382f");
    block(109, 14, 22, 6, "#74533b");
    for (let tick = 0; tick < 4; tick += 1) {
      block(112 + tick * 5, tick === beat ? 14 : 16, 2, tick === beat ? 4 : 2, tick === beat ? cueColor : "#bd8851");
    }
    if (player.beatJumpFlash > 0) {
      art.fillStyle = "#fff0bc";
      art.font = "5px monospace";
      art.textAlign = "center";
      art.textBaseline = "middle";
      art.fillText("ON BEAT!", Math.round(player.x), Math.round(player.y - SPRITE_HEIGHT - 5));
    }
  }

  function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(WIDTH * pixelRatio);
    canvas.height = Math.round(HEIGHT * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.imageSmoothingEnabled = false;
  }

  function handleKeyDown(event) {
    enableAudio();
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "a", "d"].includes(key)) {
      event.preventDefault();
      keysDown.add(key);
    }

    if (event.code === "Space" || key === "arrowup" || key === "w") {
      event.preventDefault();
      if (!event.repeat && !player.grabbedPendulum) {
        player.jumpBufferTime = JUMP_BUFFER_TIME;
        player.jumpHeld = true;
        const beatPosition = gameTime % BEAT_DURATION;
        player.queuedBeatJump = Math.min(beatPosition, BEAT_DURATION - beatPosition) <= BEAT_WINDOW;
      }
    }

    if (key === "arrowdown" || key === "s" || key === "shift") {
      event.preventDefault();
      keysDown.add(key);
      if (!event.repeat && player.onGround && player.slideTime === 0 && !player.grabbedPendulum) {
        const horizontal = getHorizontalInput();
        player.slideDirection = horizontal || player.facing;
        player.facing = player.slideDirection;
        player.velocityX = player.slideDirection * SLIDE_SPEED;
        player.slideTime = SLIDE_DURATION;
      }
    }

    if (key === "e") {
      event.preventDefault();
      if (!event.repeat) togglePendulumInteraction();
    }
  }

  function getHorizontalInput() {
    const left = keysDown.has("arrowleft") || keysDown.has("a");
    const right = keysDown.has("arrowright") || keysDown.has("d");
    return Number(right) - Number(left);
  }

  function approach(value, target, amount) {
    if (value < target) return Math.min(value + amount, target);
    return Math.max(value - amount, target);
  }

  function getNearestPendulum() {
    let nearest = null;
    let nearestDistance = Infinity;

    for (const pendulum of pendulums) {
      const closestX = Math.max(player.x - PLAYER_HALF_WIDTH, Math.min(pendulum.bobX, player.x + PLAYER_HALF_WIDTH));
      const closestY = Math.max(player.y - SPRITE_HEIGHT, Math.min(pendulum.bobY, player.y));
      const distance = Math.hypot(pendulum.bobX - closestX, pendulum.bobY - closestY);
      if (distance < nearestDistance) {
        nearest = pendulum;
        nearestDistance = distance;
      }
    }

    return nearestDistance <= PENDULUM_INTERACTION_RANGE ? nearest : null;
  }

  function releasePendulum() {
    const pendulum = player.grabbedPendulum;
    if (!pendulum) return;

    const normalizedPosition = (pendulum.pivotX - pendulum.homeX) / pendulum.slideAmplitude;
    const phase = Math.asin(Math.max(-1, Math.min(1, normalizedPosition)));
    pendulum.slidePhase = pendulum.pivotVelocity < 0 ? Math.PI - phase : phase;
    player.grabbedPendulum = null;
    player.velocityX = 0;
  }

  function spawnBurst(x, y, count, colors, speed, lift) {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.PI * 2 * index / count;
      const variation = 0.65 + Math.random() * 0.7;
      const lifetime = 0.18 + Math.random() * 0.22;
      particles.push({
        x,
        y,
        velocityX: Math.cos(angle) * speed * variation,
        velocityY: Math.sin(angle) * speed * variation - lift,
        life: lifetime,
        maxLife: lifetime,
        color: colors[index % colors.length],
        size: index % 3 === 0 ? 2 : 1,
      });
    }
  }

  function updateParticles(deltaTime) {
    let writeIndex = 0;
    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index];
      particle.life -= deltaTime;
      if (particle.life <= 0) continue;
      particle.velocityY += GRAVITY * 0.45 * deltaTime;
      particle.x += particle.velocityX * deltaTime;
      particle.y += particle.velocityY * deltaTime;
      particles[writeIndex] = particle;
      writeIndex += 1;
    }
    particles.length = writeIndex;
  }

  function advanceLevel() {
    level += 1;
    levelBannerTime = 2.2;
    for (const collectible of collectibles) {
      collectible.collected = false;
    }
    if (player.grabbedPendulum) releasePendulum();
    player.x = ART_WIDTH / 2;
    player.y = GROUND_Y;
    player.velocityX = 0;
    player.velocityY = 0;
    player.onGround = true;
    player.coyoteTime = COYOTE_TIME;
    player.jumpBufferTime = 0;
    player.queuedBeatJump = false;
    player.slideTime = 0;
    player.supportPlatform = null;
    updateHud();
  }

  function updateCollectibles() {
    for (const collectible of collectibles) {
      if (collectible.collected) continue;
      const distance = Math.hypot(
        player.x - collectible.x,
        player.y - SPRITE_HEIGHT / 2 - (collectible.y + 4)
      );
      if (distance > 13) continue;
      collectible.collected = true;
      score += 100 * level;
      updateHud();
      playTone(1040, 0.1, "sine", 0.035);
      spawnBurst(collectible.x + 3, collectible.y + 4, 8, ["#fff0bc", collectible.color, "#d7f36a"], 26, 19);
    }
    if (collectibles.every((collectible) => collectible.collected)) {
      advanceLevel();
    }
  }

  function drawParticles() {
    for (const particle of particles) {
      if (particle.life / particle.maxLife < 0.45 && Math.floor(particle.life * 30) % 2 === 0) continue;
      block(Math.round(particle.x), Math.round(particle.y), particle.size, particle.size, particle.color);
    }
  }

  function togglePendulumInteraction() {
    if (player.grabbedPendulum) {
      releasePendulum();
      return;
    }

    const pendulum = getNearestPendulum();
    if (!pendulum) return;

    player.grabbedPendulum = pendulum;
    player.velocityX = 0;
    player.slideTime = 0;
  }

  function updatePendulum(pendulum, deltaTime) {
    const initialBobX = pendulum.pivotX + pendulum.length * Math.sin(pendulum.angle);
    const initialBobY = pendulum.pivotY + pendulum.length * Math.cos(pendulum.angle);
    pendulum.previousBobX = Number.isFinite(pendulum.bobX) ? pendulum.bobX : initialBobX;
    pendulum.previousBobY = Number.isFinite(pendulum.bobY) ? pendulum.bobY : initialBobY;

    let pivotAcceleration;
    if (player.grabbedPendulum === pendulum) {
      const previousVelocity = pendulum.pivotVelocity;
      const slideRate = pendulum.slideRate * getDifficultyMultiplier();
      const targetVelocity = getHorizontalInput() * pendulum.slideAmplitude * slideRate;
      pendulum.pivotVelocity = approach(
        pendulum.pivotVelocity,
        targetVelocity,
        TRACK_SLIDE_ACCELERATION * deltaTime
      );
      pendulum.pivotX += pendulum.pivotVelocity * deltaTime;

      if (pendulum.pivotX <= pendulum.trackMin) {
        pendulum.pivotX = pendulum.trackMin;
        pendulum.pivotVelocity = Math.max(0, pendulum.pivotVelocity);
      } else if (pendulum.pivotX >= pendulum.trackMax) {
        pendulum.pivotX = pendulum.trackMax;
        pendulum.pivotVelocity = Math.min(0, pendulum.pivotVelocity);
      }

      pivotAcceleration = deltaTime > 0
        ? (pendulum.pivotVelocity - previousVelocity) / deltaTime
        : 0;
    } else {
      const slideRate = pendulum.slideRate * getDifficultyMultiplier();
      pendulum.slidePhase += slideRate * deltaTime;
      pendulum.pivotX = pendulum.homeX + pendulum.slideAmplitude * Math.sin(pendulum.slidePhase);
      pendulum.pivotVelocity = pendulum.slideAmplitude * slideRate * Math.cos(pendulum.slidePhase);
      pivotAcceleration = -pendulum.slideAmplitude * slideRate ** 2 * Math.sin(pendulum.slidePhase);
    }

    pendulum.pivotAcceleration = pivotAcceleration;
    const angularAcceleration = (
      -GRAVITY * Math.sin(pendulum.angle)
      - pendulum.pivotAcceleration * Math.cos(pendulum.angle)
    ) / pendulum.length - PENDULUM_DAMPING * pendulum.angularVelocity;

    pendulum.angularVelocity += angularAcceleration * deltaTime;
    pendulum.angle += pendulum.angularVelocity * deltaTime;
    pendulum.bobX = pendulum.pivotX + pendulum.length * Math.sin(pendulum.angle);
    pendulum.bobY = pendulum.pivotY + pendulum.length * Math.cos(pendulum.angle);
  }

  function resolvePendulumCollision(pendulum, previousPlayerX, previousPlayerY) {
    if (player.hitCooldown > 0 || player.grabbedPendulum === pendulum) return;

    const sliding = player.slideTime > 0;
    const halfWidth = sliding ? 10 : 8;
    const top = player.y - (sliding ? SPRITE_HEIGHT - 6 : SPRITE_HEIGHT);
    const closestX = Math.max(player.x - halfWidth, Math.min(pendulum.bobX, player.x + halfWidth));
    const closestY = Math.max(top, Math.min(pendulum.bobY, player.y));
    const dx = pendulum.bobX - closestX;
    const dy = pendulum.bobY - closestY;
    const overlapsNow = dx * dx + dy * dy <= pendulum.radius * pendulum.radius;
    const relativeStartX = pendulum.previousBobX - previousPlayerX;
    const relativeStartY = pendulum.previousBobY - previousPlayerY;
    const relativeEndX = pendulum.bobX - player.x;
    const relativeEndY = pendulum.bobY - player.y;
    const crossedDuringFrame = segmentIntersectsAabb(
      relativeStartX,
      relativeStartY,
      relativeEndX,
      relativeEndY,
      -halfWidth - pendulum.radius,
      -SPRITE_HEIGHT - pendulum.radius + (sliding ? 6 : 0),
      halfWidth + pendulum.radius,
      pendulum.radius
    );
    if (!overlapsNow && !crossedDuringFrame) return;

    const bobVelocityX = pendulum.pivotVelocity
      + pendulum.length * Math.cos(pendulum.angle) * pendulum.angularVelocity;
    if (player.grabbedPendulum) {
      playTone(680, 0.08, "triangle", 0.035);
      spawnBurst(player.x, player.y - 10, 7, ["#fff0bc", "#d7f36a", "#f0d18a"], 24, 18);
      const direction = Math.sign(pendulum.bobX - player.x) || -Math.sign(bobVelocityX) || 1;
      pendulum.angularVelocity += direction * 0.45;
      player.hitCooldown = 0.45;
      return;
    }

    const direction = Math.sign(player.x - pendulum.bobX) || -Math.sign(bobVelocityX) || 1;
    playTone(150, 0.18, "sawtooth", 0.045);
    spawnBurst(player.x, player.y - 10, 9, ["#fff0bc", "#d7f36a", "#f18a60"], 38, 25);
    releasePendulum();
    player.velocityX = direction * 84;
    player.velocityY = -45;
    player.onGround = false;
    player.supportPlatform = null;
    player.slideTime = 0;
    player.hitCooldown = 0.7;
  }

  function drawPixelLine(x1, y1, x2, y2, color) {
    const steps = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)));
    for (let step = 0; step <= steps; step += 1) {
      const progress = steps === 0 ? 0 : step / steps;
      block(
        Math.round(x1 + (x2 - x1) * progress),
        Math.round(y1 + (y2 - y1) * progress),
        1,
        1,
        color
      );
    }
  }

  function updatePlatform(platform, deltaTime) {
    platform.previousX = platform.x;
    platform.previousTopY = platform.topY;
    const difficulty = getDifficultyMultiplier();
    platform.phase += platform.rate * difficulty * deltaTime;
    platform.horizontalPhase += platform.horizontalRate * difficulty * deltaTime;
    platform.x = platform.baseX + platform.horizontalAmplitude * Math.sin(platform.horizontalPhase);
    platform.topY = platform.centerY + platform.amplitude * Math.sin(platform.phase);
    platform.velocityX = deltaTime > 0
      ? (platform.x - platform.previousX) / deltaTime
      : 0;
    platform.velocityY = deltaTime > 0
      ? (platform.topY - platform.previousTopY) / deltaTime
      : 0;
  }

  function overlapsPlatformHorizontally(platform) {
    const playerLeft = Math.min(player.previousX, player.x) - PLAYER_HALF_WIDTH;
    const playerRight = Math.max(player.previousX, player.x) + PLAYER_HALF_WIDTH;
    const platformLeft = Math.min(platform.previousX, platform.x);
    const platformRight = Math.max(platform.previousX, platform.x) + platform.width;
    return playerRight > platformLeft && playerLeft < platformRight;
  }

  function segmentIntersectsAabb(x1, y1, x2, y2, minX, minY, maxX, maxY) {
    let start = 0;
    let end = 1;
    const deltaX = x2 - x1;
    const deltaY = y2 - y1;

    for (const [origin, delta, minimum, maximum] of [
      [x1, deltaX, minX, maxX],
      [y1, deltaY, minY, maxY]
    ]) {
      if (Math.abs(delta) < 0.000001) {
        if (origin < minimum || origin > maximum) return false;
        continue;
      }

      const first = (minimum - origin) / delta;
      const second = (maximum - origin) / delta;
      start = Math.max(start, Math.min(first, second));
      end = Math.min(end, Math.max(first, second));
      if (start > end) return false;
    }

    return true;
  }

  function drawPlatforms() {
    for (const platform of platforms) {
      const guideTop = platform.topMin - 5;
      const guideHeight = GROUND_Y - guideTop;
      const leftGuide = platform.baseX + 3;
      const rightGuide = platform.baseX + platform.width - 5;
      block(leftGuide, guideTop, 2, guideHeight, "#49382f");
      block(leftGuide, guideTop, 1, guideHeight, "#bd8951");
      block(rightGuide, guideTop, 2, guideHeight, "#49382f");
      block(rightGuide + 1, guideTop, 1, guideHeight, "#bd8951");

      for (let linkY = guideTop + 3; linkY < GROUND_Y; linkY += 5) {
        block(leftGuide, linkY, 2, 1, "#e0bd79");
        block(rightGuide, linkY + 2, 2, 1, "#e0bd79");
      }

      drawGear(platform.baseX + Math.floor(platform.width / 2), guideTop + 2, platform.accent);

      const platformY = Math.round(platform.topY);
      block(platform.x, platformY, platform.width, PLATFORM_HEIGHT, "#49382f");
      block(platform.x + 1, platformY, platform.width - 2, 2, platform.accent);
      block(platform.x + 2, platformY, platform.width - 4, 1, "#f0d18a");
      block(platform.x + 3, platformY + 3, platform.width - 6, 1, "#674831");
      for (let slat = platform.x + 7; slat < platform.x + platform.width - 4; slat += 8) {
        block(slat, platformY + 1, 1, 2, "#49382f");
      }
    }
  }

  function drawPendulums() {
    block(15, 55, 210, 4, "#49382f");
    block(17, 55, 206, 1, "#d5a866");
    block(17, 58, 206, 1, "#8d6743");
    for (let bolt = 22; bolt < 222; bolt += 20) {
      block(bolt, 56, 1, 1, "#e0bc79");
    }

    for (const pendulum of pendulums) {
      const pivotX = Math.round(pendulum.pivotX);
      const bobX = Math.round(pendulum.bobX);
      const bobY = Math.round(pendulum.bobY);
      const selected = player.grabbedPendulum === pendulum;

      block(pivotX - 6, 55, 12, 4, "#382f2a");
      block(pivotX - 5, 55, 10, 2, selected ? "#f2d189" : "#a77a4a");
      block(pivotX - 4, 58, 2, 2, selected ? "#fff0bc" : "#e2b960");
      block(pivotX + 3, 58, 2, 2, selected ? "#fff0bc" : "#e2b960");
      block(pivotX + 5, 56, 1, 3, pendulum.pivotVelocity === 0 ? "#72533a" : "#d6ac60");
      block(pivotX - 2, pendulum.pivotY - 2, 4, 4, "#46372f");
      block(pivotX - 1, pendulum.pivotY - 1, 2, 2, "#ead08d");

      drawPixelLine(pendulum.pivotX, pendulum.pivotY, pendulum.bobX, pendulum.bobY - 4, "#423730");
      drawPixelLine(pendulum.pivotX + 1, pendulum.pivotY, pendulum.bobX + 1, pendulum.bobY - 4, "#ab8959");

      block(bobX - 5, bobY - 4, 10, 8, "#3e342e");
      block(bobX - 4, bobY - 5, 8, 2, "#d2ab67");
      block(bobX - 4, bobY - 3, 8, 6, "#71553a");
      block(bobX - 3, bobY - 2, 6, 4, pendulum.accent);
      block(bobX - 2, bobY - 1, 2, 2, "#f0d18a");
      block(bobX + 2, bobY - 2, 1, 4, "#4a3930");
      block(bobX - 2, bobY + 4, 4, 2, "#45352d");
    }
  }

  function drawInteractionPrompt() {
    const target = player.grabbedPendulum || getNearestPendulum();
    if (!target) return;

    const label = player.grabbedPendulum ? "A/D" : "E";
    const x = Math.round(player.grabbedPendulum ? target.pivotX : target.bobX);
    const y = Math.round(player.grabbedPendulum ? target.pivotY - 11 : target.bobY - 11);
    block(x - 9, y - 4, 18, 8, "#49382f");
    block(x - 8, y - 3, 16, 6, player.grabbedPendulum ? "#f2d189" : "#f0e2bd");
    art.fillStyle = "#49382f";
    art.font = "5px monospace";
    art.textAlign = "center";
    art.textBaseline = "middle";
    art.fillText(label, x, y);
  }

  function update(deltaTime) {
    player.previousX = player.x;
    const previousPlayerY = player.y;
    const wasGrounded = player.onGround;
    updateParticles(deltaTime);
    const previousBeat = Math.floor(gameTime / BEAT_DURATION);
    gameTime += deltaTime;
    const currentBeat = Math.floor(gameTime / BEAT_DURATION);
    if (currentBeat > previousBeat) {
      beatCount += currentBeat - previousBeat;
      beatPulse = 1;
      updateHud();
      for (let beat = previousBeat; beat < currentBeat; beat += 1) {
        playTone(beat % 4 === 0 ? 880 : 620, 0.045, "square", 0.018);
      }
    } else {
      beatPulse = Math.max(0, beatPulse - deltaTime * 4);
    }

    player.animationTime += deltaTime;
    player.hitCooldown = Math.max(0, player.hitCooldown - deltaTime);
    player.beatJumpFlash = Math.max(0, player.beatJumpFlash - deltaTime);
    levelBannerTime = Math.max(0, levelBannerTime - deltaTime);
    player.jumpBufferTime = Math.max(0, player.jumpBufferTime - deltaTime);
    player.coyoteTime = player.onGround
      ? COYOTE_TIME
      : Math.max(0, player.coyoteTime - deltaTime);
    for (const platform of platforms) {
      updatePlatform(platform, deltaTime);
    }
    for (const pendulum of pendulums) {
      updatePendulum(pendulum, deltaTime);
    }

    if (player.supportPlatform) {
      player.x += player.supportPlatform.velocityX * deltaTime;
    }

    const horizontal = getHorizontalInput();
    if (horizontal !== 0 && !player.grabbedPendulum) {
      player.facing = horizontal;
    }

    if (player.grabbedPendulum) {
      player.velocityX = 0;
    } else if (player.slideTime > 0) {
      player.slideTime = Math.max(0, player.slideTime - deltaTime);
      player.velocityX = player.slideDirection * SLIDE_SPEED;
    } else {
      const targetVelocity = horizontal * PLAYER_SPEED;
      const acceleration = horizontal === 0 ? PLAYER_FRICTION : PLAYER_ACCELERATION;
      player.velocityX = approach(player.velocityX, targetVelocity, acceleration * deltaTime);
    }

    player.x += player.velocityX * deltaTime;

    const leftBound = PLAYER_HALF_WIDTH;
    const rightBound = ART_WIDTH - PLAYER_HALF_WIDTH;
    if (player.x <= leftBound) {
      player.x = leftBound;
      player.velocityX = Math.max(0, player.velocityX);
    } else if (player.x >= rightBound) {
      player.x = rightBound;
      player.velocityX = Math.min(0, player.velocityX);
    }

    const previousFeetY = previousPlayerY;
    if (player.supportPlatform && overlapsPlatformHorizontally(player.supportPlatform)) {
      player.y = player.supportPlatform.topY;
      player.velocityY = 0;
      player.onGround = true;
    } else {
      player.supportPlatform = null;
      player.velocityY += GRAVITY * deltaTime;
      player.y += player.velocityY * deltaTime;
      player.onGround = false;

      if (player.y >= GROUND_Y) {
        player.y = GROUND_Y;
        player.velocityY = 0;
        player.onGround = true;
      }

      for (const platform of platforms) {
        if (!overlapsPlatformHorizontally(platform)) continue;

        const previousRelativeFeet = previousFeetY - platform.previousTopY;
        const currentRelativeFeet = player.y - platform.topY;
        const landedOnTop = player.velocityY >= platform.velocityY
          && previousRelativeFeet <= 0
          && currentRelativeFeet >= 0;
        const liftedFromFloor = platform.velocityY < 0
          && previousFeetY >= platform.previousTopY
          && previousFeetY - platform.previousTopY <= PLATFORM_HEIGHT + 1
          && player.y >= platform.topY;

        if (landedOnTop || liftedFromFloor) {
          player.y = platform.topY;
          player.velocityY = 0;
          player.onGround = true;
          player.supportPlatform = platform;
          break;
        }
      }
    }

    if (!wasGrounded && player.onGround) {
      playTone(260, 0.07, "sine", 0.025);
      spawnBurst(player.x, player.y - 1, 5, ["#d8bd8b", "#a98963", "#f0d18a"], 18, 12);
    }

    for (const pendulum of pendulums) {
      resolvePendulumCollision(pendulum, player.previousX, previousPlayerY);
    }

    updateCollectibles();

    if (
      player.jumpBufferTime > 0
      && player.coyoteTime > 0
      && !player.grabbedPendulum
    ) {
      player.velocityY = JUMP_VELOCITY * (player.queuedBeatJump ? ON_BEAT_JUMP_MULTIPLIER : 1);
      if (player.queuedBeatJump) {
        player.beatJumpFlash = 0.5;
      }
      player.onGround = false;
      player.supportPlatform = null;
      player.coyoteTime = 0;
      player.jumpBufferTime = 0;
      player.queuedBeatJump = false;
      playTone(player.beatJumpFlash > 0 ? 740 : 420, 0.09, "triangle", 0.03);
    }

    player.action = player.grabbedPendulum
      ? "interacting"
      : player.slideTime > 0
        ? "slide"
        : !player.onGround
          ? "jump"
          : Math.abs(player.velocityX) > 1
            ? "running"
            : "idle";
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

  function drawRacer() {
    const palette = {
      outline: "#382e32",
      helmet: "#c94e47",
      helmetLight: "#f18a60",
      helmetShade: "#873f3b",
      skin: "#e8bd8b",
      visor: "#83d0c4",
      suit: "#405b70",
      suitLight: "#7bb9aa",
      suitShade: "#304455",
      scarf: "#e6b958",
      boot: "#473b38",
      bootLight: "#f1d08a"
    };
    if (player.hitCooldown > 0 && Math.floor(player.animationTime * 16) % 2 === 0) {
      palette.helmet = "#fff0bc";
    }
    const x = Math.round(player.x - SPRITE_WIDTH / 2);
    const feetY = Math.round(player.y);
    const idleBob = player.action === "idle"
      ? Math.round((Math.sin(player.animationTime * 5) + 1) / 2)
      : 0;
    const y = feetY - SPRITE_HEIGHT - idleBob;

    const shadowY = player.supportPlatform ? player.supportPlatform.topY : GROUND_Y;
    block(Math.round(player.x - 4), Math.round(shadowY) - 1, 8, 2, "#483a30");
    block(Math.round(player.x - 2), Math.round(shadowY) - 1, 4, 1, "rgba(224, 185, 113, 0.35)");

    if (player.action === "slide") {
      block(x + 2, y + 13, 5, 3, palette.scarf);
      block(x + 5, y + 11, 6, 5, palette.outline);
      block(x + 7, y + 10, 7, 5, palette.suit);
      block(x + 9, y + 11, 5, 2, palette.suitLight);
      block(x + 12, y + 14, 7, 3, palette.suitShade);
      block(x + 15, y + 14, 5, 2, palette.boot);
      block(x + 1, y + 17, 8, 2, palette.boot);
      block(x + 2, y + 18, 5, 1, palette.bootLight);
      block(x + 14, y + 9, 6, 2, palette.suitLight);
      block(x + 4, y + 8, 7, 6, palette.outline);
      block(x + 5, y + 7, 7, 5, palette.helmet);
      block(x + 7, y + 6, 5, 2, palette.helmetLight);
      block(x + 9, y + 10, 4, 2, palette.skin);
      block(x + 10, y + 10, 3, 1, palette.visor);
      return;
    }

    const running = player.action === "running";
    const frame = running ? Math.floor(player.animationTime * 11) % 4 : 0;
    const jumpPose = !player.onGround;
    const armPoses = [
      [[4, 9, 3, 4], [15, 9, 3, 4]],
      [[4, 8, 3, 4], [15, 11, 3, 4]],
      [[5, 11, 3, 4], [14, 8, 3, 4]],
      [[5, 10, 3, 4], [14, 10, 3, 4]]
    ];
    const legPoses = [
      [[8, 15, 3, 4, 6, 19, 5], [12, 14, 3, 5, 12, 19, 5]],
      [[8, 14, 3, 4, 6, 17, 5], [12, 15, 3, 4, 13, 18, 5]],
      [[8, 15, 3, 4, 9, 19, 5], [12, 14, 3, 4, 13, 17, 5]],
      [[8, 14, 3, 5, 7, 18, 5], [12, 15, 3, 4, 12, 19, 5]]
    ];

    const arms = armPoses[frame];
    if (player.action === "interacting") {
      block(x + 3, y + 9, 6, 3, palette.suitShade);
      block(x + 4, y + 8, 3, 2, palette.suitLight);
      block(x + 15, y + 9, 5, 3, palette.suitShade);
      block(x + 18, y + 8, 2, 2, palette.skin);
    } else if (jumpPose) {
      block(x + 1, y + 9, 5, 2, palette.scarf);
      block(x + 3, y + 7, 3, 3, palette.suit);
      block(x + 16, y + 7, 3, 3, palette.suit);
      block(x + 2, y + 5, 3, 3, palette.skin);
      block(x + 17, y + 5, 3, 3, palette.skin);
    } else {
      block(x + arms[0][0], y + arms[0][1], arms[0][2], arms[0][3], palette.suitShade);
      block(x + arms[0][0], y + arms[0][1] + 2, 2, 2, palette.suitLight);
      block(x + arms[1][0], y + arms[1][1], arms[1][2], arms[1][3], palette.suitShade);
      block(x + arms[1][0] + 1, y + arms[1][1] + 2, 2, 2, palette.suitLight);
      block(x + arms[0][0], y + arms[0][1] + arms[0][3], 2, 2, palette.skin);
      block(x + arms[1][0] + 1, y + arms[1][1] + arms[1][3], 2, 2, palette.skin);
    }

    block(x + 7, y + 8, 9, 8, palette.outline);
    block(x + 8, y + 8, 7, 7, palette.suit);
    block(x + 9, y + 9, 4, 2, palette.suitLight);
    block(x + 8, y + 12, 7, 2, palette.suitShade);
    block(x + 9, y + 13, 5, 1, palette.scarf);
    block(x + 9, y + 7, 5, 2, palette.skin);
    block(x + 6, y + 9, 2, 3, palette.scarf);
    block(x + 4, y + 10, 3, 2, palette.helmetLight);

    if (jumpPose) {
      block(x + 8, y + 15, 3, 3, palette.suitShade);
      block(x + 12, y + 15, 3, 3, palette.suitShade);
      block(x + 7, y + 18, 4, 2, palette.boot);
      block(x + 13, y + 18, 4, 2, palette.boot);
      block(x + 7, y + 18, 2, 1, palette.bootLight);
      block(x + 13, y + 18, 2, 1, palette.bootLight);
    } else {
      const legs = running ? legPoses[frame] : [
        [8, 15, 3, 5, 6, 19, 5],
        [12, 15, 3, 5, 12, 19, 5]
      ];
      for (const leg of legs) {
        block(x + leg[0], y + leg[1], leg[2], leg[3], palette.suitShade);
        block(x + leg[4], y + leg[5], leg[6], 2, palette.boot);
        block(x + leg[4] + 1, y + leg[5], Math.max(1, leg[6] - 2), 1, palette.bootLight);
      }
    }

    block(x + 6, y + 2, 11, 6, palette.outline);
    block(x + 7, y + 1, 9, 6, palette.helmet);
    block(x + 9, y, 6, 2, palette.helmetLight);
    block(x + 7, y + 3, 2, 3, palette.helmetShade);
    block(x + 9, y + 5, 7, 4, palette.skin);
    block(x + 12, y + 6, 5, 2, palette.visor);
    block(x + 14, y + 6, 2, 1, "#e6f4ce");
    block(x + 6, y + 3, 2, 2, palette.scarf);
  }

  function draw() {
    drawLoft();
    drawPlatforms();
    drawPendulums();
    drawCollectibles();
    drawRacer();
    drawInteractionPrompt();
    drawBeatCue();
    drawLevelBanner();
    drawParticles();
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.drawImage(artCanvas, 0, 0, WIDTH, HEIGHT);
  }

  function frame(timestamp) {
    const elapsed = previousTime === 0
      ? 0
      : Math.min((timestamp - previousTime) / 1000, MAX_FRAME_DELTA);
    previousTime = timestamp;
    accumulator = Math.min(accumulator + elapsed, MAX_FRAME_DELTA);
    while (accumulator >= FIXED_STEP) {
      update(FIXED_STEP);
      accumulator -= FIXED_STEP;
    }
    draw();
    window.requestAnimationFrame(frame);
  }

  function clearInput() {
    keysDown.clear();
    player.jumpHeld = false;
    if (player.velocityY < 0) {
      player.velocityY *= JUMP_RELEASE_MULTIPLIER;
    }
  }

  soundToggle.addEventListener("click", toggleAudio);
  updateSoundToggle();
  updateHud();
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    keysDown.delete(key);
    if (event.code === "Space" || key === "arrowup" || key === "w") {
      player.jumpHeld = false;
      if (player.velocityY < 0) {
        player.velocityY *= JUMP_RELEASE_MULTIPLIER;
      }
    }
  });
  window.addEventListener("blur", clearInput);
  document.addEventListener("visibilitychange", () => {
    clearInput();
    previousTime = 0;
    accumulator = 0;
  });
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  window.requestAnimationFrame(frame);
})();
