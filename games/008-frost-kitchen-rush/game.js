const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');

const stations = [
  { name: '解冻仓', color: '#93d7f2', x: 170 },
  { name: '切配台', color: '#b8e6f7', x: 410 },
  { name: '热锅线', color: '#ffb36b', x: 660 },
  { name: '装盘口', color: '#d7f2ff', x: 910 },
];
const steps = ['thaw', 'prep', 'cook', 'plate'];
const stepLabel = { thaw: '解冻', prep: '切配', cook: '热锅', plate: '装盘' };
const keys = new Set();
let stationIndex = 0;
let level = 1;
let running = false;
let state;
let moveLock = 0;

function createOrder(id) {
  return {
    id,
    name: ['鳕鱼卷', '雪花丸', '冰原面', '极夜汤', '白霜拼盘'][id % 5],
    progress: 0,
    timer: 18 - Math.min(8, level),
    pulse: Math.random() * Math.PI,
  };
}

function resetRun() {
  level = 1;
  stationIndex = 0;
  state = {
    queue: Array.from({ length: 3 }, (_, i) => createOrder(i + 1)),
    active: null,
    nextId: 4,
    completed: 0,
    target: 4,
    combo: 0,
    action: 0,
    chill: 100,
  };
}

function startGame() {
  resetRun();
  running = true;
  overlay.classList.add('hidden');
}

function openOverlay(title, text, btn = '重新开始') {
  overlay.classList.remove('hidden');
  overlay.querySelector('h1').textContent = title;
  overlay.querySelector('p').innerHTML = text;
  startBtn.textContent = btn;
}

function ensureActive() {
  if (!state.active && state.queue.length) state.active = state.queue.shift();
}

function doAction() {
  if (!running) return;
  ensureActive();
  if (!state.active) return;
  const expected = steps[state.active.progress];
  const stationStep = steps[stationIndex];
  state.action = 0.55;
  if (expected === stationStep) {
    state.active.progress += 1;
    state.combo += 1;
    state.chill = Math.min(100, state.chill + 4);
    if (state.active.progress >= steps.length) {
      state.completed += 1;
      state.chill = Math.min(100, state.chill + 10);
      state.queue.push(createOrder(state.nextId++));
      state.active = null;
      ensureActive();
      if (state.completed >= state.target) {
        if (level >= 8) {
          running = false;
          openOverlay('冷链满分出餐', '8 关订单链全部完成。你把冷库厨房跑成了高速装配线。', '再做一轮');
          return;
        }
        level += 1;
        state.target = 3 + level;
        state.completed = 0;
        state.combo = 0;
        state.chill = Math.max(65, state.chill);
        state.queue = Array.from({ length: 3 }, (_, i) => createOrder(state.nextId++ + i));
        state.active = null;
        ensureActive();
      }
    }
  } else {
    state.combo = 0;
    state.chill -= 12;
    if (state.active.progress > 0) state.active.progress -= 1;
  }
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "a", "d", " "].includes(key) || event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.preventDefault();
  if (!event.repeat && key === ' ' && !running) startGame();
  keys.add(key === 'arrowleft' ? 'arrowleft' : key === 'arrowright' ? 'arrowright' : key);
  if (!event.repeat && key === ' ') doAction();
});
document.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key === 'arrowleft' ? 'arrowleft' : key === 'arrowright' ? 'arrowright' : key);
});
startBtn.addEventListener('click', startGame);

function update(dt) {
  if (!state) resetRun();
  state.action = Math.max(0, state.action - dt * 1.8);
  if (!running) return;
  moveLock -= dt;
  if (moveLock <= 0) {
    if (keys.has('arrowleft') || keys.has('a')) {
      stationIndex = Math.max(0, stationIndex - 1);
      moveLock = 0.16;
    } else if (keys.has('arrowright') || keys.has('d')) {
      stationIndex = Math.min(stations.length - 1, stationIndex + 1);
      moveLock = 0.16;
    }
  }

  ensureActive();
  if (state.active) {
    state.active.timer -= dt;
    state.active.pulse += dt * 4;
    if (state.active.timer <= 0) {
      state.combo = 0;
      state.chill -= 18;
      state.active.progress = Math.max(0, state.active.progress - 1);
      state.active.timer = 12 - Math.min(5, level * 0.4);
    }
  }
  state.queue.forEach((order) => { order.timer -= dt * 0.35; order.pulse += dt * 3; });
  state.chill -= dt * (2.2 + level * 0.22);

  if (state.chill <= 0) {
    running = false;
    openOverlay('冷库失控', `温控掉线，厨房在第 <strong>${level}</strong> 关崩盘。保持正确工序，别让订单堆积。`, '重新排班');
  }
}

