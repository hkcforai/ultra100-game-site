const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const levelLabel = document.getElementById('levelLabel');
const targetLabel = document.getElementById('targetLabel');
const distanceLabel = document.getElementById('distanceLabel');
const overlay = document.getElementById('overlay');

const LANES = [230, 330, 430];
const LEVELS = Array.from({ length: 8 }, (_, i) => ({
  distance: 1400 + i * 180,
  signals: 4 + Math.floor(i / 2),
  obstacleRate: 42 - i * 3,
  maxSpeed: 7 + i * 0.55,
}));
const state = { running: false, levelIndex: 0, lane: 1, distance: 0, speed: 4, signals: [], obstacles: [], spawn: 0, collected: 0, drift: 0 };

function updateHud() {
  const level = LEVELS[state.levelIndex];
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  targetLabel.textContent = `${state.collected} / ${level.signals}`;
  distanceLabel.textContent = `${Math.min(100, Math.floor((state.distance / level.distance) * 100))}%`;
}

function buildLevel(index) {
  state.levelIndex = index;
  state.lane = 1;
  state.distance = 0;
  state.speed = 4.2;
  state.signals = [];
  state.obstacles = [];
  state.spawn = 0;
  state.collected = 0;
  state.drift = 0;
  updateHud();
}

function spawnEntity() {
  const level = LEVELS[state.levelIndex];
  const lane = Math.floor(Math.random() * LANES.length);
  const makeSignal = state.signals.length + state.collected < level.signals && Math.random() > 0.45;
  if (makeSignal) state.signals.push({ lane, y: -50 });
  else state.obstacles.push({ lane, y: -60, size: 24 + Math.random() * 16 });
}

function finish(success, message) {
  state.running = false;
  const last = state.levelIndex === LEVELS.length - 1;
  overlay.innerHTML = `<div>${message}<br /><button>${success && !last ? '进入下一段雪路' : '重新出勤'}</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    buildLevel(success && !last ? state.levelIndex + 1 : (success ? 0 : state.levelIndex));
    state.running = true;
  }, { once: true });
}

function update() {
  if (!state.running) return;
  const level = LEVELS[state.levelIndex];
  state.distance += state.speed;
  state.spawn -= state.speed;
  if (state.spawn <= 0) {
    spawnEntity();
    state.spawn = level.obstacleRate;
  }
  state.signals.forEach((item) => { item.y += state.speed + 1.4; });
  state.obstacles.forEach((item) => { item.y += state.speed + 2; });

  state.signals = state.signals.filter((item) => {
    if (Math.abs(item.y - 470) < 34 && item.lane === state.lane) {
      state.collected += 1;
      updateHud();
      return false;
    }
    return item.y < 620;
  });

  state.obstacles = state.obstacles.filter((item) => {
    if (Math.abs(item.y - 470) < 36 && item.lane === state.lane) {
      finish(false, '信号车撞上雪障，任务中断。');
      return false;
    }
    return item.y < 620;
  });

  if (state.distance >= level.distance) {
    if (state.collected >= level.signals) finish(true, state.levelIndex === LEVELS.length - 1 ? '全部基站收到信号补给。' : '本次雪地出勤完成。');
    else finish(false, '你到达终点时还有信标未送达。');
  }
  updateHud();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#dff5ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f28e39';
  ctx.font = '18px sans-serif';
  ctx.fillText('收集全部橙色信标，再冲到前方基站。', 24, 30);

  ctx.fillStyle = '#eef8ff';
  ctx.fillRect(90, 70, 740, 430);
  ctx.fillStyle = '#8db9d4';
  ctx.fillRect(180, 70, 560, 430);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.setLineDash([18, 18]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(180 + 186, 70); ctx.lineTo(180 + 186, 500);
  ctx.moveTo(180 + 374, 70); ctx.lineTo(180 + 374, 500);
  ctx.stroke();
  ctx.setLineDash([]);

  state.signals.forEach((item) => {
    const x = 280 + item.lane * 186;
    ctx.fillStyle = '#ffb55c';
    ctx.fillRect(x - 10, item.y - 26, 20, 52);
    ctx.fillStyle = '#fff4d2';
    ctx.beginPath();
    ctx.arc(x, item.y - 30, 14, 0, Math.PI * 2);
    ctx.fill();
  });

  state.obstacles.forEach((item) => {
    const x = 280 + item.lane * 186;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, item.y, item.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b0d4e6';
    ctx.beginPath();
    ctx.arc(x - 8, item.y - 8, item.size * 0.45, 0, Math.PI * 2);
    ctx.fill();
  });

  const x = 280 + state.lane * 186;
  ctx.fillStyle = '#f28e39';
  ctx.fillRect(x - 42, 432, 84, 58);
  ctx.fillStyle = '#294d6a';
  ctx.fillRect(x - 24, 410, 48, 28);
  ctx.fillStyle = '#9fddff';
  ctx.fillRect(x - 16, 416, 32, 18);
}

const held = { left: false, right: false, up: false, down: false };
window.addEventListener('keydown', (event) => {
  if (event.key.startsWith('Arrow')) event.preventDefault();
  if (event.key === 'ArrowLeft' && !event.repeat) state.lane = Math.max(0, state.lane - 1);
  if (event.key === 'ArrowRight' && !event.repeat) state.lane = Math.min(LANES.length - 1, state.lane + 1);
  if (event.key === 'ArrowUp') held.up = true;
  if (event.key === 'ArrowDown') held.down = true;
}, { passive: false });
window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowUp') held.up = false;
  if (event.key === 'ArrowDown') held.down = false;
});
window.addEventListener('blur', () => { held.up = false; held.down = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { held.up = false; held.down = false; } });

function loop() {
  if (state.running) {
    const level = LEVELS[state.levelIndex];
    if (held.up) state.speed = Math.min(level.maxSpeed, state.speed + 0.08);
    else if (held.down) state.speed = Math.max(3, state.speed - 0.14);
    else state.speed += (4.6 - state.speed) * 0.06;
    update();
  }
  render();
}
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); buildLevel(0); state.running = true; });
buildLevel(0); render(); setInterval(loop, 1000 / 30);
