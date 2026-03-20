const levels = [
  {
    target: 2,
    climbers: [
      { x: 260, y: 380, color: '#ff6488' },
      { x: 790, y: 450, color: '#49c9f6' }
    ],
    shards: [{ x: 510, y: -30, speed: 2.4 }, { x: 670, y: -180, speed: 2.8 }]
  },
  {
    target: 2,
    climbers: [
      { x: 200, y: 470, color: '#ffd166' },
      { x: 620, y: 340, color: '#7ef0be' }
    ],
    shards: [{ x: 420, y: -20, speed: 3.2 }, { x: 760, y: -160, speed: 2.9 }, { x: 910, y: -280, speed: 3.3 }]
  },
  {
    target: 3,
    climbers: [
      { x: 260, y: 510, color: '#d98cff' },
      { x: 545, y: 370, color: '#63d7ff' },
      { x: 915, y: 460, color: '#ff8367' }
    ],
    shards: [{ x: 380, y: -30, speed: 3.1 }, { x: 610, y: -90, speed: 3.4 }, { x: 770, y: -240, speed: 3.0 }]
  },
  {
    target: 3,
    climbers: [
      { x: 160, y: 420, color: '#ffb347' },
      { x: 470, y: 520, color: '#70e8c1' },
      { x: 985, y: 360, color: '#f46dfd' }
    ],
    shards: [{ x: 350, y: -30, speed: 3.6 }, { x: 560, y: -140, speed: 3.8 }, { x: 850, y: -70, speed: 3.5 }, { x: 720, y: -220, speed: 4.0 }]
  },
  {
    target: 4,
    climbers: [
      { x: 180, y: 505, color: '#f57a91' },
      { x: 410, y: 390, color: '#7de6fe' },
      { x: 740, y: 510, color: '#f7cd5e' },
      { x: 970, y: 410, color: '#a6ff8c' }
    ],
    shards: [{ x: 280, y: -30, speed: 3.7 }, { x: 505, y: -120, speed: 4.1 }, { x: 650, y: -260, speed: 4.2 }, { x: 900, y: -80, speed: 3.9 }]
  },
  {
    target: 4,
    climbers: [
      { x: 160, y: 410, color: '#ff9bc6' },
      { x: 330, y: 545, color: '#77ffd3' },
      { x: 650, y: 350, color: '#fff38d' },
      { x: 920, y: 500, color: '#80a9ff' }
    ],
    shards: [{ x: 250, y: -20, speed: 4.2 }, { x: 470, y: -110, speed: 4.3 }, { x: 690, y: -70, speed: 4.4 }, { x: 860, y: -200, speed: 4.0 }, { x: 1030, y: -150, speed: 4.5 }]
  },
  {
    target: 5,
    climbers: [
      { x: 120, y: 510, color: '#f98f63' },
      { x: 280, y: 400, color: '#8cf6c2' },
      { x: 520, y: 560, color: '#89c8ff' },
      { x: 810, y: 380, color: '#d8a1ff' },
      { x: 1020, y: 500, color: '#ffe27a' }
    ],
    shards: [{ x: 220, y: -40, speed: 4.5 }, { x: 420, y: -150, speed: 4.9 }, { x: 595, y: -70, speed: 4.7 }, { x: 785, y: -220, speed: 5.0 }, { x: 950, y: -90, speed: 4.8 }]
  },
  {
    target: 5,
    climbers: [
      { x: 140, y: 450, color: '#f57690' },
      { x: 330, y: 560, color: '#ffd166' },
      { x: 540, y: 390, color: '#71e7ff' },
      { x: 820, y: 545, color: '#7cff9a' },
      { x: 1020, y: 420, color: '#d391ff' }
    ],
    shards: [{ x: 200, y: -30, speed: 5.0 }, { x: 340, y: -120, speed: 5.3 }, { x: 530, y: -210, speed: 5.4 }, { x: 690, y: -70, speed: 5.1 }, { x: 860, y: -160, speed: 5.2 }, { x: 1030, y: -240, speed: 5.5 }]
  }
];

