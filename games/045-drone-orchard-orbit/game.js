const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const levelLabel = document.getElementById('levelLabel');
const fruitLabel = document.getElementById('fruitLabel');
const ringLabel = document.getElementById('ringLabel');
const overlay = document.getElementById('overlay');

const RADII = [90, 145, 200];
const LEVELS = Array.from({ length: 8 }, (_, i) => ({ fruits: 5 + i, auto: 0.003 + i * 0.001 }));
const state = { running: false, levelIndex: 0, selected: 0, rings: [], fruits: [] };

function updateHud() {
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  fruitLabel.textContent = `${LEVELS[state.levelIndex].fruits - state.fruits.length} / ${LEVELS[state.levelIndex].fruits}`;
  ringLabel.textContent = `${state.selected + 1}`;
}

function buildLevel(index) {
  state.levelIndex = index;
  state.selected = 0;
  state.rings = RADII.map((r, i) => ({ radius: r, angle: i * 0.7 }));
  state.fruits = [];
  while (state.fruits.length < LEVELS[index].fruits) {
    const ring = Math.floor(Math.random() * RADII.length);
    const angle = (Math.PI * 2 * (state.fruits.length + 1)) / LEVELS[index].fruits + ring * 0.35;
    state.fruits.push({ ring, angle });
  }
  updateHud();
}

function finish(success, message) {
  state.running = false;
  const last = state.levelIndex === LEVELS.length - 1;
  overlay.innerHTML = `<div>${message}<br /><button>${success && !last ? '飞向下一棵树' : '重新编队'}</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    buildLevel(success && !last ? state.levelIndex + 1 : (success ? 0 : state.levelIndex));
    state.running = true;
  }, { once: true });
}

function update() {
  if (!state.running) return;
  const auto = LEVELS[state.levelIndex].auto;
  state.rings.forEach((ring, i) => { ring.angle += auto * (i % 2 === 0 ? 1 : -1); });
  state.fruits = state.fruits.filter((fruit) => {
    const ring = state.rings[fruit.ring];
    const diff = Math.abs(Math.atan2(Math.sin(ring.angle - fruit.angle), Math.cos(ring.angle - fruit.angle)));
    if (diff < 0.12) return false;
    return true;
  });
  if (state.fruits.length === 0) finish(true, state.levelIndex === LEVELS.length - 1 ? '整片果园的成熟果实都已完成编队采收。' : '这棵树的采收轨迹完成了。');
  updateHud();
}

function rotate(dir) { state.rings[state.selected].angle += dir * 0.28; }
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e9fff1';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#31582f';
  ctx.font = '18px sans-serif';
  ctx.fillText('旋转不同环轨，让无人机掠过成熟果实。', 24, 30);
  ctx.fillStyle = '#6d4d26';
  ctx.fillRect(430, 260, 60, 220);
  ctx.fillStyle = '#4f8e39';
  ctx.beginPath();
  ctx.arc(460, 240, 110, 0, Math.PI * 2);
  ctx.fill();
  state.rings.forEach((ring, i) => {
    ctx.strokeStyle = i === state.selected ? '#fff6b5' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = i === state.selected ? 4 : 2;
    ctx.beginPath();
    ctx.arc(460, 240, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    const dx = Math.cos(ring.angle) * ring.radius;
    const dy = Math.sin(ring.angle) * ring.radius;
    ctx.fillStyle = '#d5f7ff';
    ctx.beginPath();
    ctx.arc(460 + dx, 240 + dy, 12, 0, Math.PI * 2);
    ctx.fill();
  });
  state.fruits.forEach((fruit) => {
    const r = RADII[fruit.ring];
    const x = 460 + Math.cos(fruit.angle) * r;
    const y = 240 + Math.sin(fruit.angle) * r;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(x - 2, y - 14, 4, 8);
  });
}
window.addEventListener('keydown', (event) => {
  if (event.key.startsWith('Arrow')) event.preventDefault();
  if (!state.running) return;
  if (event.key === 'ArrowUp' && !event.repeat) state.selected = Math.max(0, state.selected - 1);
  if (event.key === 'ArrowDown' && !event.repeat) state.selected = Math.min(2, state.selected + 1);
  if (event.key === 'ArrowLeft' && !event.repeat) rotate(-1);
  if (event.key === 'ArrowRight' && !event.repeat) rotate(1);
}, { passive: false });
window.addEventListener('blur', () => {});
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); buildLevel(0); state.running = true; });
buildLevel(0); render(); setInterval(() => { update(); render(); }, 1000 / 30);
