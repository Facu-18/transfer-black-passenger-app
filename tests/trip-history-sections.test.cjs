const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function load() {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/utils/trip-history-sections.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports;
}

const loaded = load();
// Los arrays salen de otro contexto de `vm`: se pasan por JSON para compararlos con deepEqual.
const plain = (value) => JSON.parse(JSON.stringify(value));
const groupTripsBySection = (...args) => plain(loaded.groupTripsBySection(...args));
const { formatHistoryCardDate } = loaded;

// Miércoles 16 de diciembre de 2026, 12:00 (hora local).
const now = new Date(2026, 11, 16, 12, 0);

function trip(id, status, date) {
  return { id, status, date };
}

test('agrupa en Próximo, En curso, Hoy, Ayer, Esta semana y por mes', () => {
  const sections = groupTripsBySection(
    [
      trip('hoy', 'completed', new Date(2026, 11, 16, 9, 0)),
      trip('reservado', 'scheduled', new Date(2026, 11, 16, 8, 0)),
      trip('curso', 'in_progress', new Date(2026, 11, 16, 7, 0)),
      trip('ayer', 'cancelled', new Date(2026, 11, 15, 22, 0)),
      trip('semana', 'completed', new Date(2026, 11, 11, 10, 0)),
      trip('nov', 'completed', new Date(2026, 10, 19, 20, 5)),
      trip('viejo', 'completed', new Date(2025, 10, 2, 10, 0)),
    ],
    now,
  );

  assert.deepEqual(
    sections.map((section) => [section.title, section.data.map((item) => item.id)]),
    [
      ['Próximo', ['reservado']],
      ['En curso', ['curso']],
      ['Hoy', ['hoy']],
      ['Ayer', ['ayer']],
      ['Esta semana', ['semana']],
      ['Noviembre', ['nov']],
      ['Noviembre 2025', ['viejo']],
    ],
  );
});

test('sin viajes no arma secciones vacías', () => {
  assert.deepEqual(groupTripsBySection([], now), []);
});

test('fecha de la tarjeta: hoy, ayer, mañana y día con mes', () => {
  assert.equal(formatHistoryCardDate(new Date(2026, 11, 16, 16, 21), now), 'Hoy · 16:21');
  assert.equal(formatHistoryCardDate(new Date(2026, 11, 15, 9, 5), now), 'Ayer · 09:05');
  assert.equal(formatHistoryCardDate(new Date(2026, 11, 17, 7, 30), now), 'Mañana · 07:30');
  assert.equal(formatHistoryCardDate(new Date(2026, 10, 19, 20, 5), now), 'Jue 19 nov · 20:05');
  assert.equal(formatHistoryCardDate(new Date(2025, 10, 2, 10, 0), now), 'Dom 2 nov 2025 · 10:00');
});

const LABELS = { no_driver_found: 'Sin chofer disponible', passenger_cancelled: 'Cancelado por vos' };

function card(overrides) {
  return {
    status: 'completed',
    origin: 'Joaquín Castellanos 4643',
    stopsCount: 0,
    cancellationReasonCode: null,
    isThirdParty: false,
    thirdPartyName: null,
    reservedDriver: null,
    ...overrides,
  };
}

test('subtítulo de la tarjeta: origen y cantidad de paradas', () => {
  const { historyCardSubtitle } = loaded;
  assert.equal(historyCardSubtitle(card({}), LABELS), 'Desde Joaquín Castellanos 4643');
  assert.equal(historyCardSubtitle(card({ stopsCount: 1 }), LABELS), 'Desde Joaquín Castellanos 4643 · 1 parada');
  assert.equal(historyCardSubtitle(card({ stopsCount: 2 }), LABELS), 'Desde Joaquín Castellanos 4643 · 2 paradas');
  assert.equal(
    historyCardSubtitle(card({ isThirdParty: true, thirdPartyName: 'Ana', stopsCount: 2 }), LABELS),
    'Para Ana · Desde Joaquín Castellanos 4643 · 2 paradas',
  );
});

test('subtítulo de la tarjeta: motivo de un cancelado, o el origen si no hay texto para el motivo', () => {
  const { historyCardSubtitle } = loaded;
  assert.equal(
    historyCardSubtitle(card({ status: 'cancelled', cancellationReasonCode: 'no_driver_found' }), LABELS),
    'Sin chofer disponible · Desde Joaquín Castellanos 4643',
  );
  assert.equal(
    historyCardSubtitle(card({ status: 'cancelled', cancellationReasonCode: 'otro_motivo' }), LABELS),
    'Desde Joaquín Castellanos 4643',
  );
});

test('subtítulo de la tarjeta: chofer de un reservado', () => {
  const { historyCardSubtitle } = loaded;
  assert.equal(
    historyCardSubtitle(card({ status: 'scheduled', reservedDriver: { displayName: 'Martín S.' } }), LABELS),
    'Chofer asignado · Martín S.',
  );
  assert.equal(historyCardSubtitle(card({ status: 'scheduled' }), LABELS), 'Chofer a confirmar');
});
