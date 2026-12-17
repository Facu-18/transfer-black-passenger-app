const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function loadPickFareCode() {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/utils/default-fare.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports.pickFareCode;
}

const pickFareCode = loadPickFareCode();
const prioridad = { code: 'prioridad', routePreference: 'fastest' };
const estandar = { code: 'estandar', routePreference: 'shortest' };

test('Estandar queda elegida por defecto aunque venga despues de Prioridad', () => {
  assert.equal(pickFareCode([prioridad, estandar], null), 'estandar');
});

test('al recotizar se conserva la tarifa que eligio el pasajero', () => {
  assert.equal(pickFareCode([prioridad, estandar], 'prioridad'), 'prioridad');
});

test('si la elegida ya no se ofrece, vuelve a Estandar', () => {
  assert.equal(pickFareCode([prioridad, estandar], 'comfort'), 'estandar');
});

test('sin Estandar (backend anterior o sin ruta mas corta) queda la primera', () => {
  assert.equal(pickFareCode([prioridad], null), 'prioridad');
});

test('sin tarifas no hay seleccion', () => {
  assert.equal(pickFareCode([], null), null);
});
