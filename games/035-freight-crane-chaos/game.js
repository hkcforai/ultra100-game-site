const canvas = document.getElementById('dockCanvas');
const ctx = canvas.getContext('2d');
const intro = document.getElementById('intro');
const result = document.getElementById('result');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const resultTitle = document.getElementById('resultTitle');
const resultText = document.getElementById('resultText');
const levelValue = document.getElementById('levelValue');
const cargoValue = document.getElementById('cargoValue');
const scoreValue = document.getElementById('scoreValue');
const windValue = document.getElementById('windValue');
const banner = document.getElementById('banner');

const keys = new Set();
let state = null;
let raf = 0;
let lastTime = 0;
let bannerTime = 0;

const levels = [
  { wind: 18, crates: [['A', 180, '#dd8c55'], ['B', 450, '#5a9bd6']], targets: [{ label: 'A', x: 850 }, { label: 'B', x: 1030 }], obstacles: [] },
  { wind: 22, crates: [['A', 170, '#dd8c55'], ['B', 330, '#66b37a'], ['C', 520, '#5a9bd6']], targets: [{ label: 'B', x: 810 }, { label: 'A', x: 930 }, { label: 'C', x: 1050 }], obstacles: [{ x: 640, y: 430, w: 90, h: 28 }] },
  { wind: 32, crates: [['A', 150, '#dd8c55'], ['B', 290, '#5a9bd6'], ['C', 460, '#7d6be0']], targets: [{ label: 'C', x: 790 }, { label: 'B', x: 940 }, { label: 'A', x: 1080 }], obstacles: [{ x: 642, y: 388, w: 22, h: 120 }] },
  { wind: 42, crates: [['A', 150, '#f06b6b'], ['B', 265, '#66b37a'], ['C', 380, '#e3c14d'], ['D', 495, '#5a9bd6']], targets: [{ label: 'D', x: 760 }, { label: 'C', x: 870 }, { label: 'B', x: 980 }, { label: 'A', x: 1090 }], obstacles: [{ x: 620, y: 440, w: 130, h: 20 }, { x: 690, y: 360, w: 24, h: 120 }] },
  { wind: 48, crates: [['A', 120, '#dd8c55'], ['B', 230, '#66b37a'], ['C', 340, '#7d6be0'], ['D', 470, '#5a9bd6']], targets: [{ label: 'B', x: 760 }, { label: 'D', x: 860 }, { label: 'A', x: 960 }, { label: 'C', x: 1060 }], obstacles: [{ x: 610, y: 430, w: 110, h: 24 }, { x: 740, y: 390, w: 110, h: 24 }] },
  { wind: 56, crates: [['A', 110, '#dd8c55'], ['B', 205, '#66b37a'], ['C', 300, '#e3c14d'], ['D', 395, '#7d6be0'], ['E', 490, '#5a9bd6']], targets: [{ label: 'E', x: 730 }, { label: 'C', x: 820 }, { label: 'A', x: 910 }, { label: 'D', x: 1000 }, { label: 'B', x: 1090 }], obstacles: [{ x: 626, y: 446, w: 170, h: 18 }, { x: 730, y: 332, w: 20, h: 130 }] },
  { wind: 64, crates: [['A', 95, '#dd8c55'], ['B', 180, '#66b37a'], ['C', 265, '#e3c14d'], ['D', 350, '#7d6be0'], ['E', 435, '#5a9bd6']], targets: [{ label: 'C', x: 720 }, { label: 'E', x: 810 }, { label: 'A', x: 900 }, { label: 'D', x: 990 }, { label: 'B', x: 1080 }], obstacles: [{ x: 585, y: 454, w: 150, h: 20 }, { x: 760, y: 398, w: 110, h: 20 }, { x: 678, y: 335, w: 20, h: 135 }] },
  { wind: 72, crates: [['A', 95, '#dd8c55'], ['B', 170, '#66b37a'], ['C', 245, '#e3c14d'], ['D', 320, '#7d6be0'], ['E', 395, '#5a9bd6'], ['F', 470, '#f06b6b']], targets: [{ label: 'F', x: 700 }, { label: 'D', x: 780 }, { label: 'B', x: 860 }, { label: 'E', x: 940 }, { label: 'A', x: 1020 }, { label: 'C', x: 1100 }], obstacles: [{ x: 590, y: 460, w: 170, h: 18 }, { x: 752, y: 408, w: 120, h: 18 }, { x: 900, y: 356, w: 120, h: 18 }, { x: 684, y: 330, w: 18, h: 130 }] },
];

function createState() {
  return {
    running: false,
    levelIndex: 0,
    score: 0,
    crane: { x: 240, hookY: 90, speed: 260, hoistSpeed: 220, carrying: null, grabLock: 0 },
    windPhase: 0,
    crates: [],
    targets: [],
    obstacles: [],
    settled: 0,
  };
}

