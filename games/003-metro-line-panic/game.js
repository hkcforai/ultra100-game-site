const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const intro = document.getElementById('intro');
const startBtn = document.getElementById('startBtn');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');
const modalBtn = document.getElementById('modalBtn');

const COLORS = {
  red: '#ff5f73',
  blue: '#53c7ff',
  green: '#68f0b0',
  gold: '#ffd166',
  ink: '#0f2236',
  rail: '#8fa6bc',
  tunnel: '#1f3449'
};

const levels = [
  {
    duration: 56,
    nodes: [
      { id: 's1', x: 90, y: 180, type: 'spawn', color: 'red' },
      { id: 'j1', x: 280, y: 180, type: 'junction', options: ['a', 'b'] },
      { id: 'a', x: 520, y: 120, type: 'platform', gate: true },
      { id: 'b', x: 520, y: 280, type: 'platform', gate: true },
      { id: 'd1', x: 930, y: 120, type: 'goal', color: 'red' },
      { id: 'd2', x: 930, y: 280, type: 'goal', color: 'blue' },
      { id: 's2', x: 90, y: 540, type: 'spawn', color: 'blue' },
      { id: 'j2', x: 280, y: 540, type: 'junction', options: ['c', 'd'] },
      { id: 'c', x: 520, y: 440, type: 'platform', gate: true },
      { id: 'd', x: 520, y: 620, type: 'platform', gate: true },
      { id: 'd3', x: 930, y: 440, type: 'goal', color: 'blue' },
      { id: 'd4', x: 930, y: 620, type: 'goal', color: 'red' }
    ],
    edges: {
      s1: ['j1'], s2: ['j2'],
      j1: ['a', 'b'], j2: ['c', 'd'],
      a: ['d1'], b: ['d2'], c: ['d3'], d: ['d4']
    },
    trains: [
      { start: 0, color: 'red', from: 's1' },
      { start: 8, color: 'blue', from: 's2' },
      { start: 16, color: 'blue', from: 's1' },
      { start: 25, color: 'red', from: 's2' }
    ],
    target: 4
  },
  {
    duration: 60,
    nodes: [
      { id: 's1', x: 90, y: 200, type: 'spawn', color: 'gold' },
      { id: 's2', x: 90, y: 520, type: 'spawn', color: 'green' },
      { id: 'j1', x: 260, y: 200, type: 'junction', options: ['m1', 'm2'] },
      { id: 'j2', x: 260, y: 520, type: 'junction', options: ['m2', 'm3'] },
      { id: 'm1', x: 470, y: 110, type: 'platform', gate: true },
      { id: 'm2', x: 470, y: 360, type: 'platform', gate: true },
      { id: 'm3', x: 470, y: 610, type: 'platform', gate: true },
      { id: 'j3', x: 710, y: 230, type: 'junction', options: ['g1', 'g2'] },
      { id: 'j4', x: 710, y: 490, type: 'junction', options: ['g2', 'g3'] },
      { id: 'g1', x: 1000, y: 120, type: 'goal', color: 'gold' },
      { id: 'g2', x: 1000, y: 360, type: 'goal', color: 'green' },
      { id: 'g3', x: 1000, y: 600, type: 'goal', color: 'gold' }
    ],
    edges: {
      s1: ['j1'], s2: ['j2'],
      j1: ['m1', 'm2'], j2: ['m2', 'm3'],
      m1: ['j3'], m2: ['j3', 'j4'], m3: ['j4'],
      j3: ['g1', 'g2'], j4: ['g2', 'g3']
    },
    trains: [
      { start: 0, color: 'gold', from: 's1' },
      { start: 7, color: 'green', from: 's2' },
      { start: 15, color: 'gold', from: 's2' },
      { start: 24, color: 'green', from: 's1' },
      { start: 33, color: 'gold', from: 's1' }
    ],
    target: 5
  },
  {
    duration: 62,
    nodes: [
      { id: 's1', x: 90, y: 160, type: 'spawn', color: 'red' },
      { id: 's2', x: 90, y: 360, type: 'spawn', color: 'blue' },
      { id: 's3', x: 90, y: 560, type: 'spawn', color: 'green' },
      { id: 'j1', x: 270, y: 160, type: 'junction', options: ['m1', 'm2'] },
      { id: 'j2', x: 270, y: 360, type: 'junction', options: ['m2', 'm3'] },
      { id: 'j3', x: 270, y: 560, type: 'junction', options: ['m3', 'm4'] },
      { id: 'm1', x: 500, y: 100, type: 'platform', gate: true },
      { id: 'm2', x: 500, y: 250, type: 'platform', gate: true },
      { id: 'm3', x: 500, y: 470, type: 'platform', gate: true },
      { id: 'm4', x: 500, y: 620, type: 'platform', gate: true },
      { id: 'j4', x: 760, y: 180, type: 'junction', options: ['g1', 'g2'] },
      { id: 'j5', x: 760, y: 500, type: 'junction', options: ['g2', 'g3'] },
      { id: 'g1', x: 1030, y: 110, type: 'goal', color: 'red' },
      { id: 'g2', x: 1030, y: 360, type: 'goal', color: 'blue' },
      { id: 'g3', x: 1030, y: 610, type: 'goal', color: 'green' }
    ],
    edges: {
      s1: ['j1'], s2: ['j2'], s3: ['j3'],
      j1: ['m1', 'm2'], j2: ['m2', 'm3'], j3: ['m3', 'm4'],
      m1: ['j4'], m2: ['j4'], m3: ['j5'], m4: ['j5'],
      j4: ['g1', 'g2'], j5: ['g2', 'g3']
    },
    trains: [
      { start: 0, color: 'red', from: 's1' },
      { start: 6, color: 'blue', from: 's2' },
      { start: 12, color: 'green', from: 's3' },
      { start: 20, color: 'green', from: 's1' },
      { start: 28, color: 'blue', from: 's3' },
      { start: 36, color: 'red', from: 's2' }
    ],
    target: 6
  },
  {
    duration: 66,
    nodes: [
      { id: 's1', x: 90, y: 180, type: 'spawn', color: 'gold' },
      { id: 's2', x: 90, y: 520, type: 'spawn', color: 'red' },
      { id: 'j1', x: 260, y: 180, type: 'junction', options: ['m1', 'm2'] },
      { id: 'j2', x: 260, y: 520, type: 'junction', options: ['m2', 'm3'] },
      { id: 'm1', x: 430, y: 120, type: 'platform', gate: true },
      { id: 'm2', x: 430, y: 360, type: 'platform', gate: true },
      { id: 'm3', x: 430, y: 600, type: 'platform', gate: true },
      { id: 'j3', x: 650, y: 120, type: 'junction', options: ['n1', 'n2'] },
      { id: 'j4', x: 650, y: 600, type: 'junction', options: ['n2', 'n3'] },
      { id: 'n1', x: 840, y: 120, type: 'platform', gate: true },
      { id: 'n2', x: 840, y: 360, type: 'platform', gate: true },
      { id: 'n3', x: 840, y: 600, type: 'platform', gate: true },
      { id: 'g1', x: 1070, y: 120, type: 'goal', color: 'gold' },
      { id: 'g2', x: 1070, y: 360, type: 'goal', color: 'red' },
      { id: 'g3', x: 1070, y: 600, type: 'goal', color: 'gold' }
    ],
    edges: {
      s1: ['j1'], s2: ['j2'],
      j1: ['m1', 'm2'], j2: ['m2', 'm3'],
      m1: ['j3'], m2: ['j3', 'j4'], m3: ['j4'],
      j3: ['n1', 'n2'], j4: ['n2', 'n3'],
      n1: ['g1'], n2: ['g2'], n3: ['g3']
    },
    trains: [
      { start: 0, color: 'gold', from: 's1' },
      { start: 8, color: 'red', from: 's2' },
      { start: 16, color: 'gold', from: 's2' },
      { start: 24, color: 'red', from: 's1' },
      { start: 33, color: 'gold', from: 's1' },
      { start: 43, color: 'red', from: 's2' }
    ],
    target: 6
  },
  {
    duration: 68,
    nodes: [
      { id: 's1', x: 90, y: 140, type: 'spawn', color: 'red' },
      { id: 's2', x: 90, y: 360, type: 'spawn', color: 'blue' },
      { id: 's3', x: 90, y: 580, type: 'spawn', color: 'green' },
      { id: 'j1', x: 250, y: 140, type: 'junction', options: ['m1', 'm2'] },
      { id: 'j2', x: 250, y: 360, type: 'junction', options: ['m2', 'm3'] },
      { id: 'j3', x: 250, y: 580, type: 'junction', options: ['m3', 'm4'] },
      { id: 'm1', x: 430, y: 80, type: 'platform', gate: true },
      { id: 'm2', x: 430, y: 250, type: 'platform', gate: true },
      { id: 'm3', x: 430, y: 470, type: 'platform', gate: true },
      { id: 'm4', x: 430, y: 640, type: 'platform', gate: true },
      { id: 'j4', x: 650, y: 170, type: 'junction', options: ['n1', 'n2'] },
      { id: 'j5', x: 650, y: 530, type: 'junction', options: ['n2', 'n3'] },
      { id: 'n1', x: 850, y: 110, type: 'platform', gate: true },
      { id: 'n2', x: 850, y: 360, type: 'platform', gate: true },
      { id: 'n3', x: 850, y: 610, type: 'platform', gate: true },
      { id: 'g1', x: 1080, y: 110, type: 'goal', color: 'red' },
      { id: 'g2', x: 1080, y: 360, type: 'goal', color: 'blue' },
      { id: 'g3', x: 1080, y: 610, type: 'goal', color: 'green' }
    ],
    edges: {
      s1: ['j1'], s2: ['j2'], s3: ['j3'],
      j1: ['m1', 'm2'], j2: ['m2', 'm3'], j3: ['m3', 'm4'],
      m1: ['j4'], m2: ['j4'], m3: ['j5'], m4: ['j5'],
      j4: ['n1', 'n2'], j5: ['n2', 'n3'],
      n1: ['g1'], n2: ['g2'], n3: ['g3']
    },
    trains: [
      { start: 0, color: 'red', from: 's1' },
      { start: 5, color: 'blue', from: 's2' },
      { start: 10, color: 'green', from: 's3' },
      { start: 18, color: 'blue', from: 's1' },
      { start: 27, color: 'green', from: 's2' },
      { start: 36, color: 'red', from: 's3' },
      { start: 46, color: 'blue', from: 's2' }
    ],
    target: 7
  },
  {
    duration: 72,
    nodes: [
      { id: 's1', x: 90, y: 180, type: 'spawn', color: 'gold' },
      { id: 's2', x: 90, y: 520, type: 'spawn', color: 'green' },
      { id: 'j1', x: 220, y: 180, type: 'junction', options: ['m1', 'm2'] },
      { id: 'j2', x: 220, y: 520, type: 'junction', options: ['m3', 'm4'] },
      { id: 'm1', x: 390, y: 100, type: 'platform', gate: true },
      { id: 'm2', x: 390, y: 270, type: 'platform', gate: true },
      { id: 'm3', x: 390, y: 450, type: 'platform', gate: true },
      { id: 'm4', x: 390, y: 620, type: 'platform', gate: true },
      { id: 'j3', x: 600, y: 200, type: 'junction', options: ['n1', 'n2'] },
      { id: 'j4', x: 600, y: 520, type: 'junction', options: ['n2', 'n3'] },
      { id: 'n1', x: 800, y: 110, type: 'platform', gate: true },
      { id: 'n2', x: 800, y: 360, type: 'platform', gate: true },
      { id: 'n3', x: 800, y: 610, type: 'platform', gate: true },
      { id: 'j5', x: 970, y: 230, type: 'junction', options: ['g1', 'g2'] },
      { id: 'j6', x: 970, y: 490, type: 'junction', options: ['g2', 'g3'] },
      { id: 'g1', x: 1110, y: 110, type: 'goal', color: 'gold' },
      { id: 'g2', x: 1110, y: 360, type: 'goal', color: 'green' },
      { id: 'g3', x: 1110, y: 610, type: 'goal', color: 'gold' }
    ],
    edges: {
      s1: ['j1'], s2: ['j2'],
      j1: ['m1', 'm2'], j2: ['m3', 'm4'],
      m1: ['j3'], m2: ['j3'], m3: ['j4'], m4: ['j4'],
      j3: ['n1', 'n2'], j4: ['n2', 'n3'],
      n1: ['j5'], n2: ['j5', 'j6'], n3: ['j6'],
      j5: ['g1', 'g2'], j6: ['g2', 'g3']
    },
    trains: [
      { start: 0, color: 'gold', from: 's1' },
      { start: 6, color: 'green', from: 's2' },
      { start: 14, color: 'gold', from: 's2' },
      { start: 22, color: 'green', from: 's1' },
      { start: 30, color: 'gold', from: 's1' },
      { start: 39, color: 'green', from: 's2' },
      { start: 49, color: 'gold', from: 's2' }
    ],
    target: 7
  },
  {
    duration: 74,
    nodes: [
      { id: 's1', x: 90, y: 150, type: 'spawn', color: 'red' },
      { id: 's2', x: 90, y: 360, type: 'spawn', color: 'blue' },
      { id: 's3', x: 90, y: 570, type: 'spawn', color: 'green' },
      { id: 'j1', x: 220, y: 150, type: 'junction', options: ['m1', 'm2'] },
      { id: 'j2', x: 220, y: 360, type: 'junction', options: ['m2', 'm3'] },
      { id: 'j3', x: 220, y: 570, type: 'junction', options: ['m3', 'm4'] },
      { id: 'm1', x: 380, y: 90, type: 'platform', gate: true },
      { id: 'm2', x: 380, y: 250, type: 'platform', gate: true },
      { id: 'm3', x: 380, y: 470, type: 'platform', gate: true },
      { id: 'm4', x: 380, y: 630, type: 'platform', gate: true },
      { id: 'j4', x: 560, y: 120, type: 'junction', options: ['n1', 'n2'] },
      { id: 'j5', x: 560, y: 600, type: 'junction', options: ['n2', 'n3'] },
      { id: 'n1', x: 730, y: 100, type: 'platform', gate: true },
      { id: 'n2', x: 730, y: 360, type: 'platform', gate: true },
      { id: 'n3', x: 730, y: 620, type: 'platform', gate: true },
      { id: 'j6', x: 900, y: 200, type: 'junction', options: ['g1', 'g2'] },
      { id: 'j7', x: 900, y: 520, type: 'junction', options: ['g2', 'g3'] },
      { id: 'g1', x: 1090, y: 100, type: 'goal', color: 'red' },
      { id: 'g2', x: 1090, y: 360, type: 'goal', color: 'blue' },
      { id: 'g3', x: 1090, y: 620, type: 'goal', color: 'green' }
    ],
    edges: {
      s1: ['j1'], s2: ['j2'], s3: ['j3'],
      j1: ['m1', 'm2'], j2: ['m2', 'm3'], j3: ['m3', 'm4'],
      m1: ['j4'], m2: ['j4'], m3: ['j5'], m4: ['j5'],
      j4: ['n1', 'n2'], j5: ['n2', 'n3'],
      n1: ['j6'], n2: ['j6', 'j7'], n3: ['j7'],
      j6: ['g1', 'g2'], j7: ['g2', 'g3']
    },
    trains: [
      { start: 0, color: 'red', from: 's1' },
      { start: 5, color: 'blue', from: 's2' },
      { start: 10, color: 'green', from: 's3' },
      { start: 17, color: 'red', from: 's2' },
      { start: 24, color: 'green', from: 's1' },
      { start: 32, color: 'blue', from: 's3' },
      { start: 41, color: 'green', from: 's2' },
      { start: 51, color: 'red', from: 's3' }
    ],
    target: 8
  },
  {
    duration: 78,
    nodes: [
      { id: 's1', x: 90, y: 150, type: 'spawn', color: 'gold' },
      { id: 's2', x: 90, y: 360, type: 'spawn', color: 'blue' },
      { id: 's3', x: 90, y: 570, type: 'spawn', color: 'red' },
      { id: 'j1', x: 220, y: 150, type: 'junction', options: ['m1', 'm2'] },
      { id: 'j2', x: 220, y: 360, type: 'junction', options: ['m2', 'm3'] },
      { id: 'j3', x: 220, y: 570, type: 'junction', options: ['m3', 'm4'] },
      { id: 'm1', x: 370, y: 90, type: 'platform', gate: true },
      { id: 'm2', x: 370, y: 250, type: 'platform', gate: true },
      { id: 'm3', x: 370, y: 470, type: 'platform', gate: true },
      { id: 'm4', x: 370, y: 630, type: 'platform', gate: true },
      { id: 'j4', x: 530, y: 120, type: 'junction', options: ['n1', 'n2'] },
      { id: 'j5', x: 530, y: 600, type: 'junction', options: ['n2', 'n3'] },
      { id: 'n1', x: 690, y: 100, type: 'platform', gate: true },
      { id: 'n2', x: 690, y: 360, type: 'platform', gate: true },
      { id: 'n3', x: 690, y: 620, type: 'platform', gate: true },
      { id: 'j6', x: 850, y: 170, type: 'junction', options: ['o1', 'o2'] },
      { id: 'j7', x: 850, y: 550, type: 'junction', options: ['o2', 'o3'] },
      { id: 'o1', x: 990, y: 100, type: 'platform', gate: true },
      { id: 'o2', x: 990, y: 360, type: 'platform', gate: true },
      { id: 'o3', x: 990, y: 620, type: 'platform', gate: true },
      { id: 'g1', x: 1120, y: 100, type: 'goal', color: 'gold' },
      { id: 'g2', x: 1120, y: 360, type: 'goal', color: 'blue' },
      { id: 'g3', x: 1120, y: 620, type: 'goal', color: 'red' }
    ],
    edges: {
      s1: ['j1'], s2: ['j2'], s3: ['j3'],
      j1: ['m1', 'm2'], j2: ['m2', 'm3'], j3: ['m3', 'm4'],
      m1: ['j4'], m2: ['j4'], m3: ['j5'], m4: ['j5'],
      j4: ['n1', 'n2'], j5: ['n2', 'n3'],
      n1: ['j6'], n2: ['j6', 'j7'], n3: ['j7'],
      j6: ['o1', 'o2'], j7: ['o2', 'o3'],
      o1: ['g1'], o2: ['g2'], o3: ['g3']
    },
    trains: [
      { start: 0, color: 'gold', from: 's1' },
      { start: 4, color: 'blue', from: 's2' },
      { start: 8, color: 'red', from: 's3' },
      { start: 15, color: 'blue', from: 's1' },
      { start: 22, color: 'red', from: 's2' },
      { start: 30, color: 'gold', from: 's3' },
      { start: 38, color: 'red', from: 's1' },
      { start: 47, color: 'gold', from: 's2' },
      { start: 57, color: 'blue', from: 's3' }
    ],
    target: 9
  }
];

