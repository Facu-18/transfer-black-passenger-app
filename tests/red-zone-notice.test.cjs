const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function loadMapper() {
  const source = fs.readFileSync(path.join(__dirname, '../src/infrastructure/mappers/red-zone.mapper.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports.toRedZoneNotice;
}

function zone(name, policy, matches) {
  return { id: name, name, severity: 'warning', policy, matches };
}

function alert(overrides) {
  return {
    originInRedZone: false,
    destinationInRedZone: false,
    matchedZones: [],
    requiresConfirmation: false,
    dispatchBlocked: false,
    ...overrides,
  };
}

test('a trip outside every red zone keeps the normal quote flow', () => {
  const toRedZoneNotice = loadMapper();
  assert.equal(toRedZoneNotice(undefined), null);
  assert.equal(toRedZoneNotice(null), null);
  assert.equal(toRedZoneNotice(alert({})), null);
});

test('a blocked zone uses the reason written by the backend', () => {
  const toRedZoneNotice = loadMapper();
  const notice = toRedZoneNotice(
    alert({
      originInRedZone: true,
      dispatchBlocked: true,
      requiresConfirmation: true,
      blockReason: 'El punto de retiro se encuentra en una zona restringida (Villa X). Elegí un punto de partida alternativo.',
      matchedZones: [zone('Villa X', 'block_pickup', ['origin'])],
    }),
  );
  assert.equal(notice.level, 'blocked');
  assert.equal(notice.affects, 'origin');
  assert.match(notice.message, /Elegí un punto de partida alternativo/);
});

test('a blocked zone without a reason still explains it in Spanish', () => {
  const toRedZoneNotice = loadMapper();
  const notice = toRedZoneNotice(
    alert({ destinationInRedZone: true, dispatchBlocked: true, matchedZones: [zone('Barrio Y', 'block_dropoff', ['destination'])] }),
  );
  assert.equal(notice.level, 'blocked');
  assert.equal(notice.message, 'El destino está en una zona restringida (Barrio Y). No es posible pedir este viaje.');
});

test('a zone that requires confirmation is a special condition', () => {
  const toRedZoneNotice = loadMapper();
  const notice = toRedZoneNotice(
    alert({ originInRedZone: true, destinationInRedZone: true, requiresConfirmation: true, matchedZones: [zone('Centro', 'require_confirmation', ['origin', 'destination'])] }),
  );
  assert.equal(notice.level, 'special');
  assert.equal(notice.affects, 'both');
  assert.equal(notice.message, 'El punto de partida y el destino están en una zona con condiciones especiales (Centro).');
});

test('a surcharge is a special condition even without confirmation', () => {
  const toRedZoneNotice = loadMapper();
  const notice = toRedZoneNotice(
    alert({ destinationInRedZone: true, surchargeAmount: 1500, matchedZones: [zone('Terminal', 'surcharge', ['destination'])] }),
  );
  assert.equal(notice.level, 'special');
});

test('a warn_only zone is a subtle, non-blocking notice', () => {
  const toRedZoneNotice = loadMapper();
  const notice = toRedZoneNotice(
    alert({ originInRedZone: true, matchedZones: [zone('Zona Sur', 'warn_only', ['origin'])] }),
  );
  assert.equal(notice.level, 'info');
  assert.match(notice.message, /disponibilidad reducida \(Zona Sur\)/);
  assert.match(notice.message, /Puede demorar más/);
});
