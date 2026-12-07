'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { harness } = require('./harness');

const h = harness();
vm.createContext(h.sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8'), h.sandbox, { filename: 'game.js' });
h.tick(30);
vm.runInContext('input.right = true; flashStrobe(); tryDash();', h.sandbox);
h.tick(120);
vm.runInContext('input.right = false; restartLevel();', h.sandbox);
h.tick(30);
const state = vm.runInContext('({ level: levelIndex, health, x: player.x, flash: flashBattery })', h.sandbox);
if (state.level !== 0 || state.health !== 3 || state.x !== 60 || state.flash < 90) {
  throw new Error('Restart failed: ' + JSON.stringify(state));
}
console.log('smoke ok - flash, dash, movement and restart');
