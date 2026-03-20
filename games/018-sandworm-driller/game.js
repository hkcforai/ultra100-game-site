const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const depthValue = document.getElementById('depthValue');
const oreValue = document.getElementById('oreValue');
const heatValue = document.getElementById('heatValue');
const fuelValue = document.getElementById('fuelValue');
const startScreen = document.getElementById('startScreen');
const endScreen = document.getElementById('endScreen');
const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');
const resultTitle = document.getElementById('resultTitle');
const resultText = document.getElementById('resultText');
const messageBar = document.getElementById('messageBar');

const world = { width: 1180, height: 620, surface: 78 };
const keys = new Set();
let state = createGame();
let animationId = 0;
let lastTime = 0;
let messageTimer = 0;

function createGame() {
  return {
    running: false,
    distance: 0,
    ore: 0,
    oreCapacity: 16,
    fuel: 100,
    heat: 0,
    score: 0,
    unlockIndex: 0,
    unlocked: [],
    drill: {
      x: world.width / 2,
      y: world.surface + 20,
      radius: 18,
      speed: 170,
      surfaceSpeed: 110,
      cooldown: 0,
    },
    rocks: [],
    ores: [],
    sandworms: [],
    particles: [],
    surfaceDepotGlow: 0,
    cameraShake: 0,
    spawnBudget: 0,
    depthBands: [140, 320, 520, 760],
    upgrades: [
      { depth: 120, label: '解锁宽幅冷却鳍片', effect: (s) => { s.drill.speed += 10; } },
      { depth: 280, label: '解锁增压油泵', effect: (s) => { s.oreCapacity += 6; } },
      { depth: 470, label: '解锁玄铁钻头', effect: (s) => { s.drill.radius = 20; } },
      { depth: 700, label: '解锁急救散热液', effect: (s) => { s.fuel = Math.min(100, s.fuel + 30); } },
      { depth: 980, label: '沙海已进入狂暴层', effect: (s) => { s.drill.speed += 18; } },
    ],
  };
}

function beginGame() {
  state = createGame();
  state.running = true;
  startScreen.classList.remove('visible');
  endScreen.classList.remove('visible');
  flashMessage('钻机下井，先收矿再回地表补给');
  cancelAnimationFrame(animationId);
  lastTime = 0;
  loop(0);
}

function flashMessage(text) {
  messageBar.textContent = text;
  messageBar.classList.add('visible');
  messageTimer = 2.3;
}

function spawnLayerObjects() {
  while (state.rocks.length < 14) {
    state.rocks.push({
      x: 80 + Math.random() * (world.width - 160),
      y: world.surface + 80 + Math.random() * (world.height - world.surface - 70),
      r: 18 + Math.random() * 24,
      hue: 20 + Math.random() * 18,
    });
  }
  while (state.ores.length < 12) {
    state.ores.push({
      x: 60 + Math.random() * (world.width - 120),
      y: world.surface + 70 + Math.random() * (world.height - world.surface - 60),
      r: 8 + Math.random() * 8,
      grade: 1 + Math.floor(Math.random() * 3),
      bob: Math.random() * Math.PI * 2,
    });
  }
  const desiredWorms = 2 + Math.floor(state.distance / 280);
  while (state.sandworms.length < Math.min(7, desiredWorms)) {
    const dir = Math.random() > 0.5 ? 1 : -1;
    state.sandworms.push({
      x: dir > 0 ? -60 : world.width + 60,
      y: world.surface + 120 + Math.random() * (world.height - world.surface - 130),
      dir,
      speed: 70 + Math.random() * 40 + state.distance * 0.02,
      amp: 18 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      length: 4 + Math.floor(Math.random() * 4),
    });
  }
}

