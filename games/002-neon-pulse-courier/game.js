const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');

const lanes = [170, 320, 470];
const state = {
  running: false,
  lane: 1,
  score: 0,
  best: 0,
  energy: 100,
  lives: 3,
  distance: 0,
  combo: 0,
  speed: 380,
  beat: 0,
  courierGlow: 0,
  obstacles: [],
  pickups: [],
  particles: [],
  spawnTimer: 0,
  pickupTimer: 0,
  lastTime: 0,
};

function resetGame() {
  state.running = true;
  state.lane = 1;
  state.score = 0;
  state.energy = 100;
  state.lives = 3;
  state.distance = 0;
  state.combo = 0;
  state.speed = 380;
  state.beat = 0;
  state.courierGlow = 0;
  state.obstacles = [];
  state.pickups = [];
  state.particles = [];
  state.spawnTimer = 0;
  state.pickupTimer = 1.2;
  state.lastTime = performance.now();
}

function spawnObstacle() {
  const holeLane = Math.floor(Math.random() * lanes.length);
  const width = 48 + Math.random() * 26;
  state.obstacles.push({ x: canvas.width + width, width, holeLane, passed: false, tint: Math.random() > 0.5 ? '#ff4fd8' : '#53f6ff' });
}

function spawnPickup() {
  const lane = Math.floor(Math.random() * lanes.length);
  state.pickups.push({ x: canvas.width + 100, lane, radius: 11, pulse: 0, kind: Math.random() > 0.76 ? 'boost' : 'parcel' });
}

function burst(x, y, color, amount) {
  for (let i = 0; i < amount; i++) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 240,
      vy: (Math.random() - 0.5) * 240,
      life: 0.4 + Math.random() * 0.5,
      size: 2 + Math.random() * 6,
      color,
    });
  }
}

function takeHit() {
  state.lives -= 1;
  state.combo = 0;
  state.energy = Math.max(30, state.energy - 28);
  state.courierGlow = 1;
  burst(180, lanes[state.lane], '#ff5376', 26);
  if (state.lives <= 0) {
    endGame(false);
  }
}

function endGame(won) {
  state.running = false;
  state.best = Math.max(state.best, Math.floor(state.score));
  overlay.classList.remove('hidden');
  document.querySelector('.panel h1').textContent = won ? '投递完成' : '脉冲中断';
  document.querySelector('.panel p').innerHTML = `本次得分 <strong>${Math.floor(state.score)}</strong>，最远脉冲 <strong>${Math.floor(state.distance)}m</strong>，历史最佳 <strong>${state.best}</strong>。继续冲刺，刷新节奏曲线。`;
  startBtn.textContent = '重新开始';
}

function moveLane(dir) {
  if (!state.running) return;
  state.lane = Math.max(0, Math.min(lanes.length - 1, state.lane + dir));
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "w", "s", " "].includes(key) || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
  }
  if (event.repeat) return;
  if (event.key === 'ArrowUp' || key === 'w') moveLane(-1);
  if (event.key === 'ArrowDown' || key === 's') moveLane(1);
  if (key === ' ' && !state.running) {
    overlay.classList.add('hidden');
    resetGame();
  }
});

startBtn.addEventListener('click', () => {
  overlay.classList.add('hidden');
  resetGame();
});

function update(dt) {
  state.beat += dt * 4.8;
  state.courierGlow = Math.max(0, state.courierGlow - dt * 2.4);

  if (!state.running) {
    updateParticles(dt);
    return;
  }

  state.distance += state.speed * dt * 0.1;
  state.score += dt * (14 + state.combo * 0.7 + (state.speed - 360) * 0.05);
  state.energy = Math.max(0, state.energy - dt * 3.8);
  state.speed = Math.min(820, 380 + state.distance * 1.55);
  if (state.energy <= 0) {
    takeHit();
    state.energy = 65;
  }

  state.spawnTimer -= dt;
  state.pickupTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnObstacle();
    state.spawnTimer = Math.max(0.52, 1.12 - state.distance * 0.001);
  }
  if (state.pickupTimer <= 0) {
    spawnPickup();
    state.pickupTimer = 0.7 + Math.random() * 0.8;
  }

  const courierX = 180;
  const courierY = lanes[state.lane];

  state.obstacles = state.obstacles.filter((obstacle) => {
    obstacle.x -= state.speed * dt;
    const hitZone = obstacle.x < courierX + 24 && obstacle.x + obstacle.width > courierX - 24;
    if (hitZone && obstacle.holeLane !== state.lane && !obstacle.hit) {
      obstacle.hit = true;
      takeHit();
    }
    if (!obstacle.passed && obstacle.x + obstacle.width < courierX) {
      obstacle.passed = true;
      state.combo += 1;
      state.score += 20 + state.combo * 4;
    }
    return obstacle.x + obstacle.width > -30;
  });

  state.pickups = state.pickups.filter((pickup) => {
    pickup.x -= state.speed * dt;
    pickup.pulse += dt * 7;
    const dx = pickup.x - courierX;
    const dy = lanes[pickup.lane] - courierY;
    if (dx * dx + dy * dy < 30 * 30) {
      if (pickup.kind === 'boost') {
        state.energy = Math.min(100, state.energy + 34);
        state.score += 65;
        state.combo += 2;
        burst(pickup.x, lanes[pickup.lane], '#b5ff67', 24);
      } else {
        state.energy = Math.min(100, state.energy + 16);
        state.score += 38 + state.combo * 3;
        burst(pickup.x, lanes[pickup.lane], '#53f6ff', 18);
      }
      return false;
    }
    return pickup.x > -40;
  });

  updateParticles(dt);
}

