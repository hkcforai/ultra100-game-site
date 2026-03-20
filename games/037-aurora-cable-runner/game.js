const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const levelLabel = document.getElementById('levelLabel');
const breakLabel = document.getElementById('breakLabel');
const stormLabel = document.getElementById('stormLabel');
const overlay = document.getElementById('overlay');

const COLS = 8;
const ROWS = 4;
const TILE_X = 96;
const TILE_Y = 108;
const OFFSET_X = 124;
const OFFSET_Y = 96;
const LEVELS = Array.from({ length: 8 }, (_, i) => ({
  breaks: 3 + i,
  storm: 1 + Math.floor(i / 2),
  pulses: 2 + Math.floor(i / 2),
}));

const state = { running: false, levelIndex: 0, player: { x: 0, y: 0 }, exit: { x: COLS - 1, y: 0 }, breaks: [], pulses: [], flash: 0 };

function updateHud() {
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  breakLabel.textContent = `${state.breaks.filter((item) => !item.fixed).length}`;
  stormLabel.textContent = ['低', '中', '高', '极高'][Math.min(3, LEVELS[state.levelIndex].storm - 1)];
}

function buildLevel(index) {
  const level = LEVELS[index];
  state.levelIndex = index;
  state.player = { x: 0, y: index % ROWS };
  state.exit = { x: COLS - 1, y: (index + 1) % ROWS };
  state.breaks = [];
  state.pulses = [];
  state.flash = 0;
  for (let i = 0; i < level.breaks; i += 1) {
    const x = 1 + (i * 2 + index) % (COLS - 2);
    const y = (i + index * 2) % ROWS;
    if ((x === state.player.x && y === state.player.y) || (x === state.exit.x && y === state.exit.y)) continue;
    if (!state.breaks.some((item) => item.x === x && item.y === y)) state.breaks.push({ x, y, fixed: false });
  }
  for (let i = 0; i < level.pulses; i += 1) {
    state.pulses.push({ row: i % ROWS, x: (i * 220) % 900, speed: 2 + level.storm * 0.65 + i * 0.18, width: 90 - i * 6 });
  }
  updateHud();
}

function finish(success, message) {
  state.running = false;
  const last = state.levelIndex === LEVELS.length - 1;
  overlay.innerHTML = `<div>${message}<br /><button>${success && !last ? '进入下一段' : '重新巡线'}</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    buildLevel(success && !last ? state.levelIndex + 1 : (success ? 0 : state.levelIndex));
    state.running = true;
  }, { once: true });
}

function playerPixel() {
  return { x: OFFSET_X + state.player.x * TILE_X, y: OFFSET_Y + state.player.y * TILE_Y };
}

function tryMove(dx, dy) {
  if (!state.running) return;
  state.player.x = Math.max(0, Math.min(COLS - 1, state.player.x + dx));
  state.player.y = Math.max(0, Math.min(ROWS - 1, state.player.y + dy));
  state.breaks.forEach((item) => {
    if (!item.fixed && item.x === state.player.x && item.y === state.player.y) {
      item.fixed = true;
      state.flash = 12;
    }
  });
  if (state.breaks.every((item) => item.fixed) && state.player.x === state.exit.x && state.player.y === state.exit.y) {
    finish(true, state.levelIndex === LEVELS.length - 1 ? '全线极光电缆已经重新点亮。' : '本段电缆已恢复供电。');
  }
  updateHud();
}

function update() {
  if (!state.running) return;
  state.flash = Math.max(0, state.flash - 1);
  const p = playerPixel();
  state.pulses.forEach((pulse) => {
    pulse.x += pulse.speed;
    if (pulse.x - pulse.width > canvas.width) pulse.x = -140;
    const py = OFFSET_Y + pulse.row * TILE_Y;
    if (Math.abs(py - p.y) < 24 && p.x > pulse.x - pulse.width / 2 && p.x < pulse.x + pulse.width / 2) {
      finish(false, '你被风暴电弧击中，只能返回上一巡检点。');
    }
  });
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grd.addColorStop(0, '#031122');
  grd.addColorStop(1, '#0d2746');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#d7fbff';
  ctx.font = '18px sans-serif';
  ctx.fillText('修复全部断点后，走到右端终点。', 24, 30);

  for (let y = 0; y < ROWS; y += 1) {
    const py = OFFSET_Y + y * TILE_Y;
    ctx.strokeStyle = '#7ef2ff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(70, py);
    ctx.lineTo(850, py);
    ctx.stroke();
  }

  state.breaks.forEach((item) => {
    const x = OFFSET_X + item.x * TILE_X;
    const y = OFFSET_Y + item.y * TILE_Y;
    ctx.fillStyle = item.fixed ? '#8cf4ff' : '#143449';
    ctx.fillRect(x - 22, y - 14, 44, 28);
    if (!item.fixed) {
      ctx.strokeStyle = '#dffbff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 16);
      ctx.lineTo(x + 18, y + 16);
      ctx.stroke();
    }
  });

  state.pulses.forEach((pulse) => {
    const py = OFFSET_Y + pulse.row * TILE_Y;
    const glow = ctx.createLinearGradient(pulse.x - pulse.width / 2, py, pulse.x + pulse.width / 2, py);
    glow.addColorStop(0, 'rgba(255,255,255,0)');
    glow.addColorStop(0.5, 'rgba(142,252,255,0.8)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(pulse.x - pulse.width / 2, py - 18, pulse.width, 36);
  });

  const exitX = OFFSET_X + state.exit.x * TILE_X;
  const exitY = OFFSET_Y + state.exit.y * TILE_Y;
  ctx.strokeStyle = '#f4ffff';
  ctx.strokeRect(exitX - 28, exitY - 28, 56, 56);

  const p = playerPixel();
  ctx.fillStyle = state.flash ? '#ffffff' : '#ffdd95';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#083955';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 24);
  ctx.lineTo(p.x, p.y + 24);
  ctx.stroke();
}

const pressed = new Set();
window.addEventListener('keydown', (event) => {
  if (event.key.startsWith('Arrow')) event.preventDefault();
  if (pressed.has(event.key)) return;
  pressed.add(event.key);
  if (event.key === 'ArrowLeft') tryMove(-1, 0);
  if (event.key === 'ArrowRight') tryMove(1, 0);
  if (event.key === 'ArrowUp') tryMove(0, -1);
  if (event.key === 'ArrowDown') tryMove(0, 1);
}, { passive: false });
window.addEventListener('keyup', (event) => pressed.delete(event.key));
window.addEventListener('blur', () => pressed.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) pressed.clear(); });
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); buildLevel(0); state.running = true; });
buildLevel(0); render(); setInterval(() => { update(); render(); }, 1000 / 30);
