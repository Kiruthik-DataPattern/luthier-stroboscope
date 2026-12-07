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