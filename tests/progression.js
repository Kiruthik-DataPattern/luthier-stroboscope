'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { harness } = require('./harness');

const h = harness();
vm.createContext(h.sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8'), h.sandbox, { filename: 'game.js' });

function freezeAll() {
  const count = vm.runInContext('level.gears.length', h.sandbox);
  for (let i = 0; i < count; i++) {
    vm.runInContext(
      'player.x = level.gears[' + i + '].x - 12; flashBattery = 100; level.gears[' + i + '].angle = level.gears[' + i + '].gapCenter; flashStrobe();',
      h.sandbox
    );
  }
}

h.tick(10);
freezeAll();
if (h.elements.get('level').textContent !== '2 / 2') throw new Error('Level 1 did not clear');
h.tick(10);
freezeAll();
if (!h.elements.get('message').textContent.includes('Both benches tuned')) throw new Error('Completion missing');
console.log('progression ok - both benches cleared by timed flashes');
