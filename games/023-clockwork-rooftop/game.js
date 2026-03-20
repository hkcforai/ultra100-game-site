const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const overlay = document.getElementById('overlay');
const levelLabel = document.getElementById('levelLabel');
const keyLabel = document.getElementById('keyLabel');
const lifeLabel = document.getElementById('lifeLabel');

const TILE = 40;
const LEVELS = [
  [
    '.......................',
    '.......................',
    '......................E',
    '..................####.',
    '.............K.........',
    '.......###.............',
    'P..###......G......####',
    '#######################',
  ],
  [
    '.......................',
    '....................E..',
    '..............K....###.',
    '.........###...........',
    '....G..............K...',
    'P..####......###....###',
    '..........K............',
    '#######################',
  ],
  [
    '.......................',
    '..................E....',
    '.......K.....#######...',
    '...###.................',
    '............G....K.....',
    'P....###...........###.',
    '.........K.............',
    '#######################',
  ],
  [
    '.......................',
    '...................E...',
    '..........K....#####...',
    '.....###..............K',
    '.............G.........',
    'P..###.....K.....###...',
    '.......................',
    '#######################',
  ],
  [
    '.......................',
    '................K..E...',
    '......####............#',
    '.............G.........',
    '..K..............###...',
    'P....###.....K.........',
    '...........###.........',
    '#######################',
  ],
  [
    '.......................',
    '.....................E.',
    '......K.......#####....',
    '...###..............K..',
    '.............G.........',
    'P.....###...........###',
    '...........K...........',
    '#######################',
  ],
  [
    '.......................',
    '.................K..E..',
    '......#####............',
    '...............G....###',
    '..K.........###........',
    'P....###..........K....',
    '..............###......',
    '#######################',
  ],
  [
    '.......................',
    '.................K..E..',
    '.....####......#####...',
    '.............G.........',
    '...K......###.......K..',
    'P....###...........###.',
    '.........K....###......',
    '#######################',
  ],
];

const state = {
  levelIndex: 0,
  lives: 3,
  running: false,
  won: false,
  keysDown: { left: false, right: false },
  player: null,
  platforms: [],
  keys: [],
  guards: [],
  exit: null,
};

function makePlayer(x, y) {
  return { x, y, vx: 0, vy: 0, w: 26, h: 34, onGround: false, dashCooldown: 0, facing: 1, invincible: 0 };
}

function loadLevel(index) {
  state.levelIndex = index;
  state.platforms = [];
  state.keys = [];
  state.guards = [];
  state.exit = null;
  LEVELS[index].forEach((row, rowIndex) => {
    [...row].forEach((cell, colIndex) => {
      const x = colIndex * TILE;
      const y = rowIndex * TILE + 120;
      if (cell === '#') state.platforms.push({ x, y, w: TILE, h: TILE });
      if (cell === 'P') state.player = makePlayer(x + 7, y - 34);
      if (cell === 'K') state.keys.push({ x: x + 20, y: y + 20, got: false });
      if (cell === 'G') state.guards.push({ baseX: x + 20, x: x + 20, y: y + 10, dir: 1, range: 110 + index * 10, speed: 1.2 + index * 0.08 });
      if (cell === 'E') state.exit = { x: x + 8, y: y - 32, w: 24, h: 44 };
    });
  });
  state.won = false;
  levelLabel.textContent = `${index + 1} / ${LEVELS.length}`;
  updateHud();
}

function updateHud() {
  const got = state.keys.filter((key) => key.got).length;
  keyLabel.textContent = `${got} / ${state.keys.length}`;
  lifeLabel.textContent = `${state.lives}`;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function resetLevel(message) {
  state.running = false;
  overlay.innerHTML = `<div>${message}<br /><button>继续</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    loadLevel(state.levelIndex);
    state.running = true;
  }, { once: true });
}

function finishGame() {
  state.running = false;
  overlay.innerHTML = `<div>发条天际线已打通。<br />剩余余命：<strong>${state.lives}</strong><br /><button>重新开始</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    state.lives = 3;
    loadLevel(0);
    state.running = true;
  }, { once: true });
}

