const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const runnerEl = document.getElementById('runner');
const objectsLayer = document.getElementById('objectsLayer');
const overlay = document.getElementById('overlay');
const levelLabel = document.getElementById('levelLabel');
const scoreLabel = document.getElementById('scoreLabel');
const missLabel = document.getElementById('missLabel');

const LANE_X = [-260, 0, 260];
const LEVELS = [
  { bpm: 88, bars: 20, pattern: ['collect', 'wall', 'collect', 'gap'] },
  { bpm: 94, bars: 22, pattern: ['collect', 'wall', 'gap', 'collect', 'wall'] },
  { bpm: 100, bars: 22, pattern: ['wall', 'collect', 'gap', 'collect', 'wall'] },
  { bpm: 106, bars: 24, pattern: ['collect', 'gap', 'wall', 'collect', 'wall'] },
  { bpm: 112, bars: 24, pattern: ['wall', 'collect', 'wall', 'gap', 'collect'] },
  { bpm: 118, bars: 26, pattern: ['gap', 'collect', 'wall', 'collect', 'wall'] },
  { bpm: 124, bars: 28, pattern: ['wall', 'gap', 'collect', 'wall', 'collect'] },
  { bpm: 130, bars: 30, pattern: ['collect', 'wall', 'gap', 'wall', 'collect', 'wall'] },
];

const state = {
  running: false,
  paused: false,
  lane: 0,
  jumpFrames: 0,
  slideFrames: 0,
  misses: 0,
  score: 0,
  levelIndex: 0,
  objects: [],
  spawnTimer: 0,
  spawned: 0,
  lastTime: 0,
};

function updateHud() {
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  scoreLabel.textContent = `${state.score}`;
  missLabel.textContent = `${state.misses} / 3`;
}

function runnerPose() {
  runnerEl.style.transform = `translateX(${LANE_X[state.lane]}px)`;
  if (state.jumpFrames > 0) {
    runnerEl.style.bottom = '150px';
    runnerEl.style.height = '112px';
  } else if (state.slideFrames > 0) {
    runnerEl.style.bottom = '60px';
    runnerEl.style.height = '72px';
  } else {
    runnerEl.style.bottom = '72px';
    runnerEl.style.height = '112px';
  }
}

function buildSequence(levelIndex) {
  const level = LEVELS[levelIndex];
  state.objects = [];
  state.spawnTimer = 0;
  state.spawned = 0;
  state.lane = 0;
  state.jumpFrames = 0;
  state.slideFrames = 0;
  updateHud();
  runnerPose();
  objectsLayer.innerHTML = '';
}

function showOverlay(text, buttonText, next) {
  state.running = false;
  state.paused = false;
  overlay.innerHTML = `<div>${text}<br /><button>${buttonText}</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    next();
  }, { once: true });
}

function startLevel(index) {
  state.levelIndex = index;
  state.misses = 0;
  buildSequence(index);
  state.running = true;
  state.lastTime = performance.now();
}

function spawnObject() {
  const level = LEVELS[state.levelIndex];
  if (state.spawned >= level.bars) return;
  const type = level.pattern[state.spawned % level.pattern.length];
  const lane = Math.floor(Math.random() * 3);
  const div = document.createElement('div');
  div.className = type === 'collect' ? 'collectible' : `obstacle ${type === 'gap' ? 'gap' : 'wall'}`;
  div.style.bottom = '590px';
  div.style.transform = `translateX(${LANE_X[lane]}px)`;
  objectsLayer.appendChild(div);
  state.objects.push({ type, lane, y: 590, el: div, hit: false });
  state.spawned += 1;
}

function miss(reason) {
  state.misses += 1;
  updateHud();
  if (state.misses >= 3) {
    showOverlay(`回声失拍：${reason}<br />碑文数：<strong>${state.score}</strong>`, '重新挑战', () => {
      state.score = 0;
      startLevel(0);
    });
  }
}

function finishLevel() {
  if (state.levelIndex === LEVELS.length - 1) {
    showOverlay(`石殿回声已贯通。<br />最终碑文：<strong>${state.score}</strong>`, '重新开始', () => {
      state.score = 0;
      startLevel(0);
    });
    return;
  }
  showOverlay('这一段回响已经刻入石壁。', '进入下一阶', () => {
    startLevel(state.levelIndex + 1);
  });
}

function update(delta) {
  if (!state.running || state.paused) return;
  const level = LEVELS[state.levelIndex];
  const beatMs = 60000 / level.bpm;
  state.spawnTimer += delta;
  if (state.spawnTimer >= beatMs) {
    state.spawnTimer -= beatMs;
    spawnObject();
  }

  if (state.jumpFrames > 0) state.jumpFrames -= 1;
  if (state.slideFrames > 0) state.slideFrames -= 1;
  runnerPose();

  state.objects = state.objects.filter((obj) => {
    obj.y -= delta * (0.26 + state.levelIndex * 0.018);
    obj.el.style.bottom = `${obj.y}px`;

    const contactZone = obj.y < 150 && obj.y > 40 && obj.lane === state.lane;
    if (contactZone && !obj.hit) {
      if (obj.type === 'collect') {
        obj.hit = true;
        state.score += 10 + state.levelIndex * 2;
        updateHud();
        obj.el.remove();
        return false;
      }
      if (obj.type === 'wall') {
        if (state.slideFrames > 0) {
          obj.hit = true;
        } else {
          obj.hit = true;
          miss('石门撞击');
        }
      }
      if (obj.type === 'gap') {
        if (state.jumpFrames > 0) {
          obj.hit = true;
        } else {
          obj.hit = true;
          miss('断阶坠空');
        }
      }
    }

    if (obj.y <= 0) {
      if (obj.type === 'collect' && !obj.hit) miss('漏掉碑文');
      obj.el.remove();
      return false;
    }
    return true;
  });

  if (state.spawned >= level.bars && state.objects.length === 0) finishLevel();
}

function frame(now) {
  const delta = Math.min(34, now - state.lastTime || 16);
  state.lastTime = now;
  update(delta);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "p", "P"].includes(event.key)) event.preventDefault();
  if (!state.running) return;
  if ((event.key === 'p' || event.key === 'P') && !event.repeat) {
    state.paused = !state.paused;
    overlay.classList.toggle('hidden', !state.paused);
    if (state.paused) overlay.innerHTML = '<div>已暂停<br /><button id="resumeBtn">继续</button></div>';
    if (state.paused) {
      overlay.querySelector('button').addEventListener('click', () => {
        state.paused = false;
        overlay.classList.add('hidden');
      }, { once: true });
    }
    return;
  }
  if (state.paused) return;
  if (event.key === 'ArrowLeft' && !event.repeat) state.lane = Math.max(0, state.lane - 1);
  if (event.key === 'ArrowRight' && !event.repeat) state.lane = Math.min(2, state.lane + 1);
  if (event.key === 'ArrowUp' && !event.repeat && state.jumpFrames === 0) state.jumpFrames = 18;
  if (event.key === 'ArrowDown' && !event.repeat && state.slideFrames === 0) state.slideFrames = 18;
  runnerPose();
}, { passive: false });

startBtn.addEventListener('click', () => {
  startScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  state.score = 0;
  startLevel(0);
});

runnerPose();
requestAnimationFrame(frame);