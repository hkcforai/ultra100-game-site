const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const intro = document.getElementById('intro');
const startBtn = document.getElementById('startBtn');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');
const modalBtn = document.getElementById('modalBtn');

const palette = {
  cyan: '#76fff2',
  mint: '#80ffb0',
  amber: '#ffd36b',
  magenta: '#ff7df4',
  red: '#ff6a8d',
  hud: '#0a2430',
  line: 'rgba(118,255,242,0.26)'
};

const levels = [
  { ants: [[260, 520], [600, 540], [940, 500]], sats: [{ x: 240, y: 170, angle: 88, width: 26 }, { x: 610, y: 140, angle: 89, width: 24 }, { x: 930, y: 190, angle: 84, width: 25 }], hold: 4 },
  { ants: [[220, 530], [470, 500], [770, 540], [1030, 510]], sats: [{ x: 180, y: 180, angle: 95, width: 20 }, { x: 430, y: 140, angle: 84, width: 24 }, { x: 800, y: 160, angle: 94, width: 22 }, { x: 1060, y: 210, angle: 82, width: 24 }], hold: 4 },
  { ants: [[200, 550], [430, 500], [700, 540], [980, 520]], sats: [{ x: 150, y: 130, angle: 102, width: 18 }, { x: 480, y: 170, angle: 74, width: 18 }, { x: 670, y: 130, angle: 101, width: 18 }, { x: 1050, y: 160, angle: 80, width: 18 }], hold: 4.2 },
  { ants: [[170, 560], [370, 510], [610, 560], [850, 520], [1060, 560]], sats: [{ x: 140, y: 150, angle: 96, width: 17 }, { x: 330, y: 190, angle: 77, width: 19 }, { x: 620, y: 150, angle: 92, width: 18 }, { x: 820, y: 190, angle: 82, width: 18 }, { x: 1080, y: 160, angle: 94, width: 18 }], hold: 4.3 },
  { ants: [[180, 560], [410, 520], [630, 550], [870, 510], [1080, 550]], sats: [{ x: 140, y: 110, angle: 105, width: 15 }, { x: 440, y: 150, angle: 82, width: 16 }, { x: 590, y: 120, angle: 101, width: 16 }, { x: 910, y: 160, angle: 74, width: 15 }, { x: 1120, y: 130, angle: 99, width: 16 }], hold: 4.5 },
  { ants: [[160, 560], [340, 520], [550, 560], [780, 510], [980, 560], [1100, 510]], sats: [{ x: 110, y: 150, angle: 94, width: 14 }, { x: 340, y: 140, angle: 88, width: 14 }, { x: 530, y: 170, angle: 72, width: 15 }, { x: 760, y: 130, angle: 100, width: 14 }, { x: 980, y: 160, angle: 84, width: 14 }, { x: 1120, y: 150, angle: 92, width: 14 }], hold: 4.7 },
  { ants: [[150, 560], [320, 500], [500, 560], [680, 510], [870, 560], [1050, 520]], sats: [{ x: 130, y: 120, angle: 103, width: 12 }, { x: 290, y: 160, angle: 79, width: 12 }, { x: 540, y: 120, angle: 96, width: 12 }, { x: 660, y: 170, angle: 74, width: 13 }, { x: 910, y: 130, angle: 98, width: 12 }, { x: 1070, y: 160, angle: 86, width: 12 }], hold: 5 },
  { ants: [[120, 560], [290, 510], [460, 560], [630, 510], [810, 560], [990, 520], [1120, 560]], sats: [{ x: 100, y: 130, angle: 100, width: 11 }, { x: 250, y: 180, angle: 72, width: 11 }, { x: 490, y: 120, angle: 102, width: 11 }, { x: 600, y: 180, angle: 76, width: 11 }, { x: 850, y: 125, angle: 98, width: 11 }, { x: 970, y: 175, angle: 80, width: 11 }, { x: 1135, y: 140, angle: 90, width: 11 }], hold: 5.2 }
];

