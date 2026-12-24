const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const SRC = path.join(__dirname, '../src');
const cache = new Map();

/** Carga un modulo TS puro del proyecto con sus imports (`@/` y relativos). */
function load(file) {
  const found = [file, `${file}.ts`, `${file}.js`].find((candidate) => fs.existsSync(candidate));
  if (!found) throw new Error(`No existe ${file}`);
  if (cache.has(found)) return cache.get(found).exports;
  const module = { exports: {} };
  cache.set(found, module);
  const { outputText } = ts.transpileModule(fs.readFileSync(found, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const localRequire = (id) => {
    if (id.startsWith('@/')) return load(path.join(SRC, id.slice(2)));
    if (id.startsWith('.')) return load(path.resolve(path.dirname(found), id));
    return require(id);
  };
  new Function('module', 'exports', 'require', outputText)(module, module.exports, localRequire);
  return module.exports;
}

const { TripQuoteMapper } = load(path.join(SRC, 'infrastructure/mappers/trip-quote.mapper'));
const { tollIncludedLabel, tollWarning } = load(path.join(SRC, 'presentation/utils/toll-copy'));
const { buildReceiptHtml } = load(path.join(SRC, 'presentation/utils/receipt-pdf'));

/** `Intl` separa el signo con un espacio duro: "$ 1.500". */
const plain = (text) => text.replace(/\s+/g, '');
const UNKNOWN = 'La ruta puede tener un peaje no incluido en este precio';
const ROUTE = { distance_km: 40, duration_minutes: 45, polyline: '' };

function quoteOptions(...pricings) {
  const response = {
    draft: { id: 't1', public_code: 'TB-1', status: 'draft', expires_at: '2026-12-24T12:00:00.000Z' },
    route: ROUTE,
    quotes: pricings.map((pricing, index) => ({
      id: `q${index}`,
      service_type: { code: `c${index}`, name: `Tarifa ${index}` },
      pricing,
      currency: 'ARS',
      expires_at: '2026-12-24T12:00:00.000Z',
    })),
    attribution: { text: '', url: '' },
  };
  return TripQuoteMapper.toRideQuote(response).options;
}

function trip(overrides) {
  return TripQuoteMapper.toTrip({
    id: 't1',
    public_code: 'TB-1',
    status: 'completed',
    payment_method: 'cash',
    driver_id: null,
    estimated_fare: '21500.00',
    final_fare: '21500.00',
    currency: 'ARS',
    pickup: null,
    dropoff: null,
    driver: null,
    vehicle: null,
    ...overrides,
  });
}

const BREAKDOWN = {
  base: '5000.00',
  distance: '10000.00',
  time: '5000.00',
  discount: '0.00',
  fees: '0.00',
  total: '21500.00',
  currency: 'ARS',
};

test('peaje conocido: se avisa que esta incluido y el total no se duplica', () => {
  const [option] = quoteOptions({ total_amount: '21500.00', tolls_amount: '1500.00', tolls_status: 'known' });

  assert.equal(option.tolls.amount, 1500);
  assert.equal(option.tollsStatus, 'known');
  assert.equal(plain(tollIncludedLabel(option.tolls)), 'Yasumadoaltotal·Peajes:$1.500');
  assert.equal(tollWarning(option.tollsStatus), null);
  assert.equal(option.totalAmount, '21500.00');
  assert.equal(plain(option.formattedTotal), '$21.500');
});

test('peaje sin precio conocido: solo la advertencia', () => {
  const [option] = quoteOptions({ total_amount: '20000.00', tolls_amount: '0.00', tolls_status: 'unknown' });

  assert.equal(option.tolls, null);
  assert.equal(tollIncludedLabel(option.tolls), null);
  assert.equal(tollWarning(option.tollsStatus), UNKNOWN);
  assert.equal(option.totalAmount, '20000.00');
});

test('cada categoria trae el peaje de su propia ruta', () => {
  const [estandar, prioridad] = quoteOptions(
    { total_amount: '18000.00', tolls_amount: '0.00', tolls_status: 'none' },
    { total_amount: '21500.00', tolls_amount: '1500.00', tolls_status: 'known' },
  );

  assert.equal(estandar.tolls, null);
  assert.equal(prioridad.tolls.amount, 1500);
});

test('backend anterior sin peaje: ni monto ni advertencia', () => {
  const [option] = quoteOptions({ total_amount: '20000.00' });

  assert.equal(option.tolls, null);
  assert.equal(option.tollsStatus, 'none');
  assert.equal(tollIncludedLabel(option.tolls), null);
  assert.equal(tollWarning(option.tollsStatus), null);
  assert.equal(plain(option.formattedTotal), '$20.000');
});

test('comprobante con peaje: suma la linea y el total queda igual', () => {
  const detail = trip({ tolls_amount: '1500.00', fare_breakdown: { ...BREAKDOWN, tolls: '1500.00' } });
  const html = plain(buildReceiptHtml(detail));

  assert.equal(detail.tolls.amount, 1500);
  assert.equal(detail.fareBreakdown.tolls.amount, 1500);
  assert.equal(detail.fareBreakdown.total.amount, 21500);
  assert.equal(plain(detail.formattedFinalFare), '$21.500');
  assert.ok(html.includes('>Peaje</td><tdclass="value">$1.500<'));
  assert.ok(html.includes('<divclass="amount">$21.500<'));
  assert.ok(!html.includes('23.000'));
});

test('comprobante de un backend anterior: sin linea de peaje', () => {
  const detail = trip({ fare_breakdown: BREAKDOWN });

  assert.equal(detail.tolls, null);
  assert.equal(detail.fareBreakdown.tolls.amount, 0);
  assert.ok(!buildReceiptHtml(detail).includes('Peaje'));
  assert.equal(trip({}).tolls, null);
});

test('viaje cortado en curso: el peaje sale solo si se paso por la cabina', () => {
  const cut = (tolls) =>
    trip({
      status: 'cancelled',
      ended_early: true,
      final_fare: '9000.00',
      tolls_amount: tolls,
      fare_breakdown: { ...BREAKDOWN, tolls },
    });

  assert.ok(!buildReceiptHtml(cut('0.00')).includes('Peaje'));
  const html = plain(buildReceiptHtml(cut('1500.00')));
  assert.ok(html.includes('>Peaje</td><tdclass="value">$1.500<'));
  assert.ok(html.includes('<divclass="amount">$9.000<'));
});
