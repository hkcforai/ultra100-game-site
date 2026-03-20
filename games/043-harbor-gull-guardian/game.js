const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const scoreLabel = document.getElementById('scoreLabel');
const crateLabel = document.getElementById('crateLabel');
const gearLabel = document.getElementById('gearLabel');
const overlay = document.getElementById('overlay');

const state = { running: false, score: 0, crates: 5, x: 460, gulls: [], whistle: 0, spawn: 0 };

function resetGame() {
  state.score = 0;
  state.crates = 5;
  state.x = 460;
  state.gulls = [];
  state.whistle = 0;
  state.spawn = 0;
  updateHud();
}
function updateHud() {
  scoreLabel.textContent = `${state.score}`;
  crateLabel.textContent = `${state.crates}`;
  gearLabel.textContent = state.score >= 30 ? '长频哨' : state.score >= 15 ? '扩散灯' : '短哨';
}
function whistleRange() { return state.score >= 30 ? 170 : state.score >= 15 ? 125 : 90; }
function blowWhistle() { if (state.running && state.whistle <= 0) state.whistle = state.score >= 30 ? 24 : 16; }
function spawnGull() {
  state.gulls.push({ x: 50 + Math.random() * 820, y: -30, vx: (Math.random() - 0.5) * 1.3, vy: 2 + state.score * 0.03 + Math.random() * 1.4, target: 120 + Math.random() * 680 });
}
function finish() {
  state.running = false;
  overlay.innerHTML = `<div>港口鱼货被抢空了，你守住了 <strong>${state.score}</strong> 只海鸥的俯冲。<br /><button>重新守港</button></div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('button').addEventListener('click', () => { overlay.classList.add('hidden'); resetGame(); state.running = true; }, { once: true });
}
function update() {
  if (!state.running) return;
  state.whistle = Math.max(0, state.whistle - 1);
  state.spawn -= 1;
  if (state.spawn <= 0) {
    spawnGull();
    if (state.score >= 20 && Math.random() > 0.55) spawnGull();
    state.spawn = Math.max(16, 38 - Math.floor(state.score / 3));
  }
  state.gulls = state.gulls.filter((gull) => {
    gull.x += gull.vx + (gull.target - gull.x) * 0.006;
    gull.y += gull.vy;
    const lightHit = Math.abs(gull.x - state.x) < 45 && gull.y > 300;
    const whistleHit = state.whistle > 0 && Math.hypot(gull.x - state.x, gull.y - 470) < whistleRange();
    if (lightHit || whistleHit) {
      state.score += 1;
      updateHud();
      return false;
    }
    if (gull.y > 510) {
      state.crates -= 1;
      updateHud();
      if (state.crates <= 0) finish();
      return false;
    }
    return true;
  });
}
function drawGull(x, y) {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 18, y);
  ctx.quadraticCurveTo(x - 6, y - 16, x, y);
  ctx.quadraticCurveTo(x + 6, y - 16, x + 18, y);
  ctx.stroke();
}
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#cfe7f3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#204861';
  ctx.font = '18px sans-serif';
  ctx.fillText('用灯束和口哨把俯冲海鸥赶离鱼货区。', 24, 30);
  ctx.fillStyle = '#345b7c';
  ctx.fillRect(0, 420, canvas.width, 140);
  for (let i = 0; i < state.crates; i += 1) {
    ctx.fillStyle = '#e9c17a';
    ctx.fillRect(130 + i * 130, 470, 74, 54);
    ctx.strokeStyle = '#94693b';
    ctx.strokeRect(130 + i * 130, 470, 74, 54);
  }
  if (state.whistle > 0) {
    ctx.strokeStyle = 'rgba(255,244,180,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(state.x, 470, whistleRange(), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,252,199,0.18)';
  ctx.fillRect(state.x - 44, 300, 88, 200);
  ctx.fillStyle = '#ffd576';
  ctx.fillRect(state.x - 12, 410, 24, 90);
  ctx.fillStyle = '#5e7d93';
  ctx.fillRect(state.x - 34, 500, 68, 16);
  state.gulls.forEach((gull) => drawGull(gull.x, gull.y));
}
const held = { left: false, right: false };
window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (event.key === 'ArrowLeft') held.left = true;
  if (event.key === 'ArrowRight') held.right = true;
  if (event.key === ' ' && !event.repeat) blowWhistle();
}, { passive: false });
window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowLeft') held.left = false;
  if (event.key === 'ArrowRight') held.right = false;
});
window.addEventListener('blur', () => { held.left = false; held.right = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { held.left = false; held.right = false; } });
function loop() { if (state.running) { if (held.left) state.x = Math.max(70, state.x - 6); if (held.right) state.x = Math.min(850, state.x + 6); update(); } render(); }
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); resetGame(); state.running = true; });
resetGame(); render(); setInterval(loop, 1000 / 30);
