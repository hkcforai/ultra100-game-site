const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');

const cols = 7;
const rows = 4;
const cellW = 110;
const cellH = 110;
const gridX = 120;
const gridY = 110;
const keys = new Set();
const plantsInfo = [
  { key: 'dew', name: '向日葵', cost: 60, color: '#f2c84c' },
  { key: 'vine', name: '藤蔓炮', cost: 90, color: '#4aa75c' },
  { key: 'mint', name: '冰薄荷', cost: 75, color: '#7cd4c6' },
];

let selected = 0;
let cursor = { x: 0, y: 0 };
let wave = 1;
let state;
let running = false;
let moveCooldown = 0;

function makeState() {
  return {
    dew: 120,
    hearts: 5,
    bugs: [],
    shots: [],
    plants: Array.from({ length: rows }, () => Array(cols).fill(null)),
    waveTimer: 1.5,
    spawnLeft: 6 + wave * 2,
    betweenWaves: 3,
    petals: [],
  };
}

function startGame() {
  wave = 1;
  selected = 0;
  cursor = { x: 0, y: 0 };
  state = makeState();
  running = true;
  overlay.classList.add('hidden');
}

function openOverlay(title, text, buttonText = '重新开始') {
  overlay.classList.remove('hidden');
  overlay.querySelector('h1').textContent = title;
  overlay.querySelector('p').innerHTML = text;
  startBtn.textContent = buttonText;
}

function cellCenter(col, row) {
  return { x: gridX + col * cellW + cellW / 2, y: gridY + row * cellH + cellH / 2 };
}

function spawnBug() {
  const row = Math.floor(Math.random() * rows);
  state.bugs.push({
    x: canvas.width + 20,
    y: cellCenter(0, row).y,
    row,
    hp: 24 + wave * 6,
    speed: 28 + wave * 4 + Math.random() * 10,
    slow: 0,
  });
}

function plantAt() {
  if (!running) return;
  const info = plantsInfo[selected];
  if (state.plants[cursor.y][cursor.x] || state.dew < info.cost) return;
  state.dew -= info.cost;
  state.plants[cursor.y][cursor.x] = { type: info.key, cooldown: info.key === 'dew' ? 3 : 0.8, pulse: 0 };
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s", " "].includes(key) || event.key.startsWith('Arrow')) event.preventDefault();
  if (!event.repeat && key === ' ' && !running) startGame();
  keys.add(key === 'arrowleft' ? 'arrowleft' : key === 'arrowright' ? 'arrowright' : key === 'arrowup' ? 'arrowup' : key === 'arrowdown' ? 'arrowdown' : key);
  if (!event.repeat && key === ' ') plantAt();
});
document.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key === 'arrowleft' ? 'arrowleft' : key === 'arrowright' ? 'arrowright' : key === 'arrowup' ? 'arrowup' : key === 'arrowdown' ? 'arrowdown' : key);
});
startBtn.addEventListener('click', startGame);

function handleCursor(dt) {
  moveCooldown -= dt;
  if (moveCooldown > 0) return;
  let moved = false;
  if (keys.has('arrowleft') || keys.has('a')) { cursor.x = Math.max(0, cursor.x - 1); moved = true; }
  else if (keys.has('arrowright') || keys.has('d')) { cursor.x = Math.min(cols - 1, cursor.x + 1); moved = true; }
  else if (keys.has('arrowup') || keys.has('w')) { cursor.y = Math.max(0, cursor.y - 1); moved = true; }
  else if (keys.has('arrowdown') || keys.has('s')) { cursor.y = Math.min(rows - 1, cursor.y + 1); moved = true; }
  if (moved) moveCooldown = 0.16;

  if (keys.has('q')) selected = (selected + plantsInfo.length - 1) % plantsInfo.length;
  if (keys.has('e')) selected = (selected + 1) % plantsInfo.length;
  if (keys.has('arrowleft') && keys.has('arrowright')) moveCooldown = 0;
}

