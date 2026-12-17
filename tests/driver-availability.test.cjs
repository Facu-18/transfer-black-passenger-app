const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function load(relativePath) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports;
}

const availability = load('src/presentation/utils/driver-availability.ts');
const reserved = { id: 'd1', displayName: 'Juan P.' };

test('reservado activado sin su chofer: se muestra la reasignacion', () => {
  assert.equal(availability.isReassigningDriver({ status: 'searching', reservedDriver: reserved, driver: null }), true);
  assert.equal(availability.REASSIGNING_DRIVER_TITLE, 'Estamos asignando un nuevo conductor para tu viaje');
});

test('busqueda comun, reservado sin activar o ya asignado: no es reasignacion', () => {
  assert.equal(availability.isReassigningDriver({ status: 'searching', reservedDriver: null, driver: null }), false);
  assert.equal(availability.isReassigningDriver({ status: 'scheduled', reservedDriver: reserved, driver: null }), false);
  assert.equal(availability.isReassigningDriver({ status: 'assigned', reservedDriver: null, driver: reserved }), false);
  assert.equal(availability.isReassigningDriver(null), false);
});

test('sin choferes en efectivo se sugiere Mercado Pago; con otro medio, no', () => {
  assert.equal(availability.shouldSuggestMercadoPago('NO_CASH_DRIVERS_AVAILABLE', 'cash'), true);
  assert.equal(availability.shouldSuggestMercadoPago('NO_DRIVERS_AVAILABLE', 'cash'), true);
  assert.equal(availability.shouldSuggestMercadoPago('NO_DRIVERS_AVAILABLE', 'account_money'), false);
  assert.equal(availability.shouldSuggestMercadoPago('FARE_QUOTE_EXPIRED', 'cash'), false);
  assert.equal(availability.shouldSuggestMercadoPago(undefined, 'cash'), false);
});

test('ningun texto expone motivos financieros del chofer', () => {
  const texts = [
    availability.REASSIGNING_DRIVER_TITLE,
    availability.REASSIGNING_DRIVER_DESCRIPTION,
    availability.NO_CASH_DRIVERS_TITLE,
    availability.NO_CASH_DRIVERS_MESSAGE,
  ].join(' ');
  assert.doesNotMatch(texts, /deuda|mora|bloque|suspend|pausad|NO_[A-Z_]+/i);
});
