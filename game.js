'use strict';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = W * DPR;
canvas.height = H * DPR;
ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

const COLORS = {
  bg: '#181512', grid: '#231e18', wood: '#c9a26b', woodDark: '#8a6d45',
  ink: '#1b1815', paper: '#e9e2d1', muted: '#9b8d79',
  brass: '#d9b26b', teal: '#79c7b5', red: '#d8614c'
};
const TAU = Math.PI * 2;
const MOVE = 210;
const DASH_SPEED = 620;
const DASH_TIME = 0.18;
const FLASH_COST = 20;
const FLASH_CHARGE = 9;
const DASH_COST = 35;
const DASH_CHARGE = 7;
const RAIL_Y = 430;
const GEAR_Y = 238;

const LEVELS = [
  {
    name: 'Calm Bench',
    hint: 'Move to a gear. Flash Space while the pointer crosses the teal arc.',
    gears: [
      { x: 260, angle: 0.4, speed: 1.05, gap: 1.25, frozen: false },
      { x: 700, angle: 2.6, speed: 1.25, gap: 1.2, frozen: false }
    ],
    strings: []
  },
  {
    name: 'Tension Bench',
    hint: 'Strings snap across the rail. Dash through them; flash on narrow arcs.',
    gears: [
      { x: 180, angle: 0.2, speed: 1.7, gap: 0.78, frozen: false },
      { x: 480, angle: 2.2, speed: 2.0, gap: 0.72, frozen: false },
      { x: 780, angle: 4.0, speed: 1.8, gap: 0.8, frozen: false }
    ],
    strings: [
      { x: 340, min: 300, max: 450, dir: 1, speed: 78 },
      { x: 630, min: 590, max: 740, dir: -1, speed: 92 }
    ]
  }
];

const dom = {
  level: document.getElementById('level'),
  frozen: document.getElementById('frozen'),
  time: document.getElementById('time'),
  score: document.getElementById('score'),
  flashBar: document.getElementById('flashBar'),
  dashBar: document.getElementById('dashBar'),
  health: document.getElementById('health'),
  message: document.getElementById('message'),
  restart: document.getElementById('restart')
};
const input = { left: false, right: false, flash: false, dash: false };
let levelIndex = 0;
let level = null;
let player = null;
let runState = 'play';
let score = 0;
let elapsed = 0;
let levelTime = 0;
let health = 3;
let frozenCount = 0;
let flashBattery = 100;
let dashBattery = 100;
let banner = { text: '', timer: 0 };
let particles = [];
let shake = 0;
let accumulator = 0;
let lastTime = 0;
let paused = false;
let hudClock = 0;
let audio = null;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return String(m).padStart(2, '0') + ':' + s.toFixed(1).padStart(4, '0');
}
function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function setMessage(text) {
  dom.message.textContent = text;
  dom.message.classList.toggle('alert', /miss|hit|low|fail|lost/i.test(text));
}

function loadLevel(index) {
  levelIndex = index;
  level = LEVELS[index];
  levelTime = 0;
  health = 3;
  frozenCount = 0;
  flashBattery = 100;
  dashBattery = 100;
  runState = 'play';
  particles = [];
  shake = 0;
  banner = { text: level.name, timer: 1.8 };
  player = { x: 60, w: 24, h: 36, vx: 0, invuln: 0, dash: 0, facing: 1 };
  level.gears.forEach((gear, i) => {
    gear.frozen = false;
    gear.gapWidth = gear.gap;
    gear.gapCenter = gear.angle + Math.PI * (i + 1) / 2;
  });
  setMessage(level.hint);
  syncHud();
}

function restartLevel() { loadLevel(levelIndex); }
function startRun() { score = 0; elapsed = 0; loadLevel(0); }

function syncHud() {
  dom.level.textContent = (levelIndex + 1) + ' / 2';
  dom.frozen.textContent = frozenCount + ' / ' + level.gears.length;
  dom.time.textContent = formatTime(elapsed);
  dom.score.textContent = String(score).padStart(4, '0');
  dom.flashBar.style.width = flashBattery + '%';
  dom.dashBar.style.width = dashBattery + '%';
  dom.health.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const bar = document.createElement('i');
    if (i >= health) bar.className = 'empty';
    dom.health.appendChild(bar);
  }
}
function ensureAudio() {
  if (!audio) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) audio = new AudioCtor();
  }
  if (audio && audio.state === 'suspended') audio.resume();
}

function playTone(kind) {
  if (!audio) return;
  const presets = {
    freeze: [740, 0.1, 'sine', 0.045],
    miss: [150, 0.08, 'square', 0.025],
    dash: [380, 0.09, 'triangle', 0.03],
    hit: [120, 0.18, 'sawtooth', 0.05],
    clear: [560, 0.2, 'triangle', 0.05]
  };
  const p = presets[kind];
  if (!p) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = p[2];
  osc.frequency.setValueAtTime(p[0], audio.currentTime);
  gain.gain.setValueAtTime(p[3], audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + p[1]);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + p[1]);
}