const frame = document.getElementById('gameFrame');
const introScreen = document.getElementById('introScreen');
const startButton = document.getElementById('startButton');
const playfield = document.getElementById('playfield');
const sledEl = document.getElementById('sled');
const ropeEl = document.getElementById('rope');
const hookEl = document.getElementById('hook');
const levelNodes = document.getElementById('levelNodes');
const shardsNode = document.getElementById('shards');
const levelLabel = document.getElementById('levelLabel');
const rescuedLabel = document.getElementById('rescuedLabel');
const targetLabel = document.getElementById('targetLabel');
const temperatureLabel = document.getElementById('temperatureLabel');
const messageOverlay = document.getElementById('messageOverlay');
const messageTitle = document.getElementById('messageTitle');
const messageText = document.getElementById('messageText');
const messageButton = document.getElementById('messageButton');

const state = {
  running: false,
  levelIndex: 0,
  sledX: 0,
  ropeLength: 0,
  ropeDir: 0,
  keys: new Set(),
  climbers: [],
  shards: [],
  rescued: 0,
  temperature: 100,
  captured: null,
  lastTime: 0,
  waitAction: null,
};

function buildClimber(data) {
  const el = document.createElement('div');
  el.className = 'climber';
  el.style.setProperty('--coat', data.color);
  el.innerHTML = '<div class="arms"></div><div class="legs"></div>';
  levelNodes.appendChild(el);
  return { ...data, el, rescued: false, lift: 0 };
}

function buildShard(data) {
  const el = document.createElement('div');
  el.className = 'ice-shard';
  shardsNode.appendChild(el);
  return { ...data, el, y: data.y };
}

function loadLevel(index) {
  levelNodes.innerHTML = '';
  shardsNode.innerHTML = '';
  state.levelIndex = index;
  state.sledX = 120;
  state.ropeLength = 0;
  state.ropeDir = 0;
  state.rescued = 0;
  state.temperature = 100;
  state.captured = null;
  const level = levels[index];
  state.climbers = level.climbers.map(buildClimber);
  state.shards = level.shards.map(buildShard);
  levelLabel.textContent = String(index + 1);
  rescuedLabel.textContent = '0';
  targetLabel.textContent = String(level.target);
  temperatureLabel.textContent = '100';
  ropeEl.classList.add('hidden');
  hookEl.classList.add('hidden');
  render();
}

function showMessage(title, text, buttonText, action) {
  messageTitle.textContent = title;
  messageText.textContent = text;
  messageButton.textContent = buttonText;
  messageOverlay.classList.remove('hidden');
  state.running = false;
  state.waitAction = action;
}

function hideMessage() {
  messageOverlay.classList.add('hidden');
}

messageButton.addEventListener('click', () => {
  hideMessage();
  const action = state.waitAction;
  state.waitAction = null;
  if (action) action();
});

startButton.addEventListener('click', () => {
  introScreen.classList.add('hidden');
  loadLevel(0);
  state.running = true;
  state.lastTime = performance.now();
  requestAnimationFrame(loop);
});

document.addEventListener('keydown', (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
  if (event.repeat && event.code === 'Space') return;
  state.keys.add(event.code);
  if (event.code === 'Space' && state.running && state.ropeLength > 40) {
    attemptLatch();
  }
});

document.addEventListener('keyup', (event) => {
  state.keys.delete(event.code);
});

window.addEventListener('blur', () => state.keys.clear());

function attemptLatch() {
  if (state.captured) return;
  const hookPos = getHookPosition();
  let best = null;
  for (const climber of state.climbers) {
    if (climber.rescued) continue;
    const dx = climber.x - hookPos.x;
    const dy = climber.y - hookPos.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 42 && (!best || dist < best.dist)) best = { climber, dist };
  }
  if (best) {
    state.captured = best.climber;
  }
}

function getHookPosition() {
  return { x: state.sledX + 47, y: 112 + state.ropeLength };
}

