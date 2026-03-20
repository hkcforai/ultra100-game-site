const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');

const keys = new Set();
const lighthouse = { x: 180, y: 320, angle: -0.15, sweep: Math.PI / 7, power: 250 };
const harbor = { x: 980, y: 330, radius: 52 };
let level = 1;
let running = false;
let wonGame = false;
let state;

function createLevelData(index) {
  const shipCount = 2 + Math.floor((index - 1) / 2);
  const rocks = [];
  for (let i = 0; i < 3 + index; i++) {
    rocks.push({
      x: 380 + i * 80 + (i % 2) * 28,
      y: 110 + ((i * 137 + index * 43) % 380),
      r: 24 + (i % 3) * 8,
    });
  }
  const ships = [];
  for (let i = 0; i < shipCount; i++) {
    ships.push({
      x: 40,
      y: 120 + i * (360 / Math.max(1, shipCount - 1)) + ((i % 2) * 46),
      vx: 55 + index * 7,
      vy: (Math.random() - 0.5) * 16,
      rescued: false,
      sunk: false,
      trail: [],
    });
  }
  return { ships, rocks, time: 48 - Math.min(18, index * 2), gust: 14 + index * 4 };
}

function resetLevel() {
  state = createLevelData(level);
  lighthouse.angle = -0.2 + level * 0.03;
}

function startRun() {
  level = 1;
  wonGame = false;
  running = true;
  resetLevel();
  overlay.classList.add('hidden');
}

function openOverlay(title, text, buttonText = '重新开始') {
  overlay.classList.remove('hidden');
  overlay.querySelector('h1').textContent = title;
  overlay.querySelector('p').innerHTML = text;
  startBtn.textContent = buttonText;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "a", "d", " "].includes(key) || event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.preventDefault();
  if (!event.repeat) {
    if (key === ' ' && !running) startRun();
  }
  keys.add(key === 'arrowleft' ? 'arrowleft' : key === 'arrowright' ? 'arrowright' : key);
});
document.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key === 'arrowleft' ? 'arrowleft' : key === 'arrowright' ? 'arrowright' : key);
});
startBtn.addEventListener('click', startRun);