function updateParticles(dt) {
  state.particles = state.particles.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    return p.life > 0;
  });
}

function drawTrack() {
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#080517');
  gradient.addColorStop(1, '#110723');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 40; i++) {
    const x = (i * 80 - (state.distance * 8) % 80);
    ctx.strokeStyle = `rgba(83,246,255,${0.07 + (i % 2) * 0.03})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 80);
    ctx.lineTo(x, 560);
    ctx.stroke();
  }

  lanes.forEach((y, index) => {
    ctx.strokeStyle = index === state.lane ? 'rgba(83,246,255,.9)' : 'rgba(83,246,255,.25)';
    ctx.lineWidth = index === state.lane ? 5 : 2;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 16) {
      const wave = Math.sin((x * 0.018) + state.beat + index) * 12;
      const pulse = Math.sin((x * 0.05) + state.beat * 2) * 4;
      const py = y + wave + pulse;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  });
}

function drawCourier() {
  const x = 180;
  const y = lanes[state.lane];
  const glow = 18 + state.courierGlow * 22 + Math.sin(state.beat * 3) * 3;
  ctx.save();
  ctx.shadowBlur = glow;
  ctx.shadowColor = '#ff4fd8';
  ctx.fillStyle = '#ff4fd8';
  ctx.beginPath();
  ctx.moveTo(x - 20, y);
  ctx.lineTo(x + 16, y - 18);
  ctx.lineTo(x + 26, y);
  ctx.lineTo(x + 16, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#53f6ff';
  ctx.fillRect(x - 8, y - 8, 18, 16);
  ctx.restore();
}

function drawObstacles() {
  state.obstacles.forEach((obstacle) => {
    const topHeight = lanes[obstacle.holeLane] - 58;
    const bottomY = lanes[obstacle.holeLane] + 58;
    ctx.fillStyle = obstacle.tint;
    ctx.shadowBlur = 16;
    ctx.shadowColor = obstacle.tint;
    ctx.fillRect(obstacle.x, 0, obstacle.width, topHeight);
    ctx.fillRect(obstacle.x, bottomY, obstacle.width, canvas.height - bottomY);
    ctx.shadowBlur = 0;
  });
}

function drawPickups() {
  state.pickups.forEach((pickup) => {
    const y = lanes[pickup.lane];
    ctx.save();
    ctx.translate(pickup.x, y);
    ctx.rotate(pickup.pulse * 0.7);
    ctx.strokeStyle = pickup.kind === 'boost' ? '#b5ff67' : '#53f6ff';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 14;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i;
      const r = i % 2 === 0 ? 14 : 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  });
}

function drawParticles() {
  state.particles.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.fillRect(p.x, p.y, p.size, p.size);
    ctx.globalAlpha = 1;
  });
}

function drawHud() {
  ctx.fillStyle = 'rgba(5,8,20,.72)';
  ctx.fillRect(24, 20, 310, 102);
  ctx.strokeStyle = 'rgba(83,246,255,.4)';
  ctx.strokeRect(24, 20, 310, 102);

  ctx.fillStyle = '#effdff';
  ctx.font = '700 20px Trebuchet MS';
  ctx.fillText(`得分 ${Math.floor(state.score)}`, 42, 52);
  ctx.fillText(`连击 x${state.combo}`, 42, 82);
  ctx.fillText(`失误 ${state.lives}`, 195, 82);
  ctx.fillStyle = '#c8fbff';
  ctx.font = '600 16px Trebuchet MS';
  ctx.fillText(`脉冲 ${Math.floor(state.speed)} bpm`, 195, 52);

  ctx.fillStyle = 'rgba(255,255,255,.1)';
  ctx.fillRect(42, 94, 250, 12);
  ctx.fillStyle = state.energy > 45 ? '#b5ff67' : '#ffb347';
  ctx.fillRect(42, 94, 250 * (state.energy / 100), 12);
}

function render() {
  drawTrack();
  drawObstacles();
  drawPickups();
  drawCourier();
  drawParticles();
  drawHud();

  if (!state.running) {
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.font = '600 18px Trebuchet MS';
    ctx.fillText('按空格也可开始 / 重开', 790, 44);
  }
}

function loop(now) {
  const dt = Math.min(0.033, (now - (state.lastTime || now)) / 1000);
  state.lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

resetGame();
state.running = false;
requestAnimationFrame(loop);
