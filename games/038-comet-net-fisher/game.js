const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const scoreLabel = document.getElementById('scoreLabel');
const lifeLabel = document.getElementById('lifeLabel');
const upgradeLabel = document.getElementById('upgradeLabel');
const overlay = document.getElementById('overlay');

const state = { running: false, score: 0, lives: 3, shipX: 460, netWidth: 88, netTimer: 0, speed: 2.2, items: [], spawn: 0, stars: [] };
for (let i = 0; i < 90; i += 1) state.stars.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 2 + 1 });

function resetGame() {
  state.score = 0;
  state.lives = 3;
  state.shipX = 460;
  state.netWidth = 88;
  state.netTimer = 0;
  state.speed = 2.2;
  state.items = [];
  state.spawn = 0;
  updateHud();
}

function updateHud() {
  scoreLabel.textContent = `${state.score}`;
  lifeLabel.textContent = `${state.lives}`;
  const tier = state.score >= 36 ? '引力网' : state.score >= 20 ? '双层网' : state.score >= 8 ? '扩张网' : '基础网';
  upgradeLabel.textContent = tier;
}

function spawnItem() {
  const badChance = Math.min(0.44, 0.22 + state.score * 0.008);
  const good = Math.random() > badChance;
  state.items.push({
    x: 60 + Math.random() * 800,
    y: -20,
    vy: state.speed + Math.random() * 1.6,
    vx: (Math.random() - 0.5) * (state.score >= 20 ? 1.6 : 0.8),
    good,
    size: good ? 16 + Math.random() * 10 : 18 + Math.random() * 12,
  });
}

function finish() {
  state.running = false;
  overlay.innerHTML = `<div>渔船护盾归零，本次共捕获 <strong>${state.score}</strong> 份彗星尾迹。<br /><button>重新出海</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => {
    overlay.classList.add('hidden');
    resetGame();
    state.running = true;
  }, { once: true });
}

function activateNet() {
  if (!state.running || state.netTimer > 0) return;
  state.netTimer = state.score >= 36 ? 24 : 16;
}

function update() {
  if (!state.running) return;
  state.spawn -= 1;
  if (state.spawn <= 0) {
    spawnItem();
    state.spawn = Math.max(14, 34 - Math.floor(state.score / 2));
  }
  state.netTimer = Math.max(0, state.netTimer - 1);
  state.speed = 2.2 + state.score * 0.035;
  state.netWidth = 88 + (state.score >= 8 ? 34 : 0) + (state.score >= 20 ? 30 : 0);

  const netTop = 470 - (state.score >= 36 ? 90 : 56);
  const netBottom = 500;
  state.items = state.items.filter((item) => {
    item.x += item.vx;
    item.y += item.vy;
    if (state.netTimer > 0 && item.x > state.shipX - state.netWidth / 2 && item.x < state.shipX + state.netWidth / 2 && item.y > netTop && item.y < netBottom) {
      if (item.good) state.score += 1;
      else state.lives -= 1;
      updateHud();
      return false;
    }
    if (item.y > 540) {
      if (item.good) state.lives -= 1;
      updateHud();
      return false;
    }
    return item.x > -40 && item.x < canvas.width + 40;
  });
  if (state.lives <= 0) finish();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#05020b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  state.stars.forEach((star) => {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + star.r * 0.2})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#f0f2ff';
  ctx.font = '18px sans-serif';
  ctx.fillText('彗星落下时开启脉冲网，别漏掉发光彗尾。', 24, 30);

  ctx.fillStyle = '#28205a';
  ctx.beginPath();
  ctx.ellipse(460, 520, 380, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d3d6ff';
  ctx.fillRect(state.shipX - 32, 468, 64, 46);
  ctx.fillStyle = '#7e7cff';
  ctx.fillRect(state.shipX - 18, 450, 36, 24);
  if (state.netTimer > 0) {
    const top = 470 - (state.score >= 36 ? 90 : 56);
    ctx.strokeStyle = state.score >= 36 ? '#fff4a0' : '#a5f6ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(state.shipX - state.netWidth / 2, top);
    ctx.lineTo(state.shipX - 18, 500);
    ctx.lineTo(state.shipX + 18, 500);
    ctx.lineTo(state.shipX + state.netWidth / 2, top);
    ctx.stroke();
  }

  state.items.forEach((item) => {
    if (item.good) {
      ctx.fillStyle = '#ffd56d';
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff6cf';
      ctx.beginPath();
      ctx.moveTo(item.x - item.size, item.y - item.size * 0.3);
      ctx.lineTo(item.x + item.size * 1.1, item.y + item.size * 0.4);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#6f728e';
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6;
        const r = item.size * (i % 2 === 0 ? 1 : 0.62);
        const px = item.x + Math.cos(a) * r;
        const py = item.y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  });
}

const held = { left: false, right: false };
window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (event.key === 'ArrowLeft') held.left = true;
  if (event.key === 'ArrowRight') held.right = true;
  if (event.key === ' ' && !event.repeat) activateNet();
}, { passive: false });
window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft') held.left = false;
  if (event.key === 'ArrowRight') held.right = false;
});
window.addEventListener('blur', () => { held.left = false; held.right = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { held.left = false; held.right = false; } });

function loop() {
  if (state.running) {
    if (held.left) state.shipX = Math.max(80, state.shipX - 6.2);
    if (held.right) state.shipX = Math.min(canvas.width - 80, state.shipX + 6.2);
    update();
  }
  render();
}

startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); resetGame(); state.running = true; });
resetGame(); render(); setInterval(loop, 1000 / 30);
