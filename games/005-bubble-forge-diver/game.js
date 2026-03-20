const arena = document.getElementById('arena');
const intro = document.getElementById('intro');
const startBtn = document.getElementById('startBtn');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');
const modalBtn = document.getElementById('modalBtn');
const levelLabel = document.getElementById('levelLabel');
const forgeLabel = document.getElementById('forgeLabel');
const forgeTarget = document.getElementById('forgeTarget');
const oxygenLabel = document.getElementById('oxygenLabel');

const levels = [
  { forges: [[960, 170], [960, 540]], bubbles: [[220, 560], [320, 450]], eels: [[600, 240, 120], [660, 520, -110]], oxygen: 100 },
  { forges: [[980, 140], [980, 360], [980, 580]], bubbles: [[180, 600], [260, 420], [280, 220]], eels: [[540, 160, 140], [620, 360, -130], [700, 560, 120]], oxygen: 98 },
  { forges: [[930, 180], [1030, 360], [930, 540]], bubbles: [[180, 620], [220, 420], [260, 220]], eels: [[560, 260, 160], [760, 460, -145]], oxygen: 95 },
  { forges: [[900, 130], [1000, 280], [900, 430], [1000, 580]], bubbles: [[170, 620], [240, 500], [230, 340], [190, 180]], eels: [[560, 170, 180], [630, 390, -150], [740, 580, 150]], oxygen: 94 },
  { forges: [[1020, 120], [930, 260], [1020, 420], [930, 580]], bubbles: [[150, 610], [220, 470], [260, 320], [220, 170]], eels: [[510, 120, 170], [640, 300, -170], [560, 540, 150], [790, 420, -130]], oxygen: 92 },
  { forges: [[930, 130], [1020, 250], [930, 390], [1020, 510], [930, 630]], bubbles: [[160, 620], [230, 520], [260, 410], [250, 300], [180, 170]], eels: [[480, 140, 180], [580, 260, -170], [680, 380, 165], [780, 520, -160]], oxygen: 90 },
  { forges: [[900, 130], [1000, 230], [900, 360], [1000, 490], [900, 620]], bubbles: [[140, 620], [200, 520], [260, 400], [230, 280], [190, 160]], eels: [[480, 100, 185], [560, 250, -180], [660, 410, 175], [760, 570, -170], [700, 210, 160]], oxygen: 88 },
  { forges: [[960, 110], [900, 240], [1020, 360], [900, 490], [960, 620]], bubbles: [[120, 620], [180, 520], [240, 430], [200, 300], [160, 170]], eels: [[450, 120, 190], [550, 240, -190], [650, 360, 180], [750, 510, -175], [830, 220, 165]], oxygen: 86 }
];

const state = {
  running: false,
  level: 0,
  diver: { x: 120, y: 360, vx: 0, vy: 0 },
  bubbles: [],
  forges: [],
  eels: [],
  pulses: [],
  lit: 0,
  oxygen: 100,
  keys: new Set(),
  waitAction: null,
  last: 0
};

function spawnEntity(className) {
  const el = document.createElement('div');
  el.className = `entity ${className}`;
  arena.appendChild(el);
  return el;
}

function loadLevel(index) {
  arena.innerHTML = '';
  state.level = index;
  state.diver = { x: 120, y: 360, vx: 0, vy: 0, el: spawnEntity('diver') };
  const data = levels[index];
  state.bubbles = data.bubbles.map((pos, i) => ({ x: pos[0], y: pos[1], vx: 40 + i * 10, vy: -18, filled: false, el: spawnEntity('bubble'), oreColor: ['#ffc56e','#77ffe2','#ff7bb5','#8bc4ff','#d49dff'][i % 5] }));
  state.bubbles.forEach(b => b.el.style.setProperty('--ore-color', b.oreColor));
  state.forges = data.forges.map(pos => ({ x: pos[0], y: pos[1], active: false, el: spawnEntity('forge') }));
  state.eels = data.eels.map(e => ({ x: e[0], y: e[1], speed: e[2], baseY: e[1], wave: Math.random() * Math.PI * 2, el: spawnEntity('eel') }));
  state.pulses = [];
  state.lit = 0;
  state.oxygen = data.oxygen;
  levelLabel.textContent = String(index + 1);
  forgeLabel.textContent = '0';
  forgeTarget.textContent = String(state.forges.length);
  oxygenLabel.textContent = String(data.oxygen);
  render();
}

function showModal(title, text, label, action) {
  modalTitle.textContent = title;
  modalText.textContent = text;
  modalBtn.textContent = label;
  modal.classList.remove('hidden');
  state.running = false;
  state.waitAction = action;
}

function pulse() {
  if (!state.running) return;
  const p = { x: state.diver.x + 30, y: state.diver.y, life: 0.45, el: spawnEntity('pulse') };
  state.pulses.push(p);
  for (const bubble of state.bubbles) {
    if (bubble.filled) continue;
    const dx = bubble.x - state.diver.x;
    const dy = bubble.y - state.diver.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 140) {
      bubble.vx += (dx / Math.max(1, dist)) * 120;
      bubble.vy += (dy / Math.max(1, dist)) * 120 - 80;
    }
  }
}

function fail(reason) {
  showModal('深潜失败', reason, '重开本关', () => {
    loadLevel(state.level);
    resume();
  });
}