const state = {
  running: false,
  level: 0,
  antennas: [],
  sats: [],
  selected: 0,
  stability: 0,
  timer: 30,
  waitAction: null,
  last: 0,
  keys: new Set()
};

function loadLevel(index) {
  state.level = index;
  const data = levels[index];
  state.antennas = data.ants.map((a, i) => ({ x: a[0], y: a[1], angle: 90, power: 0.78, color: [palette.cyan, palette.mint, palette.amber, palette.magenta, palette.red][i % 5] }));
  state.sats = data.sats.map((sat, i) => ({ ...sat, color: state.antennas[i].color }));
  state.selected = 0;
  state.stability = 0;
  state.timer = 34 - index * 1.2;
  render();
}

function start() {
  intro.classList.add('hidden');
  loadLevel(0);
  modal.classList.add('hidden');
  state.last = performance.now();
  state.running = true;
  requestAnimationFrame(loop);
}

startBtn.addEventListener('click', start);

modalBtn.addEventListener('click', () => {
  const action = state.waitAction;
  state.waitAction = null;
  if (action) action();
});

function beamEnd(antenna) {
  return {
    x: antenna.x + Math.cos((antenna.angle - 90) * Math.PI / 180) * 420 * antenna.power,
    y: antenna.y + Math.sin((antenna.angle - 90) * Math.PI / 180) * 420 * antenna.power
  };
}

function isLocked(antenna, sat) {
  const dx = sat.x - antenna.x;
  const dy = sat.y - antenna.y;
  const targetAngle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
  const diff = Math.abs((((antenna.angle - targetAngle) % 360) + 540) % 360 - 180);
  const distance = Math.hypot(dx, dy);
  const maxDist = 420 * antenna.power;
  return diff <= sat.width && Math.abs(distance - maxDist) < 110 + antenna.power * 40;
}

function allLocked() {
  return state.antennas.every((ant, i) => isLocked(ant, state.sats[i]));
}

function fail(reason) {
  state.running = false;
  modalTitle.textContent = '链路断开';
  modalText.textContent = reason;
  modalBtn.textContent = '重开本关';
  modal.classList.remove('hidden');
  state.waitAction = () => {
    loadLevel(state.level);
    modal.classList.add('hidden');
    state.last = performance.now();
    state.running = true;
    requestAnimationFrame(loop);
  };
}

function win() {
  state.running = false;
  modal.classList.remove('hidden');
  if (state.level === levels.length - 1) {
    modalTitle.textContent = '全阵列恢复';
    modalText.textContent = '8 组天线全部校准完毕，轨道通讯恢复。';
    modalBtn.textContent = '重新部署';
    state.waitAction = start;
  } else {
    modalTitle.textContent = '校准完成';
    modalText.textContent = `第 ${state.level + 1} 关信号已稳定锁定。`;
    modalBtn.textContent = '下一关';
    state.waitAction = () => {
      loadLevel(state.level + 1);
      modal.classList.add('hidden');
      state.last = performance.now();
      state.running = true;
      requestAnimationFrame(loop);
    };
  }
}

function update(dt) {
  const ant = state.antennas[state.selected];
  if (state.keys.has('KeyA')) ant.angle -= 90 * dt;
  if (state.keys.has('KeyD')) ant.angle += 90 * dt;
  if (state.keys.has('ArrowUp')) ant.power = Math.min(1.05, ant.power + 0.35 * dt);
  if (state.keys.has('ArrowDown')) ant.power = Math.max(0.38, ant.power - 0.35 * dt);

  state.sats.forEach((sat, index) => {
    sat.angle += (index % 2 === 0 ? 1 : -1) * (0.9 + state.level * 0.08) * dt;
    sat.x += Math.sin(sat.angle * Math.PI / 180) * (12 + index * 2) * dt;
    sat.y += Math.cos(sat.angle * Math.PI / 180) * 9 * dt;
  });

  state.timer -= dt;
  if (state.timer <= 0) {
    fail('风暴窗口关闭，剩余卫星未完成同步。');
    return;
  }

  if (allLocked()) {
    state.stability += dt;
    if (state.stability >= levels[state.level].hold) {
      win();
      return;
    }
  } else {
    state.stability = Math.max(0, state.stability - dt * 0.9);
  }
}