function cloneLevel(index) {
  const raw = levels[index];
  return {
    crates: raw.crates.map(([label, x, color]) => ({ label, x, y: 530, vy: 0, color, width: 66, height: 46, attached: false, delivered: false, sway: 0 })),
    targets: raw.targets.map((target, i) => ({ ...target, y: 516, width: 76, height: 62, fill: false, slot: i })),
    obstacles: raw.obstacles.map((obs) => ({ ...obs })),
    wind: raw.wind,
  };
}

function startGame() {
  state = createState();
  state.running = true;
  intro.classList.remove('live');
  result.classList.remove('live');
  loadLevel(0);
  cancelAnimationFrame(raf);
  lastTime = 0;
  loop(0);
}

function loadLevel(index) {
  const level = cloneLevel(index);
  state.levelIndex = index;
  state.crates = level.crates;
  state.targets = level.targets;
  state.obstacles = level.obstacles;
  state.wind = level.wind;
  state.settled = 0;
  state.crane.x = 240;
  state.crane.hookY = 90;
  state.crane.carrying = null;
  notify(`第 ${index + 1} 关：按目标字样精准落箱`);
  syncHud();
}

function notify(text) {
  banner.textContent = text;
  banner.classList.add('show');
  bannerTime = 2.2;
}

function syncHud() {
  levelValue.textContent = `${state.levelIndex + 1} / ${levels.length}`;
  cargoValue.textContent = state.crates.filter((c) => !c.delivered).length;
  scoreValue.textContent = Math.floor(state.score);
  windValue.textContent = `${state.wind} kt`;
}

function update(dt) {
  if (!state.running) return;
  if (bannerTime > 0) {
    bannerTime -= dt;
    if (bannerTime <= 0) banner.classList.remove('show');
  }

  const xAxis = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
  const yAxis = (keys.has('ArrowDown') || keys.has('s') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('w') ? 1 : 0);
  const crane = state.crane;
  crane.x = clamp(crane.x + xAxis * crane.speed * dt, 80, canvas.width - 80);
  crane.hookY = clamp(crane.hookY + yAxis * crane.hoistSpeed * dt, 80, 520);
  crane.grabLock = Math.max(0, crane.grabLock - dt);
  state.windPhase += dt * 1.4;
  const windForce = Math.sin(state.windPhase) * state.wind;

  for (const crate of state.crates) {
    if (crate.delivered) continue;
    if (crate.attached) {
      crate.sway += dt * 2.8;
      crate.x += (crane.x + Math.sin(crate.sway) * windForce * 0.22 - crate.x) * Math.min(1, dt * 7.5);
      crate.y += (crane.hookY + 58 - crate.y) * Math.min(1, dt * 7.5);
      crate.vy = 0;
    } else {
      crate.vy += 420 * dt;
      crate.x += windForce * 0.08 * dt * 60;
      crate.y += crate.vy * dt;
      if (crate.y > 530) {
        if (crate.vy > 165) {
          failLevel(`货箱 ${crate.label} 落地过猛`, '重置本关作业。');
          return;
        }
        crate.y = 530;
        crate.vy = 0;
      }
    }

    for (const obs of state.obstacles) {
      if (crate.x + crate.width / 2 > obs.x && crate.x - crate.width / 2 < obs.x + obs.w && crate.y + crate.height / 2 > obs.y && crate.y - crate.height / 2 < obs.y + obs.h) {
        failLevel(`货箱 ${crate.label} 撞上障碍`, '吊运路径失误。');
        return;
      }
    }

    for (const target of state.targets) {
      const inside = Math.abs(crate.x - target.x) < target.width / 2 - 6 && crate.y > target.y - 12 && crate.y < target.y + 18;
      if (!crate.attached && !crate.delivered && inside) {
        if (target.label === crate.label && !target.fill) {
          target.fill = true;
          crate.delivered = true;
          state.score += 140;
          state.settled += 1;
          notify(`货箱 ${crate.label} 已入位`);
          syncHud();
        } else if (target.label !== crate.label) {
          failLevel(`货箱 ${crate.label} 放错码位`, '目标字母不匹配。');
          return;
        }
      }
    }
  }

  if (state.settled === state.targets.length) {
    state.score += 180 + Math.max(0, 120 - state.levelIndex * 12);
    if (state.levelIndex === levels.length - 1) {
      finishGame();
    } else {
      loadLevel(state.levelIndex + 1);
    }
  }

  syncHud();
}

