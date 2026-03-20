const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const levelLabel = document.getElementById('levelLabel');
const starLabel = document.getElementById('starLabel');
const goalLabel = document.getElementById('goalLabel');
const overlay = document.getElementById('overlay');

const COLS = 5;
const ROWS = 5;
const TILE = 96;
const OX = 230;
const OY = 62;
const LEVELS = Array.from({ length: 8 }, (_, i) => ({ stars: 3 + i, shadows: 2 + Math.floor(i / 2), speed: 1.2 + i * 0.2 }));
const state = { running: false, levelIndex: 0, player: { x: 2, y: 4 }, stars: [], nextOrder: 1, shadows: [] };

function updateHud() {
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  starLabel.textContent = `${state.nextOrder - 1} / ${state.stars.length}`;
  goalLabel.textContent = state.nextOrder > state.stars.length ? '可谢幕' : '未完成';
}

function buildLevel(index) {
  const level = LEVELS[index];
  state.levelIndex = index;
  state.player = { x: 2, y: 4 };
  state.stars = [];
  state.nextOrder = 1;
  state.shadows = [];
  for (let i = 0; i < level.stars; i += 1) {
    const x = (i * 2 + index) % COLS;
    const y = (i * 3 + 1 + index) % ROWS;
    if ((x === 2 && y === 4) || state.stars.some((s) => s.x === x && s.y === y)) continue;
    state.stars.push({ x, y, order: state.stars.length + 1, lit: false });
  }
  while (state.stars.length < level.stars) {
    const x = Math.floor(Math.random() * COLS);
    const y = Math.floor(Math.random() * ROWS);
    if ((x === 2 && y === 4) || state.stars.some((s) => s.x === x && s.y === y)) continue;
    state.stars.push({ x, y, order: state.stars.length + 1, lit: false });
  }
  for (let i = 0; i < level.shadows; i += 1) {
    state.shadows.push({ row: i % ROWS, x: (i * 230) % 920, speed: level.speed + i * 0.35, width: 110 - i * 8 });
  }
  updateHud();
}

function cell(x, y) { return { x: OX + x * TILE, y: OY + y * TILE }; }
function playerPixel() { return cell(state.player.x, state.player.y); }

function finish(success, message) {
  state.running = false;
  const last = state.levelIndex === LEVELS.length - 1;
  overlay.innerHTML = `<div>${message}<br /><button>${success && !last ? '进入下一幕' : '重新演出'}</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    buildLevel(success && !last ? state.levelIndex + 1 : (success ? 0 : state.levelIndex));
    state.running = true;
  }, { once: true });
}

function step(dx, dy) {
  if (!state.running) return;
  state.player.x = Math.max(0, Math.min(COLS - 1, state.player.x + dx));
  state.player.y = Math.max(0, Math.min(ROWS - 1, state.player.y + dy));
  const star = state.stars.find((item) => item.x === state.player.x && item.y === state.player.y && item.order === state.nextOrder);
  if (star) {
    star.lit = true;
    state.nextOrder += 1;
  }
  if (state.nextOrder > state.stars.length && state.player.x === 2 && state.player.y === 4) {
    finish(true, state.levelIndex === LEVELS.length - 1 ? '整场星幕木偶秀圆满谢幕。' : '这一幕的星光节奏完成了。');
  }
  updateHud();
}

function update() {
  if (!state.running) return;
  const p = playerPixel();
  state.shadows.forEach((shadow) => {
    shadow.x += shadow.speed;
    if (shadow.x - shadow.width > canvas.width) shadow.x = -150;
    const rowY = OY + shadow.row * TILE;
    if (Math.abs(rowY - p.y) < 28 && p.x > shadow.x - shadow.width / 2 && p.x < shadow.x + shadow.width / 2) finish(false, '黑幕影带扫过舞台，木偶动作被打断。');
  });
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1b0b2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f7e6b5';
  ctx.font = '18px Georgia';
  ctx.fillText('按编号顺序点亮星位，最后回到中央谢幕。', 24, 30);
  ctx.fillStyle = '#582a23';
  ctx.fillRect(110, 60, 700, 440);
  ctx.fillStyle = '#784135';
  ctx.fillRect(110, 500, 700, 28);
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const p = cell(x, y);
      ctx.fillStyle = (x + y) % 2 === 0 ? '#6e3444' : '#54243b';
      ctx.fillRect(p.x - 34, p.y - 34, 68, 68);
    }
  }
  state.shadows.forEach((shadow) => {
    const y = OY + shadow.row * TILE - 30;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(shadow.x - shadow.width / 2, y, shadow.width, 60);
  });
  state.stars.forEach((star) => {
    const p = cell(star.x, star.y);
    ctx.fillStyle = star.lit ? '#ffe27f' : '#d6b7ff';
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const outer = -Math.PI / 2 + i * (Math.PI * 2 / 5);
      const inner = outer + Math.PI / 5;
      const ox = p.x + Math.cos(outer) * 20;
      const oy = p.y + Math.sin(outer) * 20;
      const ix = p.x + Math.cos(inner) * 8;
      const iy = p.y + Math.sin(inner) * 8;
      if (i === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
      ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a173e';
    ctx.font = '16px sans-serif';
    ctx.fillText(`${star.order}`, p.x - 5, p.y + 5);
  });
  ctx.strokeStyle = '#f3cf72';
  ctx.strokeRect(cell(2, 4).x - 28, cell(2, 4).y - 28, 56, 56);
  const p = playerPixel();
  ctx.fillStyle = '#a8f7f0';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f6f1ff';
  ctx.fillRect(p.x - 4, p.y - 44, 8, 24);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 20);
  ctx.lineTo(p.x - 18, p.y - 52);
  ctx.lineTo(p.x + 18, p.y - 52);
  ctx.closePath();
  ctx.fill();
}

const pressed = new Set();
window.addEventListener('keydown', (event) => {
  if (event.key.startsWith('Arrow')) event.preventDefault();
  if (pressed.has(event.key)) return;
  pressed.add(event.key);
  if (event.key === 'ArrowLeft') step(-1, 0);
  if (event.key === 'ArrowRight') step(1, 0);
  if (event.key === 'ArrowUp') step(0, -1);
  if (event.key === 'ArrowDown') step(0, 1);
}, { passive: false });
window.addEventListener('keyup', (event) => pressed.delete(event.key));
window.addEventListener('blur', () => pressed.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) pressed.clear(); });
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); buildLevel(0); state.running = true; });
buildLevel(0); render(); setInterval(() => { update(); render(); }, 1000 / 30);
