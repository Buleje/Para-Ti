const config = {
  nombreElla: "Ale",
  tuNombre: "Frank",
  mensajeCorto: "Eres mi persona favorita.",
  finalMessage: "Te amo. Gracias por este momento.",
  targetHearts: 8,
  musicEnabled: true,
  modoNo: "escapa",
  treePhrases: [
    "Te amo",
    "Gracias por existir",
    "Eres mi hogar",
    "Mi lugar favorito",
    "Siempre tu",
    "Nuestro amor",
  ],
  flowerRain: {
    density: 2.8,
    minSize: 18,
    maxSize: 34,
    minSpeed: 16,
    maxSpeed: 26,
    minSpacingX: 46,
    maxOnScreen: 48,
  },
};

const state = {
  score: 0,
  running: false,
  spawnTimer: null,
  speed: 4.5,
  activeHearts: 0,
  musicEnabled: false,
  noMoves: 0,
  slowing: false,
  lyrics: [],
  lyricsIndex: 0,
  phraseIndex: 0,
  lastBubbleAt: 0,
  galleryIndex: 0,
  galleryTimer: null,
  yesScale: 1,
  heartRainTimer: null,
  flowerRecentX: [],
};

const screens = document.querySelectorAll(".screen");
const gameArea = document.getElementById("gameArea");
const progressHearts = document.getElementById("progressHearts");
const startOverlay = document.getElementById("startOverlay");
const startBtn = document.getElementById("startBtn");
const yesBtn = document.getElementById("yesBtn");
const noBtn = document.getElementById("noBtn");
const noModal = document.getElementById("noModal");
const modalBack = document.getElementById("modalBack");
const messageShort = document.getElementById("messageShort");
const messageFinal = document.getElementById("messageFinal");
const nameMeFooter = document.getElementById("nameMeFooter");
const audioToggle = document.getElementById("audioToggle");
const bgMusic = document.getElementById("bgMusic");
const popSound = document.getElementById("popSound");
const backgroundHearts = document.getElementById("backgroundHearts");
const openGalleryBtn = document.getElementById("openGalleryBtn");
const galleryModal = document.getElementById("galleryModal");
const closeGallery = document.getElementById("closeGallery");
const galleryGrid = document.querySelector(".gallery-modal .gif-grid");
const galleryCards = galleryGrid
  ? Array.from(galleryGrid.querySelectorAll(".gif-card"))
  : [];
const galleryProgressBar = document.querySelector(".gif-progress__bar");
const treeStage = document.getElementById("treeStage");
const treeScene = document.getElementById("treeScene");
const heartRain = document.getElementById("heartRain");

function applyConfig() {
  messageShort.textContent = config.mensajeCorto;
  messageFinal.textContent = config.finalMessage;
  nameMeFooter.textContent = config.tuNombre;
  buildProgressHearts();
  state.musicEnabled = config.musicEnabled;
  audioToggle.textContent = state.musicEnabled ? "🎵" : "🔇";
  audioToggle.setAttribute(
    "aria-pressed",
    state.musicEnabled ? "true" : "false",
  );
  if (state.musicEnabled) {
    void playMusic(true);
  }
  if (!galleryGrid) {
    openGalleryBtn.style.display = "none";
  }
}

function showScreen(target) {
  screens.forEach((screen) => {
    screen.classList.toggle("screen--active", screen.dataset.screen === target);
  });
}

function buildProgressHearts() {
  progressHearts.innerHTML = "";
  for (let i = 0; i < config.targetHearts; i += 1) {
    const heart = document.createElement("span");
    heart.className = "progress-heart";
    heart.textContent = "❤";
    progressHearts.appendChild(heart);
  }
}

function updateProgress() {
  const hearts = progressHearts.querySelectorAll(".progress-heart");
  hearts.forEach((heart, index) => {
    const filled = index < state.score;
    heart.classList.toggle("filled", filled);
    if (filled) {
      heart.classList.remove("pop");
      void heart.offsetWidth;
      heart.classList.add("pop");
    }
  });
}

