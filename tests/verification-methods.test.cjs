const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function load() {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/utils/verification-methods.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports;
}

const { canVerifyBySms } = load();

test('con celular cargado y sin verificar se ofrece verificar por SMS', () => {
  assert.equal(canVerifyBySms({ phone: '+5493515550199', phoneVerified: false }), true);
});

test('sin celular solo queda el correo', () => {
  assert.equal(canVerifyBySms({ phone: null, phoneVerified: false }), false);
  assert.equal(canVerifyBySms({ phone: '  ', phoneVerified: false }), false);
});

test('con el celular ya verificado no se ofrece de nuevo', () => {
  assert.equal(canVerifyBySms({ phone: '+5493515550199', phoneVerified: true }), false);
});

test('sin usuario no se ofrece', () => {
  assert.equal(canVerifyBySms(null), false);
});