function update(dt) {
  if (!running) return;

  if (keys.has('arrowleft') || keys.has('a')) lighthouse.angle -= dt * 1.8;
  if (keys.has('arrowright') || keys.has('d')) lighthouse.angle += dt * 1.8;
  lighthouse.angle = Math.max(-1.25, Math.min(1.25, lighthouse.angle));

  state.time -= dt;
  if (state.time <= 0) {
    running = false;
    openOverlay('海雾吞没航线', `你停在第 <strong>${level}</strong> 关。调整更快一些，让每艘船都在风暴倒计时内入港。`);
    return;
  }

  const wind = Math.sin(performance.now() * 0.0018 + level) * state.gust;
  let rescuedCount = 0;

  for (const ship of state.ships) {
    if (ship.rescued || ship.sunk) continue;
    const dx = ship.x - lighthouse.x;
    const dy = ship.y - lighthouse.y;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const delta = Math.abs(normalizeAngle(ang - lighthouse.angle));
    const inBeam = delta < lighthouse.sweep && dist < lighthouse.power + level * 48;

    if (inBeam) {
      ship.vx += Math.cos(lighthouse.angle) * dt * 70;
      ship.vy += Math.sin(lighthouse.angle) * dt * 70;
    } else {
      ship.vx += dt * 18;
    }

    const harborDx = harbor.x - ship.x;
    const harborDy = harbor.y - ship.y;
    const harborDist = Math.hypot(harborDx, harborDy);
    ship.vx += (harborDx / harborDist) * dt * 8;
    ship.vy += (harborDy / harborDist) * dt * 8;
    ship.vy += wind * dt * 0.3;
    ship.vx *= 0.992;
    ship.vy *= 0.992;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    ship.trail.push({ x: ship.x, y: ship.y });
    if (ship.trail.length > 28) ship.trail.shift();

    for (const rock of state.rocks) {
      const rx = ship.x - rock.x;
      const ry = ship.y - rock.y;
      if (rx * rx + ry * ry < (rock.r + 12) ** 2) {
        ship.sunk = true;
      }
    }

    if (ship.x < 0 || ship.y < 0 || ship.y > canvas.height) ship.sunk = true;
    if (harborDist < harbor.radius) ship.rescued = true;
    if (ship.rescued) rescuedCount += 1;
    if (ship.sunk) {
      running = false;
      openOverlay('护航失败', `第 <strong>${level}</strong> 关有船触礁或失联。重新布光，别让船头贴着礁群走。`);
      return;
    }
  }

  if (rescuedCount === state.ships.length) {
    if (level >= 8) {
      running = false;
      wonGame = true;
      openOverlay('全域通航', '8 个风暴夜全部护航成功。你已经把这座灯塔点成了海上的活地图。', '再巡一次');
    } else {
      level += 1;
      resetLevel();
    }
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#334d63');
  sky.addColorStop(0.4, '#183549');
  sky.addColorStop(1, '#09131c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `rgba(240,250,255,${0.03 + i * 0.01})`;
    ctx.beginPath();
    const base = 120 + i * 80;
    for (let x = 0; x <= canvas.width; x += 12) {
      const y = base + Math.sin(x * 0.012 + i * 0.8 + performance.now() * 0.0012) * (7 + i * 2);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawBeam() {
  ctx.save();
  ctx.translate(lighthouse.x, lighthouse.y);
  const beam = ctx.createRadialGradient(0, 0, 0, 0, 0, lighthouse.power + level * 48);
  beam.addColorStop(0, 'rgba(255,245,190,.4)');
  beam.addColorStop(0.3, 'rgba(250,246,214,.22)');
  beam.addColorStop(1, 'rgba(250,246,214,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, lighthouse.power + level * 48, lighthouse.angle - lighthouse.sweep, lighthouse.angle + lighthouse.sweep);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawScene() {
  drawBackground();
  drawBeam();

  ctx.fillStyle = '#d6c7aa';
  ctx.beginPath();
  ctx.moveTo(0, 540);
  ctx.lineTo(220, 470);
  ctx.lineTo(270, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(219, 232, 239, .85)';
  ctx.fillRect(lighthouse.x - 20, lighthouse.y - 120, 40, 140);
  ctx.fillStyle = '#f8f0c6';
  ctx.beginPath();
  ctx.arc(lighthouse.x, lighthouse.y - 120, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8ec3de';
  ctx.beginPath();
  ctx.arc(harbor.x, harbor.y, harbor.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16374a';
  ctx.font = '700 18px Georgia';
  ctx.fillText('港口', harbor.x - 20, harbor.y + 6);

  for (const rock of state.rocks) {
    ctx.fillStyle = '#52626d';
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const ship of state.ships) {
    if (ship.sunk) continue;
    if (ship.trail.length > 1) {
      ctx.strokeStyle = 'rgba(230,246,255,.26)';
      ctx.beginPath();
      ship.trail.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(Math.atan2(ship.vy, ship.vx));
    ctx.fillStyle = ship.rescued ? '#9fdcb2' : '#f8fbff';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -8);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(233,246,255,.18)';
  ctx.fillRect(24, 22, 320, 88);
  ctx.strokeStyle = 'rgba(233,246,255,.34)';
  ctx.strokeRect(24, 22, 320, 88);
  ctx.fillStyle = '#f4fbff';
  ctx.font = '700 22px Georgia';
  ctx.fillText(`第 ${level} 关`, 42, 56);
  ctx.fillText(`剩余 ${state.time.toFixed(1)}s`, 42, 88);
  ctx.font = '600 18px Georgia';
  const done = state.ships.filter((s) => s.rescued).length;
  ctx.fillText(`护航 ${done}/${state.ships.length}`, 190, 56);
  ctx.fillText(`风压 ${state.gust}`, 190, 88);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  if (!state) resetLevel();
  drawScene();
  requestAnimationFrame(loop);
}
resetLevel();
openOverlay('风暴玻灯塔', '用 <strong>← / →</strong> 或 <strong>A / D</strong> 旋转主光束，为迷航船开一条不撞礁的安全线。按空格也可开局。', '开始游戏');
requestAnimationFrame(loop);
