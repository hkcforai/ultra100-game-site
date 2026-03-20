const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const levelLabel = document.getElementById('levelLabel');
const doneLabel = document.getElementById('doneLabel');
const mistakeLabel = document.getElementById('mistakeLabel');
const overlay = document.getElementById('overlay');

const COLORS = ['#9ed0ff', '#ffd58b', '#ff9da5'];
const LEVELS = Array.from({ length: 8 }, (_, i) => ({ target: 5 + i, spawn: 95 - i * 7, speed: 1.8 + i * 0.22, tolerance: 2 }));
const state = { running: false, levelIndex: 0, topSwitch: 0, bottomSwitch: 1, trams: [], timer: 0, done: 0, mistakes: 0 };

function updateHud() {
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  doneLabel.textContent = `${state.done} / ${LEVELS[state.levelIndex].target}`;
  mistakeLabel.textContent = `${state.mistakes}`;
}

function buildLevel(index) {
  state.levelIndex = index;
  state.topSwitch = 0;
  state.bottomSwitch = 1;
  state.trams = [];
  state.timer = 40;
  state.done = 0;
  state.mistakes = 0;
  updateHud();
}

function spawnTram() {
  const colorIndex = Math.floor(Math.random() * COLORS.length);
  state.trams.push({ x: -80, y: 170, colorIndex, track: 0, speed: LEVELS[state.levelIndex].speed });
}

function finish(success, message) {
  state.running = false;
  const last = state.levelIndex === LEVELS.length - 1;
  overlay.innerHTML = `<div>${message}<br /><button>${success && !last ? '进入下一时段' : '重新调度'}</button></div>`;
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
  state.timer -= 1;
  if (state.timer <= 0) {
    spawnTram();
    state.timer = Math.max(26, level.spawn);
  }
  state.trams = state.trams.filter((tram) => {
    tram.x += tram.speed;
    if (tram.x > 250 && tram.x < 360) tram.track = state.topSwitch;
    if (tram.x > 470 && tram.x < 600) tram.track = state.bottomSwitch === 0 ? tram.track : 2;
    tram.y = [170, 280, 390][tram.track];
    if (tram.x > 840) {
      if (tram.track === tram.colorIndex) state.done += 1;
      else state.mistakes += 1;
      updateHud();
      return false;
    }
    return true;
  });
  if (state.mistakes > level.tolerance) finish(false, '误送班次过多，雾都路网堵住了。');
  if (state.done >= level.target) finish(true, state.levelIndex === LEVELS.length - 1 ? '今日全部电车都被安全送达。' : '本时段调度顺利完成。');
}

function renderSwitch(x, y, down) {
  ctx.strokeStyle = '#2d333a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 110, y + (down ? 110 : 0));
  ctx.stroke();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#85909b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f3f5f6';
  ctx.font = '18px sans-serif';
  ctx.fillText('Z 切上道岔，X 切下道岔，把电车送进同色终点。', 24, 30);
  [170, 280, 390].forEach((y, i) => {
    ctx.strokeStyle = '#dadddf';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(80, y);
    ctx.lineTo(830, y);
    ctx.stroke();
    ctx.fillStyle = COLORS[i];
    ctx.fillRect(840, y - 36, 44, 72);
  });
  renderSwitch(250, 170, state.topSwitch === 1);
  renderSwitch(470, state.topSwitch === 0 ? 170 : 280, state.bottomSwitch === 1);
  ctx.fillStyle = '#1f252b';
  ctx.fillRect(236, state.topSwitch === 1 ? 244 : 134, 28, 28);
  ctx.fillRect(456, state.bottomSwitch === 1 ? 354 : 244, 28, 28);
  state.trams.forEach((tram) => {
    ctx.fillStyle = COLORS[tram.colorIndex];
    ctx.fillRect(tram.x - 28, tram.y - 20, 56, 40);
    ctx.fillStyle = '#2e353c';
    ctx.fillRect(tram.x - 18, tram.y - 10, 36, 20);
  });
}

window.addEventListener('keydown', (event) => {
  if (['z', 'Z', 'x', 'X'].includes(event.key)) event.preventDefault();
  if (!state.running || event.repeat) return;
  if (event.key === 'z' || event.key === 'Z') state.topSwitch = state.topSwitch === 0 ? 1 : 0;
  if (event.key === 'x' || event.key === 'X') state.bottomSwitch = state.bottomSwitch === 0 ? 1 : 0;
}, { passive: false });
window.addEventListener('blur', () => {});
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); buildLevel(0); state.running = true; });
buildLevel(0); render(); setInterval(() => { update(); render(); }, 1000 / 30);
