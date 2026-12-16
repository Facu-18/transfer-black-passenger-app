const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function loadPolicy() {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/components/glass/glassPolicy.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports });
  return module.exports;
}

const ALL_READY = {
  nativeAvailable: true,
  liquidGlassAvailable: true,
  apiAvailable: true,
  reduceTransparency: false,
};

test('glass is used only when every native check passes and transparency is allowed', () => {
  const { canUseGlass } = loadPolicy();
  assert.equal(canUseGlass(ALL_READY), true);
});

test('any missing native piece falls back to the opaque bar', () => {
  const { canUseGlass } = loadPolicy();
  assert.equal(canUseGlass({ ...ALL_READY, nativeAvailable: false }), false);
  assert.equal(canUseGlass({ ...ALL_READY, liquidGlassAvailable: false }), false);
  assert.equal(canUseGlass({ ...ALL_READY, apiAvailable: false }), false);
});

test('reduce transparency turns the glass off', () => {
  const { canUseGlass } = loadPolicy();
  assert.equal(canUseGlass({ ...ALL_READY, reduceTransparency: true }), false);
});