function update(dt) {
  if (!state) state = makeState();
  if (!running) return;
  handleCursor(dt);

  if (keys.has('1')) selected = 0;
  if (keys.has('2')) selected = 1;
  if (keys.has('3')) selected = 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const plant = state.plants[r][c];
      if (!plant) continue;
      plant.cooldown -= dt;
      plant.pulse += dt * 4;
      if (plant.type === 'dew' && plant.cooldown <= 0) {
        state.dew += 20;
        plant.cooldown = 3.2;
        state.petals.push({ x: cellCenter(c, r).x, y: cellCenter(c, r).y - 18, life: 1, color: '#f6d467' });
      }
      if (plant.type === 'vine' && plant.cooldown <= 0) {
        const target = state.bugs.find((bug) => bug.row === r && bug.x > gridX + c * cellW);
        if (target) {
          const pos = cellCenter(c, r);
          state.shots.push({ x: pos.x + 24, y: pos.y, vx: 280, damage: 10 + wave, color: '#5aa75a' });
          plant.cooldown = 0.9;
        }
      }
      if (plant.type === 'mint' && plant.cooldown <= 0) {
        for (const bug of state.bugs) {
          if (bug.row === r && bug.x > gridX + c * cellW - 40 && bug.x < gridX + c * cellW + 140) bug.slow = 1.4;
        }
        plant.cooldown = 1.3;
      }
    }
  }

  if (state.spawnLeft > 0) {
    state.waveTimer -= dt;
    if (state.waveTimer <= 0) {
      spawnBug();
      state.spawnLeft -= 1;
      state.waveTimer = Math.max(0.35, 1.05 - wave * 0.06);
    }
  } else if (state.bugs.length === 0) {
    state.betweenWaves -= dt;
    if (state.betweenWaves <= 0) {
      if (wave >= 8) {
        running = false;
        openOverlay('花园守住了', '8 波虫潮全部清掉。天台生态系统已重新稳定。', '再守一轮');
        return;
      }
      wave += 1;
      state.spawnLeft = 6 + wave * 2;
      state.waveTimer = 1.3;
      state.betweenWaves = 3;
      state.dew += 35;
    }
  }

  state.shots = state.shots.filter((shot) => {
    shot.x += shot.vx * dt;
    for (const bug of state.bugs) {
      if (Math.abs(shot.y - bug.y) < 18 && Math.abs(shot.x - bug.x) < 18) {
        bug.hp -= shot.damage;
        state.petals.push({ x: bug.x, y: bug.y, life: .8, color: '#6bcf8d' });
        return false;
      }
    }
    return shot.x < canvas.width + 20;
  });

  state.bugs = state.bugs.filter((bug) => {
    const factor = bug.slow > 0 ? 0.45 : 1;
    bug.x -= bug.speed * factor * dt;
    bug.slow = Math.max(0, bug.slow - dt);
    const col = Math.floor((bug.x - gridX) / cellW);
    if (col >= 0 && col < cols) {
      const plant = state.plants[bug.row][col];
      if (plant) {
        plant.hp = (plant.hp || 26) - dt * (12 + wave * 1.3);
        bug.x += bug.speed * factor * dt * 0.78;
        if (plant.hp <= 0) state.plants[bug.row][col] = null;
      }
    }
    if (bug.hp <= 0) {
      state.dew += 15;
      return false;
    }
    if (bug.x < 80) {
      state.hearts -= 1;
      if (state.hearts <= 0) {
        running = false;
        openOverlay('天台失守', `虫潮突破到灌溉主干线。你守到了第 <strong>${wave}</strong> 波。`, '重新布防');
      }
      return false;
    }
    return true;
  });

  state.petals = state.petals.filter((p) => {
    p.life -= dt;
    p.y -= dt * 25;
    return p.life > 0;
  });
}

