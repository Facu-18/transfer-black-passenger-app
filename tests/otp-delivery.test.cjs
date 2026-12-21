const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function load() {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/utils/otp-delivery.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports;
}

const { otpDeliveryProgress } = load();

test('recien enviado la barra arranca vacia', () => {
  assert.equal(otpDeliveryProgress(60, 60), 0);
});

test('avanza a medida que corre la espera para reenviar', () => {
  assert.equal(otpDeliveryProgress(30, 60), 0.5);
  assert.equal(otpDeliveryProgress(15, 60), 0.75);
});

test('terminada la espera queda llena', () => {
  assert.equal(otpDeliveryProgress(0, 60), 1);
});

test('valores fuera de rango no rompen la barra', () => {
  assert.equal(otpDeliveryProgress(90, 60), 0);
  assert.equal(otpDeliveryProgress(-5, 60), 1);
  assert.equal(otpDeliveryProgress(10, 0), 1);
});