function completeLevel() {
  if (state.level === levels.length - 1) {
    showModal('全熔炉点亮', '8 座深海工坊全部重启，矿核熔炼恢复。', '再潜一次', () => {
      loadLevel(0);
      resume();
    });
  } else {
    showModal('工坊稳定', `第 ${state.level + 1} 关熔炉全部点亮。`, '下一关', () => {
      loadLevel(state.level + 1);
      resume();
    });
  }
}

function update(dt) {
  const ax = (state.keys.has('ArrowRight') ? 1 : 0) - (state.keys.has('ArrowLeft') ? 1 : 0);
  const ay = (state.keys.has('ArrowDown') ? 1 : 0) - (state.keys.has('ArrowUp') ? 1 : 0);
  state.diver.vx = ax * 240;
  state.diver.vy = ay * 220;
  state.diver.x = Math.max(40, Math.min(1140, state.diver.x + state.diver.vx * dt));
  state.diver.y = Math.max(90, Math.min(660, state.diver.y + state.diver.vy * dt));

  state.oxygen = Math.max(0, state.oxygen - (3 + state.level * 0.3) * dt);
  if (state.oxygen <= 0) {
    fail('氧气耗尽，潜航员被迫返航。');
    return;
  }

  for (const bubble of state.bubbles) {
    if (bubble.filled) continue;
    bubble.vy -= 28 * dt;
    bubble.x += bubble.vx * dt;
    bubble.y += bubble.vy * dt;
    bubble.vx *= 0.994;
    bubble.vy *= 0.992;

    if (bubble.x < 44 || bubble.x > 1156) bubble.vx *= -0.85;
    if (bubble.y < 100) bubble.vy = Math.abs(bubble.vy) * 0.55;
    if (bubble.y > 650) bubble.vy *= -0.82;
    bubble.x = Math.max(44, Math.min(1156, bubble.x));
    bubble.y = Math.max(100, Math.min(650, bubble.y));

    for (const forge of state.forges) {
      if (forge.active) continue;
      if (Math.hypot(bubble.x - forge.x, bubble.y - forge.y) < 52) {
        forge.active = true;
        forge.el.classList.add('active');
        bubble.filled = true;
        bubble.el.remove();
        state.lit += 1;
        forgeLabel.textContent = String(state.lit);
        if (state.lit >= state.forges.length) {
          completeLevel();
          return;
        }
      }
    }
  }

  for (const eel of state.eels) {
    eel.wave += dt * 2.4;
    eel.x += eel.speed * dt;
    eel.y = eel.baseY + Math.sin(eel.wave) * 36;
    if (eel.x < 80 || eel.x > 1120) eel.speed *= -1;

    if (Math.hypot(eel.x - state.diver.x, eel.y - state.diver.y) < 60) {
      fail('被荧电鳗撞击，潜航服受损。');
      return;
    }
    for (const bubble of state.bubbles) {
      if (!bubble.filled && Math.hypot(eel.x - bubble.x, eel.y - bubble.y) < 56) {
        bubble.vx += eel.speed > 0 ? 150 : -150;
        bubble.vy += 80;
      }
    }
  }

  state.pulses = state.pulses.filter(p => {
    p.life -= dt;
    if (p.life <= 0) { p.el.remove(); return false; }
    return true;
  });

  oxygenLabel.textContent = String(Math.ceil(state.oxygen));
}

function render() {
  state.diver.el.style.left = `${state.diver.x}px`;
  state.diver.el.style.top = `${state.diver.y}px`;
  state.diver.el.style.transform = `translate(-50%, -50%) scaleX(${state.diver.vx < 0 ? -1 : 1})`;

  for (const bubble of state.bubbles) {
    if (bubble.filled) continue;
    bubble.el.style.left = `${bubble.x}px`;
    bubble.el.style.top = `${bubble.y}px`;
  }
  for (const forge of state.forges) {
    forge.el.style.left = `${forge.x}px`;
    forge.el.style.top = `${forge.y}px`;
  }
  for (const eel of state.eels) {
    eel.el.style.left = `${eel.x}px`;
    eel.el.style.top = `${eel.y}px`;
    eel.el.style.transform = `translate(-50%, -50%) scaleX(${eel.speed > 0 ? 1 : -1})`;
  }
  for (const pulse of state.pulses) {
    pulse.el.style.left = `${pulse.x}px`;
    pulse.el.style.top = `${pulse.y}px`;
  }
}

function loop(time) {
  if (!state.running) return;
  const dt = Math.min(0.033, (time - state.last) / 1000 || 0.016);
  state.last = time;
  update(dt);
  render();
  if (state.running) requestAnimationFrame(loop);
}

function resume() {
  modal.classList.add('hidden');
  state.last = performance.now();
  state.running = true;
  requestAnimationFrame(loop);
}

startBtn.addEventListener('click', () => {
  intro.classList.add('hidden');
  loadLevel(0);
  resume();
});
modalBtn.addEventListener('click', () => {
  const action = state.waitAction;
  state.waitAction = null;
  if (action) action();
});

document.addEventListener('keydown', (event) => {
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(event.code)) event.preventDefault();
  if (event.code === 'Space' && !event.repeat) pulse();
  state.keys.add(event.code);
});
document.addEventListener('keyup', (event) => state.keys.delete(event.code));
window.addEventListener('blur', () => state.keys.clear());