function resetGame() {
  clearInterval(state.spawnTimer);
  state.score = 0;
  state.speed = 4.5;
  state.activeHearts = 0;
  state.slowing = false;
  gameArea.querySelectorAll(".heart").forEach((heart) => heart.remove());
  updateProgress();
}

function startGame() {
  resetGame();
  state.running = true;
  startOverlay.style.display = "none";
  spawnHeart();
  state.spawnTimer = setInterval(spawnHeart, 850);
}

function stopGame() {
  state.running = false;
  clearInterval(state.spawnTimer);
}

function spawnHeart() {
  if (!state.running) return;
  if (state.activeHearts >= 12) return;

  const heart = document.createElement("div");
  heart.className = "heart";
  heart.innerHTML =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path fill="#ff2d55" d="M32 56 C16 45 6 35 6 22 C6 13 13 8 20 8 C26 8 30 11 32 15 C34 11 38 8 44 8 C51 8 58 13 58 22 C58 35 48 45 32 56 Z"/>' +
    "</svg>";

  const areaWidth = gameArea.clientWidth - 90;
  const left = Math.random() * areaWidth;
  heart.style.left = `${left}px`;

  const duration = Math.max(2.4, 5.2 - state.score * 0.2);
  heart.style.animationDuration = `${duration}s`;

  const onCatch = () => {
    if (!state.running) return;
    heart.classList.add("pop");
    state.score += 1;
    state.activeHearts -= 1;
    updateProgress();
    try {
      popSound.currentTime = 0;
      void popSound.play();
    } catch (error) {
      // Ignore autoplay or decoding errors for the pop sound.
    }
    if (navigator.vibrate) navigator.vibrate(40);
    heart.removeEventListener("pointerdown", onCatch);
    spawnBurst(heart);

    if (state.score >= config.targetHearts) {
      winGame();
    }
  };

  heart.addEventListener("pointerdown", onCatch);
  heart.addEventListener("animationend", () => {
    heart.remove();
    state.activeHearts -= 1;
  });

  gameArea.appendChild(heart);
  state.activeHearts += 1;
}

function winGame() {
  state.slowing = true;
  clearInterval(state.spawnTimer);
  setTimeout(() => stopGame(), 400);
  setTimeout(() => showScreen("proposal"), 900);
}

function failGame() {
  return;
}

function setupNoButton() {
  noBtn.addEventListener("click", () => {
    if (config.modoNo === "modal") {
      noModal.classList.add("active");
      noModal.setAttribute("aria-hidden", "false");
      return;
    }
    if (config.modoNo === "escapa") {
      moveNoButton();
      return;
    }
  });
}

function moveNoButton() {
  const maxMoves = 6;
  if (state.noMoves >= maxMoves) return;
  state.noMoves += 1;
  const offsetX = Math.random() * 140 - 70;
  const offsetY = Math.random() * 90 - 45;
  const scale = Math.max(0.55, 1 - state.noMoves * 0.12);
  noBtn.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
  noBtn.style.filter = `grayscale(${Math.min(state.noMoves * 0.12, 0.6)})`;
  noBtn.style.zIndex = "3";
  boostYesButton();
}

function boostYesButton() {
  state.yesScale = Math.min(5.5, state.yesScale + 0.35);
  const glow = Math.min(240, (state.yesScale - 1) * 85);
  yesBtn.style.setProperty("--yes-scale", state.yesScale.toFixed(2));
  yesBtn.style.setProperty("--yes-glow", `${glow}px`);
  yesBtn.classList.add("yes-btn--boost");
}

async function playMusic(autoStart = false) {
  try {
    await bgMusic.play();
    audioToggle.textContent = "🎵";
    audioToggle.setAttribute("aria-pressed", "true");
  } catch (error) {
    if (!autoStart) {
      state.musicEnabled = false;
      audioToggle.textContent = "🔇";
      audioToggle.setAttribute("aria-pressed", "false");
      return;
    }
    const resume = async () => {
      try {
        await bgMusic.play();
        audioToggle.textContent = "🎵";
        audioToggle.setAttribute("aria-pressed", "true");
      } catch (resumeError) {
        state.musicEnabled = false;
        audioToggle.textContent = "🔇";
        audioToggle.setAttribute("aria-pressed", "false");
      }
    };
    document.addEventListener("pointerdown", resume, { once: true });
  }
}

