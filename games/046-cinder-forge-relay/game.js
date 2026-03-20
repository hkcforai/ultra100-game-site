const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const levelLabel = document.getElementById('levelLabel');
const doneLabel = document.getElementById('doneLabel');
const heatLabel = document.getElementById('heatLabel');
const overlay = document.getElementById('overlay');

const LANES = [170, 250, 330, 410];
const LEVELS = Array.from({ length: 8 }, (_, i) => ({ target: 3 + i, cool: 0.35 + i * 0.08, sparks: 1 + Math.floor(i / 2) }));
const state = { running: false, levelIndex: 0, lane: 1, x: 130, carrying: false, heat: 0, done: 0, sparks: [] };

function updateHud() {
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  doneLabel.textContent = `${state.done} / ${LEVELS[state.levelIndex].target}`;
  heatLabel.textContent = `${Math.round(state.heat)}`;
}

function buildLevel(index) {
  state.levelIndex = index;
  state.lane = 1;
  state.x = 130;
  state.carrying = false;
  state.heat = 0;
  state.done = 0;
  state.sparks = Array.from({ length: LEVELS[index].sparks }, (_, i) => ({ lane: i % LANES.length, x: 320 + i * 160, dir: i % 2 === 0 ? 1 : -1 }));
  updateHud();
}

function action() {
  if (!state.running) return;
  if (!state.carrying && state.x < 170) {
    state.carrying = true;
    state.heat = 100;
  } else if (state.carrying && state.x > 740 && state.heat > 30) {
    state.carrying = false;
    state.done += 1;
    state.x = 130;
    updateHud();
    if (state.done >= LEVELS[state.levelIndex].target) finish(true, state.levelIndex === LEVELS.length - 1 ? '全部灰核都已安全送入锻台。' : '本批次锻造接力完成。');
  }
}

function finish(success, message) {
  state.running = false;
  const last = state.levelIndex === LEVELS.length - 1;
  overlay.innerHTML = `<div>${message}<br /><button>${success && !last ? '进入下一批次' : '重新锻造'}</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    buildLevel(success && !last ? state.levelIndex + 1 : (success ? 0 : state.levelIndex));
    state.running = true;
  }, { once: true });
}

function update() {
  if (!state.running) return;
  if (state.carrying) {
    state.heat = Math.max(0, state.heat - LEVELS[state.levelIndex].cool);
    if (state.heat <= 0) finish(false, '灰核完全冷却，接力失败。');
  }
  state.sparks.forEach((spark) => {
    spark.x += spark.dir * (2 + state.levelIndex * 0.2);
    if (spark.x < 280 || spark.x > 680) spark.dir *= -1;
    if (Math.abs(spark.x - state.x) < 24 && spark.lane === state.lane && state.carrying) finish(false, '火障撞散了灰核，必须重来。');
  });
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1a0b07';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffca8b';
  ctx.font = '18px sans-serif';
  ctx.fillText('去左炉口取灰核，再带着热度冲到右侧锻台。', 24, 30);
  LANES.forEach((y) => {
    ctx.strokeStyle = '#5b3124';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(110, y);
    ctx.lineTo(810, y);
    ctx.stroke();
  });
  ctx.fillStyle = '#ff8445';
  ctx.fillRect(70, 130, 60, 320);
  ctx.fillStyle = '#5a6672';
  ctx.fillRect(800, 130, 50, 320);
  state.sparks.forEach((spark) => {
    ctx.fillStyle = '#ffbb62';
    ctx.beginPath();
    ctx.arc(spark.x, LANES[spark.lane], 16, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#d6d8dd';
  ctx.fillRect(state.x - 18, LANES[state.lane] - 24, 36, 48);
  if (state.carrying) {
    ctx.fillStyle = state.heat > 60 ? '#ff9c57' : state.heat > 30 ? '#ffd37c' : '#9c8c74';
    ctx.beginPath();
    ctx.arc(state.x + 24, LANES[state.lane], 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

const held = { left: false, right: false };
window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (!state.running) return;
  if (event.key === 'ArrowUp' && !event.repeat) state.lane = Math.max(0, state.lane - 1);
  if (event.key === 'ArrowDown' && !event.repeat) state.lane = Math.min(LANES.length - 1, state.lane + 1);
  if (event.key === 'ArrowLeft') held.left = true;
  if (event.key === 'ArrowRight') held.right = true;
  if (event.key === ' ' && !event.repeat) action();
}, { passive: false });
window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft') held.left = false;
  if (event.key === 'ArrowRight') held.right = false;
});
window.addEventListener('blur', () => { held.left = false; held.right = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { held.left = false; held.right = false; } });
function loop() { if (state.running) { if (held.left) state.x = Math.max(110, state.x - 5.8); if (held.right) state.x = Math.min(810, state.x + 5.8); update(); } render(); }
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); buildLevel(0); state.running = true; });
buildLevel(0); render(); setInterval(loop, 1000 / 30);
