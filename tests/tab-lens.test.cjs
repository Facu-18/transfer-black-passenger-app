const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function loadLens() {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/components/navigation/tabLens.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports });
  return module.exports;
}

/** Five tabs of 60 px: the bar is 300 px wide and starts at page x = 20. */
function setup({ index = 0, accept = true } = {}) {
  const { createTabLens } = loadLens();
  const events = { offset: [], hover: [], lift: [], settle: [], select: [] };
  const lens = createTabLens({
    onOffset: (x) => events.offset.push(x),
    onHover: (i) => events.hover.push(i),
    onLift: (active) => events.lift.push(active),
    onSettle: (i) => events.settle.push(i),
    onSelect: (i) => {
      events.select.push(i);
      return accept;
    },
  });
  lens.sync({ index, count: 5, width: 300 });
  return { lens, events };
}

test('only horizontal drags after a touch are captured', () => {
  const { lens } = setup();
  assert.equal(lens.shouldCapture(20, 0), false, 'no anchor yet');
  lens.anchor(0, 30, 50);
  assert.equal(lens.shouldCapture(5, 0), false, 'too short');
  assert.equal(lens.shouldCapture(12, 20), false, 'mostly vertical');
  assert.equal(lens.shouldCapture(12, 3), true);
});

test('dragging follows the finger and hovers tabs without navigating', () => {
  const { lens, events } = setup();
  lens.anchor(0, 30, 50); // finger at x = 30 inside the bar
  lens.begin(50);
  lens.move(170); // x = 150 -> tab 2
  lens.move(175); // still tab 2: no new hover event
  lens.move(290); // x = 270 -> tab 4
  assert.deepEqual([...events.lift], [true]);
  assert.deepEqual([...events.hover], [2, 4]);
  assert.deepEqual([...events.offset], [120, 125, 240], 'offset is clamped to width - cell');
  assert.deepEqual([...events.select], [], 'hovering never navigates');
});

test('releasing commits the hovered tab', () => {
  const { lens, events } = setup();
  lens.anchor(0, 30, 50);
  lens.begin(50);
  lens.move(170);
  lens.release();
  assert.deepEqual([...events.select], [2]);
  assert.deepEqual([...events.settle], [2]);
  assert.equal(events.hover.at(-1), null);
  assert.equal(events.lift.at(-1), false);
});

test('cancelling never navigates and settles on the current tab', () => {
  const { lens, events } = setup({ index: 1 });
  lens.anchor(1, 30, 110);
  lens.begin(110);
  lens.move(230);
  lens.cancel();
  assert.deepEqual([...events.select], []);
  assert.deepEqual([...events.settle], [1]);
  assert.equal(events.hover.at(-1), null);
  assert.equal(events.lift.at(-1), false);
});

test('a prevented navigation settles back on the current tab', () => {
  const { lens, events } = setup({ index: 0, accept: false });
  lens.anchor(0, 30, 50);
  lens.begin(50);
  lens.move(170);
  lens.release();
  assert.deepEqual([...events.select], [2]);
  assert.deepEqual([...events.settle], [0]);
});

test('a layout or tab change cancels an active drag', () => {
  const { lens, events } = setup();
  lens.anchor(0, 30, 50);
  lens.begin(50);
  lens.move(170);
  lens.sync({ index: 3, count: 5, width: 300 });
  assert.deepEqual([...events.select], []);
  assert.deepEqual([...events.settle], [3]);
  lens.move(290);
  assert.deepEqual([...events.hover], [2, null], 'moves after the cancel are ignored');
});