function setupAudio() {
  audioToggle.addEventListener("click", async () => {
    state.musicEnabled = !state.musicEnabled;
    if (state.musicEnabled) {
      await playMusic();
    } else {
      bgMusic.pause();
      audioToggle.textContent = "🔇";
      audioToggle.setAttribute("aria-pressed", "false");
    }
  });
}

function setupBackgroundHearts() {
  const total = 90;
  for (let i = 0; i < total; i += 1) {
    const heart = document.createElement("span");
    heart.className = "floating-heart";
    heart.textContent = "❤";
    heart.style.left = `${Math.random() * 100}%`;
    heart.style.top = `${Math.random() * 100}%`;
    const size = 10 + Math.random() * 16;
    const duration = 14 + Math.random() * 14;
    heart.style.fontSize = `${size}px`;
    heart.style.animationDuration = `${duration}s`;
    heart.style.animationDelay = `${Math.random() * -8}s`;
    backgroundHearts.appendChild(heart);
  }
}

function setupGalleryModal() {
  openGalleryBtn.addEventListener("click", () => {
    galleryModal.classList.add("active");
    galleryModal.setAttribute("aria-hidden", "false");
    startGallerySequence();
  });
  closeGallery.addEventListener("click", () => {
    stopGallerySequence(true);
    galleryModal.classList.remove("active");
    galleryModal.setAttribute("aria-hidden", "true");
  });
}

function setActiveGalleryCard(index) {
  galleryCards.forEach((card, idx) => {
    card.classList.toggle("is-active", idx === index);
  });
}

function restartGalleryProgress(duration) {
  if (!galleryProgressBar) return;
  galleryProgressBar.style.animation = "none";
  galleryProgressBar.style.setProperty("--gif-duration", `${duration}ms`);
  void galleryProgressBar.offsetWidth;
  galleryProgressBar.style.animation = `progressFill ${duration}ms linear infinite`;
}

function stopGallerySequence(showAll = false) {
  if (state.galleryTimer) {
    clearInterval(state.galleryTimer);
    state.galleryTimer = null;
  }
  if (!galleryGrid || !galleryGrid.classList.contains("gif-grid--sequence")) {
    return;
  }
  if (galleryProgressBar) {
    galleryProgressBar.style.animation = "none";
  }
  if (showAll) {
    galleryCards.forEach((card) => card.classList.add("is-active"));
  }
}

function startGallerySequence() {
  if (!galleryGrid || !galleryGrid.classList.contains("gif-grid--sequence")) {
    return;
  }
  if (galleryCards.length === 0) return;
  const interval = Number(galleryGrid.dataset.interval) || 4000;
  stopGallerySequence();
  state.galleryIndex = 0;
  setActiveGalleryCard(state.galleryIndex);
  restartGalleryProgress(interval);
  if (galleryCards.length === 1) return;
  state.galleryTimer = setInterval(() => {
    state.galleryIndex = (state.galleryIndex + 1) % galleryCards.length;
    setActiveGalleryCard(state.galleryIndex);
    restartGalleryProgress(interval);
  }, interval);
}

function startTreeScene() {
  if (!treeStage) return;
  treeStage.classList.remove("is-active");
  void treeStage.offsetWidth;
  treeStage.classList.add("is-active");
}

function setupTreeInteractions() {
  if (!treeScene) return;
  const flowers = treeScene.querySelectorAll(".flower");
  flowers.forEach((flower) => {
    flower.addEventListener("pointerdown", (event) => {
      const now = Date.now();
      if (now - state.lastBubbleAt < 800) return;
      state.lastBubbleAt = now;
      const phrase =
        config.treePhrases[state.phraseIndex % config.treePhrases.length];
      state.phraseIndex += 1;
      spawnTreeBubble(phrase, event.currentTarget);
    });
  });
}

