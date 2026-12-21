const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function load(file) {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/utils', file), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports;
}

const { searchProgress, DEFAULT_SEARCH_WINDOW_MS } = load('search-progress.ts');
const { routeFitKey } = load('route-fit-key.ts');

const start = new Date('2026-12-21T10:00:00.000Z');
const end = new Date('2026-12-21T10:10:00.000Z');
const at = (minutes) => new Date(start.getTime() + minutes * 60_000);

test('con la ventana del backend avanza segun el tiempo transcurrido', () => {
  assert.equal(searchProgress({ searchingAt: start, searchExpiresAt: end, fallbackStart: at(3), now: at(5) }), 0.5);
});

test('nunca pasa de 1 ni baja de 0', () => {
  assert.equal(searchProgress({ searchingAt: start, searchExpiresAt: end, fallbackStart: start, now: at(25) }), 1);
  assert.equal(searchProgress({ searchingAt: start, searchExpiresAt: end, fallbackStart: start, now: at(-2) }), 0);
});

test('sin datos del backend usa el inicio local y la ventana por defecto de 10 minutos', () => {
  assert.equal(DEFAULT_SEARCH_WINDOW_MS, 10 * 60_000);
  assert.equal(searchProgress({ searchingAt: null, searchExpiresAt: null, fallbackStart: start, now: at(2.5) }), 0.25);
});

test('con searchingAt pero sin vencimiento suma la ventana por defecto', () => {
  assert.equal(searchProgress({ searchingAt: start, searchExpiresAt: null, fallbackStart: at(4), now: at(1) }), 0.1);
});

test('una ventana invalida (vence antes de empezar) no divide por cero', () => {
  assert.equal(searchProgress({ searchingAt: end, searchExpiresAt: start, fallbackStart: start, now: at(5) }), 1);
});

test('routeFitKey: mismo contenido en otro array da la misma firma', () => {
  const a = [{ latitude: -31.4, longitude: -64.1 }, { latitude: -31.41, longitude: -64.12 }];
  const b = a.map((point) => ({ ...point }));
  assert.equal(routeFitKey(a), routeFitKey(b));
});

test('routeFitKey: otra ruta (otro destino o mas puntos) cambia la firma', () => {
  const a = [{ latitude: -31.4, longitude: -64.1 }, { latitude: -31.41, longitude: -64.12 }];
  assert.notEqual(routeFitKey(a), routeFitKey([a[0], { latitude: -31.5, longitude: -64.12 }]));
  assert.notEqual(routeFitKey(a), routeFitKey([a[0], { latitude: -31.405, longitude: -64.11 }, a[1]]));
});