function drawGrid() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#021019';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(118,255,242,0.06)';
  ctx.lineWidth = 1;
  for (let x = 40; x < canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 40; y < canvas.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
}

function drawAntenna(ant, selected) {
  ctx.save();
  ctx.translate(ant.x, ant.y);
  ctx.fillStyle = '#15303e';
  ctx.fillRect(-10, -38, 20, 76);
  ctx.fillStyle = selected ? '#d8ffff' : '#5dd4c9';
  ctx.beginPath(); ctx.arc(0, -44, selected ? 18 : 12, 0, Math.PI * 2); ctx.fill();
  ctx.rotate((ant.angle - 90) * Math.PI / 180);
  ctx.strokeStyle = ant.color;
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, -140 * ant.power); ctx.stroke();
  ctx.restore();

  const end = beamEnd(ant);
  ctx.strokeStyle = ant.color;
  ctx.lineWidth = selected ? 4 : 2;
  ctx.shadowBlur = 18;
  ctx.shadowColor = ant.color;
  ctx.beginPath();
  ctx.moveTo(ant.x, ant.y - 44);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawSat(sat, locked) {
  ctx.save();
  ctx.translate(sat.x, sat.y);
  ctx.strokeStyle = sat.color;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.stroke();
  if (locked) {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function render() {
  drawGrid();

  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(70, 590); ctx.lineTo(1130, 590);
  ctx.stroke();

  state.antennas.forEach((ant, i) => drawAntenna(ant, i === state.selected));
  state.sats.forEach((sat, i) => drawSat(sat, isLocked(state.antennas[i], sat)));

  ctx.fillStyle = '#c8ffff';
  ctx.font = '700 24px Segoe UI';
  ctx.fillText(`关卡 ${state.level + 1}/8`, 30, 42);
  ctx.fillText(`稳定进度 ${state.stability.toFixed(1)} / ${levels[state.level].hold.toFixed(1)}s`, 190, 42);
  ctx.fillText(`窗口剩余 ${Math.ceil(state.timer)}s`, 520, 42);
  const ant = state.antennas[state.selected];
  ctx.fillText(`选中天线 ${state.selected + 1}`, 770, 42);
  ctx.fillText(`功率 ${Math.round(ant.power * 100)}%`, 980, 42);

  ctx.fillStyle = '#7fb8c1';
  ctx.font = '600 16px Segoe UI';
  ctx.fillText('A/D 旋转当前天线，↑/↓ 微调功率，←/→ 切换天线', 30, 68);
}

function loop(time) {
  if (!state.running) return;
  const dt = Math.min(0.033, (time - state.last) / 1000 || 0.016);
  state.last = time;
  update(dt);
  render();
  if (state.running) requestAnimationFrame(loop);
}

document.addEventListener('keydown', (event) => {
  if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Enter","KeyA","KeyD"].includes(event.code)) event.preventDefault();
  if (event.code === 'Enter' && !intro.classList.contains('hidden')) start();
  if (event.repeat && ["ArrowLeft","ArrowRight"].includes(event.code)) return;
  if (event.code === 'ArrowLeft' && state.running) state.selected = (state.selected + state.antennas.length - 1) % state.antennas.length;
  if (event.code === 'ArrowRight' && state.running) state.selected = (state.selected + 1) % state.antennas.length;
  state.keys.add(event.code);
});
document.addEventListener('keyup', (event) => state.keys.delete(event.code));
window.addEventListener('blur', () => state.keys.clear());
render();