const state = {
  running: false,
  level: 0,
  cursor: 0,
  time: 0,
  selectedNodes: [],
  liveTrains: [],
  spawned: [],
  delivered: 0,
  target: 0,
  waitAction: null,
  lastFrame: 0,
  keys: new Set()
};

function cloneLevel(level) {
  return {
    ...level,
    nodes: level.nodes.map(node => ({ ...node, index: node.options ? 0 : undefined, open: node.gate ? true : undefined })),
    trains: level.trains.map(train => ({ ...train }))
  };
}

let activeLevel = cloneLevel(levels[0]);

function getNode(id) { return activeLevel.nodes.find(node => node.id === id); }

function loadLevel(index) {
  state.level = index;
  state.time = 0;
  state.cursor = 0;
  state.liveTrains = [];
  state.spawned = [];
  state.delivered = 0;
  activeLevel = cloneLevel(levels[index]);
  state.target = activeLevel.target;
  state.selectedNodes = activeLevel.nodes.filter(node => node.type === 'junction' || node.gate);
}

function nextNodeId(node) {
  if (node.type === 'junction') return node.options[node.index];
  return activeLevel.edges[node.id]?.[0] || null;
}

function spawnTrains() {
  for (const train of activeLevel.trains) {
    if (state.spawned.includes(train)) continue;
    if (state.time >= train.start) {
      state.spawned.push(train);
      const spawn = getNode(train.from);
      const next = activeLevel.edges[train.from][0];
      state.liveTrains.push({
        color: train.color,
        segmentStart: spawn,
        segmentEnd: getNode(next),
        progress: 0,
        speed: 0.28 + state.level * 0.018,
        cooldown: 0
      });
    }
  }
}