function update(dt) {
  const s = state;
  if (!s.running) return;

  if (messageTimer > 0) {
    messageTimer -= dt;
    if (messageTimer <= 0) messageBar.classList.remove('visible');
  }

  spawnLayerObjects();

  const moveX = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
  const moveY = (keys.has('ArrowDown') || keys.has('s') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('w') ? 1 : 0);

  const speed = s.drill.y <= world.surface + 6 ? s.drill.surfaceSpeed : s.drill.speed;
  s.drill.x += moveX * speed * dt;
  s.drill.y += moveY * speed * dt;
  s.drill.x = Math.max(40, Math.min(world.width - 40, s.drill.x));
  s.drill.y = Math.max(32, Math.min(world.height - 36, s.drill.y));

  const underground = s.drill.y > world.surface + 3;
  if (underground && (moveX || moveY)) {
    s.fuel -= (5.5 + s.ore * 0.03) * dt;
    s.heat += (7 + Math.abs(moveX) * 1.5 + Math.abs(moveY) * 2) * dt;
    s.distance = Math.max(s.distance, s.drill.y - world.surface);
    s.score += 10 * dt;
    for (let i = 0; i < 2; i++) {
      s.particles.push({
        x: s.drill.x,
        y: s.drill.y + 8,
        vx: (Math.random() - 0.5) * 90,
        vy: 50 + Math.random() * 70,
        life: 0.4 + Math.random() * 0.35,
      });
    }
  } else {
    s.heat -= 16 * dt;
    s.fuel = Math.min(100, s.fuel + 4 * dt);
  }

  if (s.drill.y <= world.surface + 4 && s.ore > 0) {
    s.score += s.ore * 45;
    s.fuel = Math.min(100, s.fuel + 28);
    s.heat = Math.max(0, s.heat - 34);
    flashMessage(`已回收 ${s.ore} 单位矿石，补给完成`);
    s.ore = 0;
    s.surfaceDepotGlow = 1;
  }

  s.surfaceDepotGlow = Math.max(0, s.surfaceDepotGlow - dt);
  s.heat = Math.max(0, Math.min(100, s.heat));
  s.fuel = Math.max(0, Math.min(100, s.fuel));

  for (const rock of s.rocks) {
    const dx = s.drill.x - rock.x;
    const dy = s.drill.y - rock.y;
    if (Math.hypot(dx, dy) < rock.r + s.drill.radius) {
      s.heat += 20 * dt;
      s.cameraShake = Math.max(s.cameraShake, 0.25);
      s.drill.x += Math.sign(dx || 1) * 60 * dt;
      s.drill.y += Math.sign(dy || 1) * 60 * dt;
    }
  }

  s.ores = s.ores.filter((ore) => {
    ore.bob += dt * 2;
    if (Math.hypot(s.drill.x - ore.x, s.drill.y - ore.y) < ore.r + s.drill.radius + 2) {
      if (s.ore < s.oreCapacity) {
        s.ore += ore.grade;
        s.score += ore.grade * 18;
        s.heat += 3.5;
        flashMessage(`采到 ${ore.grade} 级矿芯`);
        return false;
      }
    }
    return true;
  });

  s.sandworms = s.sandworms.filter((worm) => {
    worm.x += worm.dir * worm.speed * dt;
    worm.phase += dt * 2.4;
    if (worm.x < -100 || worm.x > world.width + 100) return false;

    for (let i = 0; i < worm.length; i++) {
      const segmentX = worm.x - worm.dir * i * 26;
      const segmentY = worm.y + Math.sin(worm.phase - i * 0.65) * worm.amp;
      if (Math.hypot(s.drill.x - segmentX, s.drill.y - segmentY) < s.drill.radius + 14) {
        endGame('钻机被沙虫撕碎', `最终深度 ${Math.floor(s.distance)}m，累计积分 ${Math.floor(s.score)}。`);
      }
    }
    return true;
  });

  s.particles = s.particles.filter((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    return p.life > 0;
  });

  while (s.unlockIndex < s.upgrades.length && s.distance >= s.upgrades[s.unlockIndex].depth) {
    const upgrade = s.upgrades[s.unlockIndex++];
    upgrade.effect(s);
    s.unlocked.push(upgrade.label);
    flashMessage(upgrade.label);
  }

  s.cameraShake = Math.max(0, s.cameraShake - dt * 1.8);

  if (s.heat >= 100) endGame('耐热层失效', `热量超限，钻探深度 ${Math.floor(s.distance)}m。`);
  if (s.fuel <= 0) endGame('燃料耗尽', `燃料耗尽，钻机停在 ${Math.floor(s.distance)}m。`);

  depthValue.textContent = `${Math.floor(s.distance)}m`;
  oreValue.textContent = `${s.ore} / ${s.oreCapacity}`;
  heatValue.textContent = `${Math.floor(s.heat)}%`;
  fuelValue.textContent = `${Math.floor(s.fuel)}%`;
}

