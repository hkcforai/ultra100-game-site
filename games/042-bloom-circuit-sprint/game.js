const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const levelLabel = document.getElementById('levelLabel');
const budLabel = document.getElementById('budLabel');
const progressLabel = document.getElementById('progressLabel');
const overlay = document.getElementById('overlay');

const LANES = [240, 340, 440];
const LEVELS = Array.from({ length: 8 }, (_, i) => ({ distance: 1500 + i * 160, buds: 5 + i, speed: 6 + i * 0.45, spawn: 42 - i * 2 }));
const state = { running: false, levelIndex: 0, lane: 1, y: 0, vy: 0, distance: 0, buds: 0, obstacles: [], pickups: [], timer: 0 };

function updateHud() {
  const level = LEVELS[state.levelIndex];
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  budLabel.textContent = `${state.buds} / ${level.buds}`;
  progressLabel.textContent = `${Math.min(100, Math.floor(state.distance / level.distance * 100))}%`;
}

function buildLevel(index) {
  state.levelIndex = index;
  state.lane = 1;
  state.y = 0;
  state.vy = 0;
  state.distance = 0;
  state.buds = 0;
  state.obstacles = [];
  state.pickups = [];
  state.timer = 0;
  updateHud();
}

function jump() { if (state.running && state.y === 0) state.vy = -12; }
function spawn() {
  const level = LEVELS[state.levelIndex];
  const lane = Math.floor(Math.random() * 3);
  if (Math.random() > 0.4 && state.pickups.length + state.buds < level.buds + 2) state.pickups.push({ lane, x: 980 });
  else state.obstacles.push({ lane, x: 980, width: 44 + Math.random() * 22 });
}

function finish(success, message) {
  state.running = false;
  const last = state.levelIndex === LEVELS.length - 1;
  overlay.innerHTML = `<div>${message}<br /><button>${success && !last ? '进入下一赛段' : '重新冲刺'}</button></div>`;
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
  state.distance += level.speed;
  state.timer -= 1;
  if (state.timer <= 0) {
    spawn();
    state.timer = Math.max(16, level.spawn);
  }
  state.vy += 0.8;
  state.y = Math.min(0, state.y + state.vy);
  if (state.y === 0) state.vy = 0;
  state.obstacles.forEach((o) => { o.x -= level.speed; });
  state.pickups.forEach((p) => { p.x -= level.speed; });
  state.obstacles = state.obstacles.filter((o) => {
    if (o.x < 190 && o.x + o.width > 120 && o.lane === state.lane && state.y === 0) {
      finish(false, '你踩进了断路坑，花路电流中断。');
      return false;
    }
    return o.x > -80;
  });
  state.pickups = state.pickups.filter((p) => {
    if (Math.abs(p.x - 150) < 34 && p.lane === state.lane) {
      state.buds += 1;
      updateHud();
      return false;
    }
    return p.x > -40;
  });
  if (state.distance >= level.distance) {
    if (state.buds >= level.buds) finish(true, state.levelIndex === LEVELS.length - 1 ? '整条花路回路都被成功点亮。' : '本赛段的花路顺利导通。');
    else finish(false, '冲到终点时花蕊能量还不够。');
  }
  updateHud();
}

function renderFlower(x, y, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI * 2 * i) / 6;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff5a5';
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff3b3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#c0588f';
  ctx.font = '18px sans-serif';
  ctx.fillText('切换花路、跳过断路坑，把花蕊能量带到终点。', 24, 30);
  ctx.fillStyle = '#79c75e';
  ctx.fillRect(70, 110, 780, 370);
  LANES.forEach((y, i) => {
    ctx.strokeStyle = ['#ff78bc', '#fff0a8', '#8bf4ff'][i];
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(80, y);
    ctx.lineTo(840, y);
    ctx.stroke();
  });
  state.obstacles.forEach((o) => {
    const y = LANES[o.lane];
    ctx.fillStyle = '#6d4a2b';
    ctx.fillRect(o.x, y - 24, o.width, 48);
  });
  state.pickups.forEach((p) => renderFlower(p.x, LANES[p.lane], '#ffb8e0'));
  const runnerY = LANES[state.lane] + state.y;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(150, runnerY - 26, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f05a9c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(150, runnerY - 12);
  ctx.lineTo(150, runnerY + 26);
  ctx.moveTo(150, runnerY + 2);
  ctx.lineTo(132, runnerY + 20);
  ctx.moveTo(150, runnerY + 2);
  ctx.lineTo(168, runnerY + 20);
  ctx.moveTo(150, runnerY + 26);
  ctx.lineTo(136, runnerY + 48);
  ctx.moveTo(150, runnerY + 26);
  ctx.lineTo(166, runnerY + 48);
  ctx.stroke();
}

window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (!state.running) return;
  if ((event.key === 'ArrowLeft') && !event.repeat) state.lane = Math.max(0, state.lane - 1);
  if ((event.key === 'ArrowRight') && !event.repeat) state.lane = Math.min(2, state.lane + 1);
  if (event.key === ' ' && !event.repeat) jump();
}, { passive: false });
window.addEventListener('blur', () => {});
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); buildLevel(0); state.running = true; });
buildLevel(0); render(); setInterval(() => { update(); render(); }, 1000 / 30);