function crash(reason) {
  state.running = false;
  showModal('线路瘫痪', reason, '重开本关', () => {
    loadLevel(state.level);
    resume();
  });
}

function showModal(title, text, label, action) {
  modalTitle.textContent = title;
  modalText.textContent = text;
  modalBtn.textContent = label;
  modal.classList.remove('hidden');
  state.waitAction = action;
}

function resume() {
  modal.classList.add('hidden');
  state.lastFrame = performance.now();
  state.running = true;
  requestAnimationFrame(loop);
}

modalBtn.addEventListener('click', () => {
  const action = state.waitAction;
  state.waitAction = null;
  if (action) action();
});

function update(dt) {
  state.time += dt;
  spawnTrains();

  for (const train of state.liveTrains) {
    train.progress += train.speed * dt;
    if (train.progress >= 1) {
      const current = train.segmentEnd;
      if (current.type === 'goal') {
        if (current.color === train.color) {
          train.done = true;
          state.delivered += 1;
        } else {
          crash('有列车开进错误终点。');
          return;
        }
      } else if (current.gate && !current.open) {
        train.progress = 0.96;
      } else {
        const nextId = nextNodeId(current);
        if (!nextId) {
          crash('线路断开，列车被困在区间。');
          return;
        }
        train.segmentStart = current;
        train.segmentEnd = getNode(nextId);
        train.progress = 0;
      }
    }
  }

  for (let i = 0; i < state.liveTrains.length; i += 1) {
    for (let j = i + 1; j < state.liveTrains.length; j += 1) {
      const a = state.liveTrains[i];
      const b = state.liveTrains[j];
      if (a.done || b.done) continue;
      if (a.segmentStart.id === b.segmentStart.id && a.segmentEnd.id === b.segmentEnd.id && Math.abs(a.progress - b.progress) < 0.12) {
        crash('两列车在同一区间相撞。');
        return;
      }
      if (a.segmentEnd.id === b.segmentEnd.id && a.progress > 0.88 && b.progress > 0.88) {
        crash('同一节点同时进站，站台过载。');
        return;
      }
    }
  }

  state.liveTrains = state.liveTrains.filter(train => !train.done);

  if (state.delivered >= state.target) {
    state.running = false;
    if (state.level === levels.length - 1) {
      showModal('全城畅通', '8 个城市调度场景全部通过，通勤系统恢复稳定。', '重新调度', () => {
        loadLevel(0);
        resume();
      });
    } else {
      showModal('调度成功', `第 ${state.level + 1} 站已稳定运行。`, '下一关', () => {
        loadLevel(state.level + 1);
        resume();
      });
    }
    return;
  }

  if (state.time >= activeLevel.duration) {
    crash('班次时间耗尽，目标列车未全部送达。');
  }
}

