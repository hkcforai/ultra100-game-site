const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const levelLabel = document.getElementById('levelLabel');
const podLabel = document.getElementById('podLabel');
const timeLabel = document.getElementById('timeLabel');
const overlay = document.getElementById('overlay');

const POD_X = [170, 350, 530, 710];
const LEVELS = Array.from({ length: 8 }, (_, i) => ({ duration: 22 + i * 3, spawn: 58 - i * 4, leakRise: 0.012 + i * 0.004 }));
const state = { running: false, levelIndex: 0, player: 1, timer: 0, pods: [], leaks: [], spawn: 0 };

function updateHud() {
  levelLabel.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
  podLabel.textContent = `${state.pods.filter((pod) => pod.hp > 0).length}`;
  timeLabel.textContent = `${Math.ceil(state.timer / 30)}`;
}

function buildLevel(index) {
  state.levelIndex = index;
  state.player = 1;
  state.timer = LEVELS[index].duration * 30;
  state.pods = POD_X.map(() => ({ hp: 100 }));
  state.leaks = [];
  state.spawn = 30;
  updateHud();
}

function spawnLeak() {
  const lane = Math.floor(Math.random() * POD_X.length);
  state.leaks.push({ lane, y: 140, strength: 12 + Math.random() * 12 });
}

function repair() {
  if (!state.running) return;
  state.pods[state.player].hp = Math.min(100, state.pods[state.player].hp + 22);
  state.leaks = state.leaks.filter((leak) => !(leak.lane === state.player && leak.y > 260 && leak.y < 410));
  updateHud();
}

function finish(success, message) {
  state.running = false;
  const last = state.levelIndex === LEVELS.length - 1;
  overlay.innerHTML = `<div>${message}<br /><button>${success && !last ? '进入下一轮' : '重新值守'}</button></div>`;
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
  state.spawn -= 1;
  if (state.spawn <= 0) {
    spawnLeak();
    if (state.levelIndex >= 4 && Math.random() > 0.58) spawnLeak();
    state.spawn = Math.max(18, level.spawn);
  }
  state.leaks.forEach((leak) => {
    leak.y += 3.2;
    state.pods[leak.lane].hp = Math.max(0, state.pods[leak.lane].hp - level.leakRise * leak.strength);
  });
  state.leaks = state.leaks.filter((leak) => leak.y < 470);
  if (state.pods.some((pod) => pod.hp <= 0)) finish(false, '有保种仓失温封存失败。');
  if (state.timer <= 0) finish(true, state.levelIndex === LEVELS.length - 1 ? '全部极地保种仓安全挺过寒潮。' : '这一轮寒潮已被成功压住。');
  updateHud();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e7ffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1c667a';
  ctx.font = '18px sans-serif';
  ctx.fillText('在仓位间移动，空格修补裂口并回温。', 24, 30);
  ctx.fillStyle = '#8ed8ea';
  ctx.fillRect(80, 100, 760, 360);
  state.pods.forEach((pod, i) => {
    const x = POD_X[i];
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x - 56, 180, 112, 220);
    ctx.fillStyle = pod.hp > 55 ? '#88efc4' : pod.hp > 25 ? '#ffd77a' : '#ff8d8d';
    ctx.fillRect(x - 36, 380 - pod.hp * 1.6, 72, pod.hp * 1.6);
    ctx.strokeStyle = i === state.player ? '#fff6bf' : '#d6ffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 58, 178, 116, 224);
  });
  state.leaks.forEach((leak) => {
    const x = POD_X[leak.lane];
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 16, leak.y - 18);
    ctx.lineTo(x, leak.y);
    ctx.lineTo(x + 16, leak.y - 18);
    ctx.stroke();
  });
  const playerX = POD_X[state.player];
  ctx.fillStyle = '#fff5bb';
  ctx.beginPath();
  ctx.arc(playerX, 470, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e6674';
  ctx.fillRect(playerX - 10, 440, 20, 24);
}

window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  if (!state.running) return;
  if (event.key === 'ArrowLeft' && !event.repeat) state.player = Math.max(0, state.player - 1);
  if (event.key === 'ArrowRight' && !event.repeat) state.player = Math.min(POD_X.length - 1, state.player + 1);
  if (event.key === ' ' && !event.repeat) repair();
}, { passive: false });
window.addEventListener('blur', () => {});
startBtn.addEventListener('click', () => { startBtn.blur(); startScreen.classList.add('hidden'); gameScreen.classList.remove('hidden'); buildLevel(0); state.running = true; });
buildLevel(0); render(); setInterval(() => { update(); render(); }, 1000 / 30);