function nextLevel() {
  if (state.levelIndex === LEVELS.length - 1) {
    finishGame();
    return;
  }
  state.running = false;
  overlay.innerHTML = `<div>动力芯片到手，屋顶锁链再开一段。<br /><button>进入下一关</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    loadLevel(state.levelIndex + 1);
    state.running = true;
  }, { once: true });
}

function collidePlatform(entity) {
  state.platforms.forEach((platform) => {
    if (rectsOverlap(entity, platform)) {
      const prevBottom = entity.y + entity.h - entity.vy;
      const prevTop = entity.y - entity.vy;
      const prevRight = entity.x + entity.w - entity.vx;
      const prevLeft = entity.x - entity.vx;
      if (prevBottom <= platform.y) {
        entity.y = platform.y - entity.h;
        entity.vy = 0;
        entity.onGround = true;
      } else if (prevTop >= platform.y + platform.h) {
        entity.y = platform.y + platform.h;
        entity.vy = 0;
      } else if (prevRight <= platform.x) {
        entity.x = platform.x - entity.w;
        entity.vx = 0;
      } else if (prevLeft >= platform.x + platform.w) {
        entity.x = platform.x + platform.w;
        entity.vx = 0;
      }
    }
  });
}

function update() {
  if (!state.running) return;
  const p = state.player;
  p.onGround = false;
  const accel = 0.65;
  if (state.keysDown.left) { p.vx -= accel; p.facing = -1; }
  if (state.keysDown.right) { p.vx += accel; p.facing = 1; }
  if (!state.keysDown.left && !state.keysDown.right) p.vx *= 0.78;
  p.vx = Math.max(-5.8, Math.min(5.8, p.vx));
  p.vy += 0.45;
  p.x += p.vx;
  collidePlatform(p);
  p.y += p.vy;
  collidePlatform(p);
  p.dashCooldown = Math.max(0, p.dashCooldown - 1);
  p.invincible = Math.max(0, p.invincible - 1);

  if (p.y > canvas.height + 80 || p.x < -50 || p.x > canvas.width + 50) {
    state.lives -= 1;
    updateHud();
    if (state.lives <= 0) {
      state.lives = 3;
      loadLevel(0);
      resetLevel('发条失步，整条屋顶链重置。');
    } else {
      resetLevel('跌出屋顶，回到本关起点。');
    }
    return;
  }

  state.keys.forEach((key) => {
    if (!key.got) {
      const dx = p.x + p.w / 2 - key.x;
      const dy = p.y + p.h / 2 - key.y;
      if (dx * dx + dy * dy < 24 * 24) {
        key.got = true;
        updateHud();
      }
    }
  });

  state.guards.forEach((guard) => {
    guard.x += guard.speed * guard.dir;
    if (Math.abs(guard.x - guard.baseX) > guard.range) guard.dir *= -1;
    if (p.invincible === 0 && rectsOverlap(p, { x: guard.x - 16, y: guard.y - 12, w: 32, h: 28 })) {
      state.lives -= 1;
      updateHud();
      if (state.lives <= 0) {
        state.lives = 3;
        loadLevel(0);
        resetLevel('巡逻机齿轮锁住你了，整条屋顶链重置。');
      } else {
        resetLevel('被巡逻机撞下节拍，重试当前关。');
      }
    }
  });

  if (state.keys.every((key) => key.got) && rectsOverlap(p, state.exit)) nextLevel();
}

function drawGear(x, y, r, teeth) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < teeth; i += 1) {
    ctx.rotate((Math.PI * 2) / teeth);
    ctx.fillStyle = '#dba85a';
    ctx.fillRect(r - 3, -4, 10, 8);
  }
  ctx.beginPath();
  ctx.fillStyle = '#9d5827';
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = '#f2d9a3';
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#b36c36');
  sky.addColorStop(0.45, '#7a4020');
  sky.addColorStop(1, '#26140d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 6; i += 1) {
    drawGear(110 + i * 145, 70 + (i % 2) * 18, 24 + (i % 3) * 6, 8 + i % 4);
  }

  ctx.fillStyle = 'rgba(255,238,206,0.18)';
  for (let i = 0; i < 12; i += 1) {
    ctx.fillRect(i * 85, 130 + (i % 3) * 6, 42, 210);
  }

  state.platforms.forEach((platform) => {
    ctx.fillStyle = '#432718';
    ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
    ctx.fillStyle = '#dba85a';
    ctx.fillRect(platform.x, platform.y, platform.w, 8);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeRect(platform.x + 4, platform.y + 8, platform.w - 8, platform.h - 12);
  });

  state.keys.forEach((key) => {
    if (!key.got) drawGear(key.x, key.y, 12, 8);
  });

  state.guards.forEach((guard) => {
    ctx.fillStyle = '#2d1810';
    ctx.fillRect(guard.x - 16, guard.y - 12, 32, 24);
    ctx.fillStyle = '#ffd798';
    ctx.fillRect(guard.x - 12, guard.y - 8, 24, 8);
    ctx.fillStyle = '#9a4d22';
    ctx.fillRect(guard.x - 6, guard.y + 12, 12, 10);
  });

  if (state.exit) {
    ctx.fillStyle = state.keys.every((key) => key.got) ? '#9ef0b0' : '#80533f';
    ctx.fillRect(state.exit.x, state.exit.y, state.exit.w, state.exit.h);
    ctx.fillStyle = '#f5dcc5';
    ctx.fillRect(state.exit.x + 7, state.exit.y + 10, 10, 16);
  }

  const p = state.player;
  if (p) {
    ctx.globalAlpha = p.invincible > 0 ? 0.55 : 1;
    ctx.fillStyle = '#f5e5bf';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#9d5827';
    ctx.fillRect(p.x + 4, p.y + 4, p.w - 8, 10);
    ctx.fillStyle = '#3c2112';
    ctx.fillRect(p.x + (p.facing > 0 ? 16 : 6), p.y + 12, 8, 6);
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = 'rgba(255,248,228,0.85)';
  ctx.font = '18px Georgia';
  ctx.fillText('收集全部齿轮钥匙，解锁出口。', 26, 36);
}

function loop() {
  update();
  render();
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "z", "Z", "x", "X", "r", "R"].includes(event.key)) event.preventDefault();
  if (event.key === 'ArrowLeft') state.keysDown.left = true;
  if (event.key === 'ArrowRight') state.keysDown.right = true;
  if (!state.running) return;
  if ((event.key === 'ArrowUp' || event.key === 'z' || event.key === 'Z') && !event.repeat && state.player.onGround) {
    state.player.vy = -10.6;
  }
  if ((event.key === 'x' || event.key === 'X') && !event.repeat && state.player.dashCooldown === 0) {
    state.player.vx = 9.5 * state.player.facing;
    state.player.dashCooldown = 50;
    state.player.invincible = 12;
  }
  if ((event.key === 'r' || event.key === 'R') && !event.repeat) {
    loadLevel(state.levelIndex);
  }
}, { passive: false });

window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft') state.keysDown.left = false;
  if (event.key === 'ArrowRight') state.keysDown.right = false;
});

startBtn.addEventListener('click', () => {
  startScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  state.lives = 3;
  loadLevel(0);
  state.running = true;
});

render();
loop();