function drawRail(a, b) {
  ctx.strokeStyle = COLORS.rail;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = '#20384f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function drawNode(node, selected) {
  const radius = node.type === 'junction' ? 18 : node.type === 'goal' ? 22 : node.type === 'spawn' ? 16 : 20;
  ctx.fillStyle = selected ? '#ffffff' : '#d7e6f3';
  ctx.beginPath();
  ctx.arc(node.x, node.y, radius + (selected ? 6 : 0), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = node.color ? COLORS[node.color] : COLORS.ink;
  ctx.beginPath();
  ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (node.type === 'junction') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    const target = getNode(node.options[node.index]);
    ctx.beginPath();
    ctx.moveTo(node.x, node.y);
    ctx.lineTo(node.x + (target.x - node.x) * 0.38, node.y + (target.y - node.y) * 0.38);
    ctx.stroke();
  }

  if (node.gate) {
    ctx.fillStyle = node.open ? '#6fffb5' : '#ff846e';
    ctx.fillRect(node.x - 11, node.y - 6, 22, 12);
  }
}

function drawTrain(train) {
  const x = train.segmentStart.x + (train.segmentEnd.x - train.segmentStart.x) * train.progress;
  const y = train.segmentStart.y + (train.segmentEnd.y - train.segmentStart.y) * train.progress;
  const angle = Math.atan2(train.segmentEnd.y - train.segmentStart.y, train.segmentEnd.x - train.segmentStart.x);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = COLORS[train.color];
  ctx.fillRect(-18, -11, 36, 22);
  ctx.fillStyle = '#f3faff';
  ctx.fillRect(-10, -7, 14, 14);
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10273f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  for (const [fromId, list] of Object.entries(activeLevel.edges)) {
    const from = getNode(fromId);
    for (const toId of list) drawRail(from, getNode(toId));
  }

  activeLevel.nodes.forEach((node, index) => drawNode(node, state.cursor === index));
  state.liveTrains.forEach(drawTrain);

  ctx.fillStyle = '#f0f7ff';
  ctx.font = '700 24px Inter';
  ctx.fillText(`关卡 ${state.level + 1}/8`, 34, 42);
  ctx.fillText(`已送达 ${state.delivered}/${state.target}`, 240, 42);
  ctx.fillText(`剩余 ${Math.max(0, Math.ceil(activeLevel.duration - state.time))}s`, 470, 42);
  ctx.fillStyle = '#87a7c3';
  ctx.font = '600 16px Inter';
  ctx.fillText('白圈=当前选中控制器', 34, 68);
}