const KEY_MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const action = KEY_MAP[event.code];
  if (action) { event.preventDefault(); input[action] = true; }
  if (event.code === 'Space') { event.preventDefault(); if (!input.flash) flashStrobe(); input.flash = true; }
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') { event.preventDefault(); if (!input.dash) tryDash(); input.dash = true; }
  if (event.code === 'KeyR') restartLevel();
});

window.addEventListener('keyup', (event) => {
  const action = KEY_MAP[event.code];
  if (action) { event.preventDefault(); input[action] = false; }
  if (event.code === 'Space') input.flash = false;
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.dash = false;
});

window.addEventListener('blur', () => {
  input.left = false;
  input.right = false;
  input.flash = false;
  input.dash = false;
  paused = true;
});
window.addEventListener('focus', () => { paused = false; });

for (const button of document.querySelectorAll('[data-key]')) {
  const action = button.dataset.key;
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    ensureAudio();
    button.setPointerCapture(event.pointerId);
    input[action] = true;
    if (action === 'flash') flashStrobe();
    if (action === 'dash') tryDash();
  });
  button.addEventListener('pointerup', () => { input[action] = false; });
  button.addEventListener('pointercancel', () => { input[action] = false; });
}
canvas.addEventListener('pointerdown', () => flashStrobe());
dom.restart.addEventListener('click', restartLevel);

function nearestGear() {
  let best = null;
  let distance = 110;
  for (const gear of level.gears) {
    const d = Math.abs(player.x + player.w / 2 - gear.x);
    if (d < distance && !gear.frozen) { distance = d; best = gear; }
  }
  return best;
}
function tryDash() {
  if (runState !== 'play' || dashBattery < DASH_COST || player.dash > 0) return;
  dashBattery -= DASH_COST;
  player.dash = DASH_TIME;
  if (input.left && !input.right) player.facing = -1;
  if (input.right && !input.left) player.facing = 1;
  playTone('dash');
  setMessage('Dash active - strings cannot catch you.');
}

function flashStrobe() {
  if (runState !== 'play') return;
  if (flashBattery < FLASH_COST) { setMessage('Flash battery too low. Wait for recharge.'); return; }
  const gear = nearestGear();
  if (!gear) { setMessage('Move closer to an unfrozen gear.'); return; }
  flashBattery -= FLASH_COST;
  const diff = Math.abs(angleDiff(gear.angle, gear.gapCenter));
  if (diff <= gear.gapWidth / 2) {
    gear.frozen = true;
    frozenCount++;
    score += 400;
    playTone('freeze');
    setMessage('Gear frozen. ' + frozenCount + ' of ' + level.gears.length + '.');
    for (let i = 0; i < 12; i++) {
      particles.push({
        x: gear.x, y: GEAR_Y,
        vx: (Math.random() - 0.5) * 180, vy: (Math.random() - 0.5) * 180,
        life: 0.4, max: 0.4, size: 2 + Math.random() * 2, color: COLORS.teal
      });
    }
    if (frozenCount === level.gears.length) completeLevel();
  } else {
    flashBattery = Math.max(0, flashBattery - 6);
    gear.speed = Math.min(gear.speed + 0.05, 3);
    playTone('miss');
    setMessage('Missed the arc. Gear speed increased slightly.');
  }
}

function takeHit() {
  if (runState !== 'play' || player.invuln > 0 || player.dash > 0) return;
  health--;
  player.invuln = 1.3;
  player.x = 60;
  shake = 1;
  playTone('hit');
  if (health <= 0) {
    runState = 'fail';
    setMessage('String tension snapped. Press R to retry.');
  } else {
    setMessage('String hit. Dash through them next time.');
  }
}

function updateMovement(dt) {
  if (runState !== 'play') return;
  const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const speed = player.dash > 0 ? DASH_SPEED : MOVE;
  player.vx = direction * speed;
  if (direction !== 0) player.facing = direction;
  player.x = clamp(player.x + player.vx * dt, 0, W - player.w);
  player.dash = Math.max(0, player.dash - dt);
  player.invuln = Math.max(0, player.invuln - dt);
  flashBattery = clamp(flashBattery + FLASH_CHARGE * dt, 0, 100);
  dashBattery = clamp(dashBattery + DASH_CHARGE * dt, 0, 100);
}

function updateWorld(dt) {
  for (const gear of level.gears) {
    if (!gear.frozen) gear.angle = (gear.angle + gear.speed * dt) % TAU;
  }
  for (const string of level.strings) {
    string.x += string.dir * string.speed * dt;
    if (string.x <= string.min) { string.x = string.min; string.dir = 1; }
    if (string.x >= string.max) { string.x = string.max; string.dir = -1; }
    const barrier = { x: string.x - 3, y: 390, w: 6, h: 78 };
    if (player.dash <= 0 && player.invuln <= 0 &&
        player.x < barrier.x + barrier.w && player.x + player.w > barrier.x) {
      takeHit();
    }
  }
}

function completeLevel() {
  score += 1200 + Math.max(0, Math.round(200 - levelTime * 8));
  playTone('clear');
  if (levelIndex === 0) {
    loadLevel(1);
    setMessage('Second bench. Narrow arcs, live strings.');
  } else {
    runState = 'complete';
    setMessage('Both benches tuned. Press R to run again.');
  }
}