function draw() {
  ctx.fillStyle = '#dcefd8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#c8e6bb';
  ctx.fillRect(80, 90, 850, 470);
  ctx.fillStyle = '#9aa7b0';
  ctx.fillRect(960, 90, 80, 470);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = gridX + c * cellW;
      const y = gridY + r * cellH;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#a5d27d' : '#96c76e';
      ctx.fillRect(x, y, cellW - 6, cellH - 6);
      const plant = state?.plants?.[r]?.[c];
      if (plant) {
        const center = cellCenter(c, r);
        if (plant.type === 'dew') {
          ctx.fillStyle = '#f3c949';
          ctx.beginPath(); ctx.arc(center.x, center.y, 24, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#7b5720'; ctx.fillRect(center.x - 4, center.y + 20, 8, 26);
        } else if (plant.type === 'vine') {
          ctx.fillStyle = '#3f9b50';
          ctx.beginPath(); ctx.arc(center.x, center.y, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#275c31'; ctx.fillRect(center.x + 8, center.y - 6, 22, 12);
        } else {
          ctx.fillStyle = '#7cd4c6';
          ctx.beginPath(); ctx.moveTo(center.x, center.y - 28); ctx.lineTo(center.x + 28, center.y); ctx.lineTo(center.x, center.y + 28); ctx.lineTo(center.x - 28, center.y); ctx.closePath(); ctx.fill();
        }
      }
    }
  }

  state?.shots?.forEach((shot) => {
    ctx.fillStyle = shot.color;
    ctx.beginPath(); ctx.arc(shot.x, shot.y, 7, 0, Math.PI * 2); ctx.fill();
  });

  state?.bugs?.forEach((bug) => {
    ctx.fillStyle = bug.slow > 0 ? '#6f8db1' : '#82532d';
    ctx.beginPath(); ctx.ellipse(bug.x, bug.y, 22, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2e1b0e';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(bug.x - 10, bug.y + i * 8); ctx.lineTo(bug.x - 22, bug.y + i * 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bug.x + 10, bug.y + i * 8); ctx.lineTo(bug.x + 22, bug.y + i * 12); ctx.stroke();
    }
  });

  state?.petals?.forEach((p) => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 8, 8);
    ctx.globalAlpha = 1;
  });

  ctx.strokeStyle = '#f9fff7';
  ctx.lineWidth = 4;
  ctx.strokeRect(gridX + cursor.x * cellW - 3, gridY + cursor.y * cellH - 3, cellW - 1, cellH - 1);

  ctx.fillStyle = '#f6fff0';
  ctx.fillRect(28, 20, 1040, 60);
  ctx.fillStyle = '#2f5235';
  ctx.font = '700 22px Verdana';
  ctx.fillText(`第 ${wave} 波`, 44, 58);
  ctx.fillText(`露水 ${state?.dew ?? 0}`, 160, 58);
  ctx.fillText(`护栏 ${state?.hearts ?? 0}`, 300, 58);
  plantsInfo.forEach((plant, index) => {
    const x = 470 + index * 180;
    ctx.fillStyle = index === selected ? '#335f38' : '#6a8f6b';
    ctx.fillRect(x, 30, 160, 40);
    ctx.fillStyle = '#f7fff5';
    ctx.font = '700 16px Verdana';
    ctx.fillText(`${index + 1}.${plant.name} ${plant.cost}`, x + 10, 56);
  });

  if (state && state.spawnLeft === 0 && state.bugs.length === 0 && running) {
    ctx.fillStyle = '#2f5235';
    ctx.font = '700 18px Verdana';
    ctx.fillText(`下一波 ${state.betweenWaves.toFixed(1)}s`, 900, 58);
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
state = makeState();
openOverlay('天台花园守卫战', '用方向键移动光标，按 1/2/3 选植物，空格种植。向日葵产露水、藤蔓输出、薄荷减速。', '开始游戏');
requestAnimationFrame(loop);