function loop(time) {
  if (!state.running) return;
  const dt = Math.min(0.033, (time - state.lastFrame) / 1000 || 0.016);
  state.lastFrame = time;
  update(dt);
  render();
  if (state.running) requestAnimationFrame(loop);
}

function moveCursor(delta) {
  const total = activeLevel.nodes.length;
  state.cursor = (state.cursor + delta + total) % total;
}

function toggleCurrent() {
  const node = activeLevel.nodes[state.cursor];
  if (!node) return;
  if (node.type === 'junction') node.index = (node.index + 1) % node.options.length;
  if (node.gate) node.open = !node.open;
}

function startGame() {
  intro.classList.add('hidden');
  loadLevel(0);
  render();
  resume();
}

startBtn.addEventListener('click', startGame);
document.addEventListener('keydown', (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Enter"].includes(event.code)) event.preventDefault();
  if (intro.classList.contains('hidden') === false && event.code === 'Enter') startGame();
  if (!state.running) return;
  if (event.repeat && ["Space"].includes(event.code)) return;
  if (event.code === 'ArrowLeft' || event.code === 'ArrowUp') moveCursor(-1);
  if (event.code === 'ArrowRight' || event.code === 'ArrowDown') moveCursor(1);
  if (event.code === 'Space') toggleCurrent();
});

window.addEventListener('blur', () => state.keys.clear());
render();