function failLevel(reason) {
  showMessage('救援失败', reason, '重新开始本关', () => {
    loadLevel(state.levelIndex);
    state.running = true;
    state.lastTime = performance.now();
    requestAnimationFrame(loop);
  });
}

function finishLevel() {
  if (state.levelIndex === levels.length - 1) {
    showMessage('全员回收', '冰川通道已经清空，你完成了全部 8 关高危救援。', '再来一轮', () => {
      loadLevel(0);
      state.running = true;
      state.lastTime = performance.now();
      requestAnimationFrame(loop);
    });
  } else {
    showMessage('任务完成', `第 ${state.levelIndex + 1} 关已完成，进入下一处裂谷。`, '下一关', () => {
      loadLevel(state.levelIndex + 1);
      state.running = true;
      state.lastTime = performance.now();
      requestAnimationFrame(loop);
    });
  }
}

function update(dt) {
  const move = (state.keys.has('ArrowLeft') ? -1 : 0) + (state.keys.has('ArrowRight') ? 1 : 0);
  state.sledX = Math.max(30, Math.min(1120, state.sledX + move * 320 * dt));

  state.ropeDir = state.keys.has('ArrowDown') ? 1 : -1;
  state.ropeLength = Math.max(0, Math.min(480, state.ropeLength + state.ropeDir * 250 * dt));

  state.temperature = Math.max(0, state.temperature - (2.2 + state.levelIndex * 0.35) * dt);
  if (state.temperature <= 0) {
    failLevel('气温跌破安全线，队伍被迫撤离。');
    return;
  }

  for (const shard of state.shards) {
    shard.y += shard.speed * 60 * dt;
    if (shard.y > 760) shard.y = -80 - Math.random() * 200;
    const hookPos = getHookPosition();
    if (Math.abs(shard.x - hookPos.x) < 18 && Math.abs(shard.y - hookPos.y) < 28) {
      failLevel('落冰砸断了绳索。');
      return;
    }
    if (Math.abs(shard.x - state.sledX - 47) < 42 && shard.y < 140 && shard.y > 84) {
      failLevel('雪橇被落冰击中。');
      return;
    }
  }

  if (state.captured) {
    state.captured.x += (getHookPosition().x - state.captured.x) * Math.min(1, dt * 10);
    state.captured.y += (getHookPosition().y + 10 - state.captured.y) * Math.min(1, dt * 10);
    if (state.ropeLength < 35) {
      state.captured.rescued = true;
      state.captured.el.classList.add('rescued');
      state.captured = null;
      state.rescued += 1;
      rescuedLabel.textContent = String(state.rescued);
      if (state.rescued >= levels[state.levelIndex].target) {
        finishLevel();
        return;
      }
    }
  }
}

function render() {
  sledEl.style.left = `${state.sledX}px`;
  const hookPos = getHookPosition();
  if (state.ropeLength > 5) {
    ropeEl.classList.remove('hidden');
    hookEl.classList.remove('hidden');
    ropeEl.style.height = `${state.ropeLength}px`;
    hookEl.style.left = `${hookPos.x - 12}px`;
    hookEl.style.top = `${hookPos.y - 2}px`;
  } else {
    ropeEl.classList.add('hidden');
    hookEl.classList.add('hidden');
  }

  for (const climber of state.climbers) {
    climber.el.style.left = `${climber.x}px`;
    climber.el.style.top = `${climber.y}px`;
    climber.el.style.opacity = climber.rescued ? '0' : '1';
  }

  for (const shard of state.shards) {
    shard.el.style.left = `${shard.x}px`;
    shard.el.style.top = `${shard.y}px`;
  }

  temperatureLabel.textContent = `${Math.ceil(state.temperature)}`;
}

function loop(time) {
  if (!state.running) return;
  const dt = Math.min(0.033, (time - state.lastTime) / 1000 || 0.016);
  state.lastTime = time;
  update(dt);
  render();
  if (state.running) requestAnimationFrame(loop);
}