function toggleGrab() {
  if (!state.running || state.crane.grabLock > 0) return;
  state.crane.grabLock = 0.2;
  const crane = state.crane;
  if (crane.carrying) {
    crane.carrying.attached = false;
    crane.carrying = null;
    return;
  }
  for (const crate of state.crates) {
    if (crate.delivered || crate.attached) continue;
    if (Math.abs(crate.x - crane.x) < crate.width / 2 && Math.abs(crate.y - (crane.hookY + 58)) < 26) {
      crane.carrying = crate;
      crate.attached = true;
      crate.sway = 0;
      notify(`吊起货箱 ${crate.label}`);
      break;
    }
  }
}

function failLevel(title, text) {
  resultTitle.textContent = title;
  resultText.textContent = `${text} 当前绩效 ${Math.floor(state.score)}。`;
  state.running = false;
  result.classList.add('live');
}

function finishGame() {
  resultTitle.textContent = '货场全清';
  resultText.textContent = `8 关全部完成，最终绩效 ${Math.floor(state.score)}。`;
  state.running = false;
  result.classList.add('live');
}

function draw() {
  if (!state) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const sky = ctx.createLinearGradient(0, 0, 0, 250);
  sky.addColorStop(0, '#cae7f7');
  sky.addColorStop(1, '#8ab0c8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, 260);
  ctx.fillStyle = '#7aa0b7';
  for (let i = 0; i < 6; i++) ctx.fillRect(60 + i * 190, 120 - i % 2 * 12, 110, 140);

  ctx.fillStyle = '#526470';
  ctx.fillRect(0, 260, canvas.width, 180);
  ctx.fillStyle = '#3e4d57';
  ctx.fillRect(0, 440, canvas.width, 170);
  ctx.fillStyle = '#f1cb52';
  for (let x = 0; x < canvas.width; x += 84) ctx.fillRect(x, 540, 46, 10);

  ctx.strokeStyle = '#1e2a31';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(50, 46);
  ctx.lineTo(canvas.width - 50, 46);
  ctx.stroke();
  ctx.fillStyle = '#f0b132';
  ctx.fillRect(state.crane.x - 34, 26, 68, 38);
  ctx.strokeStyle = '#19252e';
  ctx.beginPath();
  ctx.moveTo(state.crane.x, 64);
  ctx.lineTo(state.crane.x, state.crane.hookY);
  ctx.stroke();
  ctx.fillStyle = '#e3ecf4';
  ctx.fillRect(state.crane.x - 12, state.crane.hookY - 4, 24, 8);
  ctx.fillStyle = '#1a2328';
  ctx.fillRect(state.crane.x - 3, state.crane.hookY, 6, 58);
  ctx.beginPath();
  ctx.arc(state.crane.x, state.crane.hookY + 58, 10, 0, Math.PI * 2);
  ctx.fill();

  for (const target of state.targets) {
    ctx.fillStyle = target.fill ? '#87d39b' : '#243542';
    ctx.fillRect(target.x - target.width / 2, target.y - target.height / 2, target.width, target.height);
    ctx.strokeStyle = '#9fd9ff';
    ctx.strokeRect(target.x - target.width / 2, target.y - target.height / 2, target.width, target.height);
    ctx.fillStyle = '#f7fbff';
    ctx.font = '700 24px Segoe UI';
    ctx.fillText(target.label, target.x - 8, target.y + 8);
  }

  for (const obs of state.obstacles) {
    ctx.fillStyle = '#8b4e3c';
    ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(obs.x, obs.y, obs.w, 6);
  }

  for (const crate of state.crates) {
    if (crate.delivered) continue;
    ctx.fillStyle = crate.color;
    ctx.fillRect(crate.x - crate.width / 2, crate.y - crate.height / 2, crate.width, crate.height);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.strokeRect(crate.x - crate.width / 2, crate.y - crate.height / 2, crate.width, crate.height);
    ctx.fillStyle = '#14212a';
    ctx.font = '700 26px Segoe UI';
    ctx.fillText(crate.label, crate.x - 9, crate.y + 8);
    if (crate.attached) {
      ctx.strokeStyle = '#1a2328';
      ctx.beginPath();
      ctx.moveTo(state.crane.x, state.crane.hookY + 58);
      ctx.lineTo(crate.x, crate.y - 20);
      ctx.stroke();
    }
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px Segoe UI';
  ctx.fillText('按空格挂取/放下货箱', 20, 26);
}

function loop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.033, (ts - lastTime) / 1000);
  lastTime = ts;
  update(dt);
  draw();
  if (state.running) raf = requestAnimationFrame(loop);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

window.addEventListener('keydown', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
  if (["w", "a", "s", "d", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) keys.add(key);
  if (event.code === 'Space') toggleGrab();
});
window.addEventListener('keyup', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
});
window.addEventListener('blur', () => keys.clear());

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

state = createState();
draw();Btn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

state = createState();
draw();