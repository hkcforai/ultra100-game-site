
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const intro = document.getElementById('intro');
const ending = document.getElementById('ending');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const endTitle = document.getElementById('endTitle');
const endText = document.getElementById('endText');
const levelValue = document.getElementById('levelValue');
const parcelValue = document.getElementById('parcelValue');
const airValue = document.getElementById('airValue');
const scoreValue = document.getElementById('scoreValue');
const toastEl = document.getElementById('toast');

function createInput() {
  const held = new Set();
  const pressed = new Set();
  const watched = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D',' ']);
  window.addEventListener('keydown', (event) => {
    if (watched.has(event.key)) event.preventDefault();
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (event.repeat) {
      held.add(key);
      return;
    }
    held.add(key);
    pressed.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    held.delete(key);
  });
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
  return {
    held,
    pressed,
    consume(...keys) {
      for (const key of keys) {
        if (pressed.has(key)) {
          pressed.delete(key);
          return true;
        }
      }
      return false;
    },
    clearPressed() {
      pressed.clear();
    },
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const input = createInput();
const levels = Array.from({ length: 8 }, (_, i) => ({ target: 3 + i % 3, hazards: 4 + i, air: 88 - i * 3, current: 60 + i * 10 }));
let state = createState();
let raf = 0;
let lastTime = 0;
let toastTimer = 0;

function createState() {
  return {
    running: false,
    levelIndex: 0,
    score: 0,
    delivered: 0,
    target: 3,
    air: 88,
    player: { x: 100, y: 310 },
    parcels: [],
    hazards: [],
    exit: { x: 1050, y: 310 },
    carrying: false,
  };
}

function beginGame() {
  state = createState();
  state.running = true;
  intro.classList.remove('show');
  ending.classList.remove('show');
  loadLevel(0);
  lastTime = 0;
  cancelAnimationFrame(raf);
  loop(0);
}

function loadLevel(index) {
  const spec = levels[index];
  state.levelIndex = index;
  state.target = spec.target;
  state.delivered = 0;
  state.air = spec.air;
  state.player = { x: 100, y: 310 };
  state.carrying = false;
  state.exit = { x: 1020, y: 140 + Math.random() * 340 };
  state.parcels = Array.from({ length: spec.target }, (_, i) => ({ x: 250 + i * 180 + Math.random() * 60, y: 100 + Math.random() * 400, taken: false }));
  state.hazards = Array.from({ length: spec.hazards }, () => ({ x: 260 + Math.random() * 700, y: 90 + Math.random() * 420, r: 22 + Math.random() * 12, phase: Math.random() * Math.PI * 2 }));
  flash(`第 ${index + 1} 关：捞回 ${spec.target} 份深礁包裹，再送到信标出口`);
  syncHud();
}

function flash(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  toastTimer = 2;
}

function syncHud() {
  levelValue.textContent = `${state.levelIndex + 1} / ${levels.length}`;
  parcelValue.textContent = `${state.delivered} / ${state.target}`;
  airValue.textContent = `${Math.floor(state.air)}%`;
  scoreValue.textContent = Math.floor(state.score);
}

function update(dt) {
  if (!state.running) return;
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toastEl.classList.remove('show');
  }
  const spec = levels[state.levelIndex];
  const dx = ((input.held.has('ArrowRight') || input.held.has('d')) ? 1 : 0) - ((input.held.has('ArrowLeft') || input.held.has('a')) ? 1 : 0);
  const dy = ((input.held.has('ArrowDown') || input.held.has('s')) ? 1 : 0) - ((input.held.has('ArrowUp') || input.held.has('w')) ? 1 : 0);
  state.player.x = clamp(state.player.x + (dx * 210 + Math.sin(state.player.y * 0.02) * spec.current * 0.04) * dt, 60, canvas.width - 60);
  state.player.y = clamp(state.player.y + dy * 210 * dt + Math.sin(state.player.x * 0.01 + state.levelIndex) * 20 * dt, 60, canvas.height - 60);
  state.air -= (3.6 + Math.abs(dx) + Math.abs(dy)) * dt;

  if (!state.carrying) {
    for (const parcel of state.parcels) {
      if (!parcel.taken && Math.hypot(state.player.x - parcel.x, state.player.y - parcel.y) < 36) {
        parcel.taken = true;
        state.carrying = true;
        flash('已拾取一份快递，送往信标');
        break;
      }
    }
  } else if (Math.hypot(state.player.x - state.exit.x, state.player.y - state.exit.y) < 46) {
    state.carrying = false;
    state.delivered += 1;
    state.score += 120;
    flash('成功投送到深礁信标');
  }

  for (const hazard of state.hazards) {
    hazard.phase += dt * 2;
    const hx = hazard.x + Math.sin(hazard.phase) * 28;
    const hy = hazard.y + Math.cos(hazard.phase * 1.2) * 22;
    if (Math.hypot(state.player.x - hx, state.player.y - hy) < hazard.r + 16) {
      loseGame('触碰毒刺群', `已送达 ${state.delivered} 份包裹，得分 ${Math.floor(state.score)}。`);
      return;
    }
  }

  if (state.air <= 0) {
    loseGame('氧气耗尽', `已送达 ${state.delivered} 份包裹后失去意识。`);
    return;
  }
  if (state.delivered >= state.target) {
    state.score += 260 + Math.floor(state.air) * 2;
    if (state.levelIndex === levels.length - 1) winGame();
    else loadLevel(state.levelIndex + 1);
    return;
  }

  syncHud();
  input.clearPressed();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#0f5175');
  grad.addColorStop(1, '#071320');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(150,240,255,${0.02 + i * 0.006})`;
    ctx.beginPath();
    ctx.moveTo(0, i * 28 + Math.sin(i + state.levelIndex) * 10);
    ctx.bezierCurveTo(280, i * 28 + 12, 820, i * 28 - 12, canvas.width, i * 28 + Math.cos(i) * 10);
    ctx.stroke();
  }

  state.parcels.forEach((parcel) => {
    if (parcel.taken) return;
    ctx.fillStyle = '#ffd97f';
    ctx.fillRect(parcel.x - 14, parcel.y - 14, 28, 28);
  });
  state.hazards.forEach((hazard) => {
    const hx = hazard.x + Math.sin(hazard.phase) * 28;
    const hy = hazard.y + Math.cos(hazard.phase * 1.2) * 22;
    ctx.fillStyle = '#cf75ff';
    ctx.beginPath();
    ctx.arc(hx, hy, hazard.r, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#9ef7ff';
  ctx.beginPath();
  ctx.arc(state.exit.x, state.exit.y, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(state.player.x, state.player.y);
  ctx.fillStyle = '#8fe4ff';
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  if (state.carrying) {
    ctx.fillStyle = '#ffd97f';
    ctx.fillRect(16, -8, 18, 18);
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '700 16px Segoe UI';
  ctx.fillText('方向键 / WASD 潜游，先捞包裹再送到右侧信标，避开毒刺群', 18, 28);
}

function loop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.033, (ts - lastTime) / 1000);
  lastTime = ts;
  update(dt);
  draw();
  if (state.running) raf = requestAnimationFrame(loop);
}

function loseGame(title, text) {
  state.running = false;
  endTitle.textContent = title;
  endText.textContent = text;
  ending.classList.add('show');
}

function winGame() {
  state.running = false;
  endTitle.textContent = '深礁航线清空';
  endText.textContent = `8 关全部送达，最终得分 ${Math.floor(state.score)}。`;
  ending.classList.add('show');
}

startBtn.addEventListener('click', beginGame);
restartBtn.addEventListener('click', beginGame);
draw();
