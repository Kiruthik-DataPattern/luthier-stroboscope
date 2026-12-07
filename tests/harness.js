'use strict';

function makeElement(id) {
  return {
    id,
    textContent: '',
    innerHTML: '',
    className: '',
    classList: { toggle() {} },
    dataset: {},
    style: {},
    width: 960,
    height: 540,
    getContext() {
      return new Proxy({}, {
        get(target, key) { return key in target ? target[key] : () => {}; },
        set(target, key, value) { target[key] = value; return true; }
      });
    },
    appendChild() {},
    addEventListener() {},
    setPointerCapture() {}
  };
}

function harness() {
  const elements = new Map();
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeElement(id));
      return elements.get(id);
    },
    querySelectorAll() { return []; },
    createElement() { return makeElement('created'); }
  };
  const window = { addEventListener() {}, devicePixelRatio: 1 };
  let frame = null;
  let clock = 0;
  const sandbox = { document, window, console, requestAnimationFrame(callback) { frame = callback; } };
  return {
    elements,
    sandbox,
    tick(frames) {
      for (let i = 0; i < frames; i++) {
        clock += 1000 / 60;
        const callback = frame;
        frame = null;
        callback(clock);
      }
    }
  };
}

module.exports = { harness };