function drawStation(station, index) {
  const y = 390;
  const selected = index === stationIndex;
  ctx.fillStyle = station.color;
  ctx.fillRect(station.x - 90, y - 70, 180, 130);
  ctx.strokeStyle = selected ? '#163b52' : '#7ea5b8';
  ctx.lineWidth = selected ? 6 : 3;
  ctx.strokeRect(station.x - 90, y - 70, 180, 130);
  ctx.fillStyle = '#1e4258';
  ctx.font = '700 24px Segoe UI';
  ctx.fillText(station.name, station.x - 56, y - 25);
  ctx.font = '600 18px Segoe UI';
  ctx.fillText(stepLabel[steps[index]], station.x - 26, y + 10);
  if (selected) {
    ctx.strokeStyle = '#163b52';
    ctx.beginPath();
    ctx.moveTo(station.x, y - 106);
    ctx.lineTo(station.x - 16, y - 84);
    ctx.lineTo(station.x + 16, y - 84);
    ctx.closePath();
    ctx.stroke();
  }
}

function drawOrder(order, x, y, active = false) {
  ctx.fillStyle = active ? '#f6fdff' : '#e4f3fa';
  ctx.fillRect(x, y, 220, 110);
  ctx.strokeStyle = active ? '#4ba2cf' : '#91bad0';
  ctx.lineWidth = active ? 4 : 2;
  ctx.strokeRect(x, y, 220, 110);
  ctx.fillStyle = '#204257';
  ctx.font = '700 22px Segoe UI';
  ctx.fillText(order.name, x + 16, y + 30);
  ctx.font = '600 16px Segoe UI';
  ctx.fillText(`剩余 ${order.timer.toFixed(1)}s`, x + 16, y + 56);
  steps.forEach((step, idx) => {
    ctx.fillStyle = idx < order.progress ? '#58c07d' : idx === order.progress ? '#ffb36b' : '#c0d6e0';
    ctx.fillRect(x + 16 + idx * 48, y + 72, 36, 18);
  });
}

function draw() {
  ctx.fillStyle = '#eef9ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#dbf0f9';
  ctx.fillRect(0, 0, canvas.width, 120);
  ctx.fillStyle = '#b6d7e7';
  ctx.fillRect(0, 520, canvas.width, 120);

  ctx.fillStyle = '#1f3b4c';
  ctx.font = '700 26px Segoe UI';
  ctx.fillText(`第 ${level} 关`, 30, 46);
  ctx.fillText(`完成 ${state?.completed ?? 0}/${state?.target ?? 0}`, 150, 46);
  ctx.fillText(`连击 ${state?.combo ?? 0}`, 330, 46);

  ctx.fillStyle = '#7fb2c9';
  ctx.fillRect(30, 72, 300, 18);
  ctx.fillStyle = '#4ba2cf';
  ctx.fillRect(30, 72, 300 * ((state?.chill ?? 0) / 100), 18);
  ctx.strokeStyle = '#24506b';
  ctx.strokeRect(30, 72, 300, 18);

  stations.forEach(drawStation);

  ctx.fillStyle = '#3b6a84';
  ctx.beginPath();
  ctx.arc(stations[stationIndex].x, 258 + Math.sin(performance.now() * 0.01) * 3 - state.action * 14, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(stations[stationIndex].x - 18, 280, 36, 62);

  if (state?.active) drawOrder(state.active, 420, 140, true);
  state?.queue?.slice(0, 2).forEach((order, i) => drawOrder(order, 680 + i * 10, 160 + i * 126, false));

  ctx.fillStyle = '#1f3b4c';
  ctx.font = '700 18px Segoe UI';
  ctx.fillText('当前订单', 420, 130);
  ctx.fillText('排队订单', 680, 130);
  ctx.fillText('按空格执行工序', 830, 52);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
resetRun();
openOverlay('冷库厨房连锁冲刺', '左右移动站位，空格处理当前工序。每份订单都必须严格按 解冻 → 切配 → 热锅 → 装盘 完成。', '开始游戏');
requestAnimationFrame(loop);