function draw() {
  const s = state;
  const shake = s.cameraShake > 0 ? (Math.random() - 0.5) * 8 * s.cameraShake : 0;
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.translate(shake, 0);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, world.surface);
  skyGrad.addColorStop(0, '#f7d18d');
  skyGrad.addColorStop(1, '#eaa65c');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, world.width, world.surface);

  ctx.fillStyle = `rgba(255, 227, 173, ${0.15 + s.surfaceDepotGlow * 0.35})`;
  ctx.fillRect(world.width / 2 - 92, 14, 184, world.surface - 26);
  ctx.fillStyle = '#5c2e11';
  ctx.fillRect(world.width / 2 - 54, 12, 108, 54);
  ctx.fillStyle = '#f7d48b';
  ctx.font = '700 16px Trebuchet MS';
  ctx.fillText('补给井口', world.width / 2 - 30, 44);

  const sandGrad = ctx.createLinearGradient(0, world.surface, 0, world.height);
  sandGrad.addColorStop(0, '#ba7435');
  sandGrad.addColorStop(0.4, '#6e3a18');
  sandGrad.addColorStop(1, '#24110b');
  ctx.fillStyle = sandGrad;
  ctx.fillRect(0, world.surface, world.width, world.height - world.surface);

  for (let y = world.surface + 34; y < world.height; y += 44) {
    ctx.strokeStyle = `rgba(255, 214, 151, ${0.05 + (y / world.height) * 0.06})`;
    ctx.beginPath();
    ctx.moveTo(0, y + Math.sin(y * 0.03) * 6);
    ctx.bezierCurveTo(world.width * 0.25, y - 16, world.width * 0.75, y + 16, world.width, y + Math.cos(y * 0.02) * 8);
    ctx.stroke();
  }

  for (const rock of s.rocks) {
    ctx.fillStyle = `hsl(${rock.hue} 35% ${18 + rock.r * 0.35}%)`;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.stroke();
  }

  for (const ore of s.ores) {
    const pulse = 1 + Math.sin(ore.bob) * 0.15;
    ctx.fillStyle = ['#e0a437', '#7ed6ff', '#ff7ec9'][ore.grade - 1];
    ctx.beginPath();
    ctx.arc(ore.x, ore.y, ore.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.stroke();
  }

  for (const worm of s.sandworms) {
    for (let i = worm.length - 1; i >= 0; i--) {
      const segmentX = worm.x - worm.dir * i * 26;
      const segmentY = worm.y + Math.sin(worm.phase - i * 0.65) * worm.amp;
      ctx.fillStyle = i === 0 ? '#ff7057' : `rgba(201, 99, 63, ${0.92 - i * 0.08})`;
      ctx.beginPath();
      ctx.arc(segmentX, segmentY, 16 - i * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const p of s.particles) {
    ctx.fillStyle = `rgba(255, 214, 133, ${p.life * 1.8})`;
    ctx.fillRect(p.x, p.y, 4, 4);
  }

  ctx.save();
  ctx.translate(s.drill.x, s.drill.y);
  ctx.fillStyle = '#f6d99e';
  ctx.beginPath();
  ctx.arc(0, 0, s.drill.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e3815';
  ctx.fillRect(-12, -10, 24, 20);
  ctx.fillStyle = '#f46b33';
  ctx.beginPath();
  ctx.moveTo(0, s.drill.radius + 2);
  ctx.lineTo(-10, 8);
  ctx.lineTo(10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 245, 217, 0.85)';
  ctx.font = '700 14px Trebuchet MS';
  ctx.fillText(`积分 ${Math.floor(s.score)}`, 24, world.height - 22);
  ctx.fillText(`升级 ${s.unlocked.length}`, 150, world.height - 22);

  ctx.restore();
}

function loop(ts) {
  if (!state || !state.running) {
    draw();
    return;
  }
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.033, (ts - lastTime) / 1000);
  lastTime = ts;
  update(dt);
  draw();
  animationId = requestAnimationFrame(loop);
}

function endGame(title, text) {
  if (!state.running) return;
  state.running = false;
  resultTitle.textContent = title;
  resultText.textContent = `${text} 已解锁模块 ${state.unlocked.length} 项。`;
  endScreen.classList.add('visible');
}

window.addEventListener('keydown', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
  if (["w", "a", "s", "d", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) {
    keys.add(key);
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
});
window.addEventListener('blur', () => keys.clear());

startButton.addEventListener('click', beginGame);
restartButton.addEventListener('click', beginGame);

draw();