function spawnTreeBubble(text, target) {
  if (!treeScene) return;
  const bubble = document.createElement("div");
  bubble.className = "tree-bubble";
  bubble.textContent = text;
  const sceneRect = treeScene.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const left = targetRect.left - sceneRect.left + targetRect.width / 2;
  const top = targetRect.top - sceneRect.top - 20;
  bubble.style.left = `${left}px`;
  bubble.style.top = `${top}px`;
  treeScene.appendChild(bubble);
  bubble.addEventListener("animationend", () => bubble.remove());
}

function spawnBurst(target) {
  const rect = target.getBoundingClientRect();
  const burstCount = 10;
  const particles = ["💖", "✨", "💗", "🌟"];
  for (let i = 0; i < burstCount; i += 1) {
    const particle = document.createElement("span");
    particle.className = "burst";
    particle.textContent = particles[i % particles.length];
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 30;
    particle.style.left = `${rect.left + rect.width / 2}px`;
    particle.style.top = `${rect.top + rect.height / 2}px`;
    particle.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--y", `${Math.sin(angle) * distance}px`);
    document.body.appendChild(particle);
    particle.addEventListener("animationend", () => particle.remove());
  }
}

function startFlowerRain() {
  if (!heartRain || state.heartRainTimer) return;
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const density = prefersReducedMotion
    ? Math.max(1.2, config.flowerRain.density * 0.4)
    : config.flowerRain.density;
  const maxOnScreen = prefersReducedMotion
    ? Math.max(18, Math.round(config.flowerRain.maxOnScreen * 0.45))
    : config.flowerRain.maxOnScreen;
  const petals = ["🌹", "🌸", "🌺", "💮"];
  const spawnInterval = 1000 / density;
  state.flowerRecentX = [];

  const findSpawnX = (width, minSpacingX) => {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const x = Math.random() * (width - 12) + 6;
      const spaced = state.flowerRecentX.every(
        (value) => Math.abs(value - x) >= minSpacingX,
      );
      if (spaced) return x;
    }
    return null;
  };

  state.heartRainTimer = setInterval(() => {
    if (!heartRain || heartRain.children.length >= maxOnScreen) return;
    const width = heartRain.clientWidth || window.innerWidth;
    if (!width) return;
    const x = findSpawnX(width, config.flowerRain.minSpacingX);
    if (x === null) return;

    const size =
      config.flowerRain.minSize +
      Math.random() * (config.flowerRain.maxSize - config.flowerRain.minSize);
    const duration =
      config.flowerRain.minSpeed +
      Math.random() *
        (config.flowerRain.maxSpeed - config.flowerRain.minSpeed);
    const drift = Math.random() * 80 - 40;
    const spin = Math.random() * 20 - 10;
    const opacity = 0.45 + Math.random() * 0.45;
    const blur = Math.random() * 1.6;

    const flower = document.createElement("span");
    flower.className = "flower-rain";
    flower.textContent = petals[Math.floor(Math.random() * petals.length)];
    flower.style.left = `${x}px`;
    flower.style.setProperty("--size", `${size.toFixed(1)}px`);
    flower.style.setProperty("--duration", `${duration.toFixed(2)}s`);
    flower.style.setProperty("--drift", `${drift.toFixed(0)}px`);
    flower.style.setProperty("--spin", `${spin.toFixed(1)}deg`);
    flower.style.setProperty("--opacity", opacity.toFixed(2));
    flower.style.setProperty("--blur", `${blur.toFixed(1)}px`);

    heartRain.appendChild(flower);
    state.flowerRecentX.push(x);
    if (state.flowerRecentX.length > 10) state.flowerRecentX.shift();
    flower.addEventListener("animationend", () => flower.remove());
  }, spawnInterval);
}

startBtn.addEventListener("click", startGame);

yesBtn.addEventListener("click", () => {
  yesBtn.disabled = true;
  yesBtn.classList.add("yes-btn--expand");
  setTimeout(() => {
    showScreen("confirm");
    startTreeScene();
    startFlowerRain();
  }, 650);
});

modalBack.addEventListener("click", () => {
  noModal.classList.remove("active");
  noModal.setAttribute("aria-hidden", "true");
});

setupNoButton();
setupAudio();
setupBackgroundHearts();
setupGalleryModal();
setupTreeInteractions();
applyConfig();
showScreen("game");
