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
  vm.runInNewContext(outputText, { module, exports: module.exports, require, Intl });
  return module.exports;
}

const copy = load('src/presentation/utils/cancellation-copy.ts');
const settlement = load('src/presentation/utils/early-settlement-copy.ts');

const money = (amount) => ({ amount, formattedAmount: `$ ${amount.toLocaleString('es-AR')}` });

function onBoardPreview(overrides) {
  return {
    cancellable: true,
    policyCode: 'in_progress_pro_rata',
    penalty: money(12000),
    refund: money(0),
    debt: money(0),
    companyCharge: money(0),
    refundKind: 'none',
    refundMode: 'none',
    autoRefundWindowEndsAt: null,
    settlementMode: 'none',
    quotedFare: money(30000),
    actualDistanceKm: 4.2,
    actualDurationMinutes: 12,
    ...overrides,
  };
}

test('a bordo la confirmacion muestra lo recorrido y el importe exacto contra lo cotizado', () => {
  const message = copy.buildCancelConfirmationMessage('onBoard', onBoardPreview({}));

  assert.match(message, /Recorriste 4,2 km en 12 min\./);
  assert.match(message, /Se cobra \$ 12\.000 de los \$ 30\.000 cotizados\./);
  assert.doesNotMatch(message, /penalidad/);
  assert.equal(copy.CANCEL_CONFIRMATION_TITLE.onBoard, '¿Finalizar el viaje acá?');
});

test('a bordo con Mercado Pago avisa el reembolso parcial automatico de la diferencia', () => {
  const message = copy.buildCancelConfirmationMessage(
    'onBoard',
    onBoardPreview({ settlementMode: 'mercado_pago_partial_refund', refund: money(18000), refundMode: 'automatic' }),
  );

  assert.match(message, /Te devolvemos la diferencia, \$ 18\.000, automáticamente a Mercado Pago\./);
});

test('a bordo en efectivo avisa el saldo pendiente para el proximo viaje', () => {
  const message = copy.buildCancelConfirmationMessage(
    'onBoard',
    onBoardPreview({ settlementMode: 'cash_passenger_debt', debt: money(12000) }),
  );

  assert.match(message, /\$ 12\.000 quedan como saldo pendiente y se suman automáticamente a tu próximo viaje\./);
});

test('a bordo con cuenta corporativa avisa la imputacion a la empresa', () => {
  const message = copy.buildCancelConfirmationMessage(
    'onBoard',
    onBoardPreview({ settlementMode: 'corporate_charge', companyCharge: money(12000) }),
  );

  assert.match(message, /Se imputan \$ 12\.000 a la cuenta corporativa de tu empresa\./);
});

test('a bordo sin vista previa avisa que no se pudo consultar el importe', () => {
  const message = copy.buildCancelConfirmationMessage('onBoard', null);

  assert.match(message, /se cobra solo el tramo recorrido/);
  assert.match(message, /No pudimos consultar el importe exacto del tramo\./);
});

test('la confirmacion con el chofer en camino no cambia', () => {
  const message = copy.buildCancelConfirmationMessage('driver', null);

  assert.equal(
    message,
    'Tu chofer ya está en camino. Si cancelás, queda libre para otro viaje. No pudimos consultar si cancelar tiene un cargo en este momento.',
  );
});

test('quien finalizo el viaje, sin estados undefined', () => {
  assert.equal(settlement.describeEndedBy('driver'), 'Lo finalizó el chofer');
  assert.equal(settlement.describeEndedBy('admin'), 'Lo finalizó Transfer Black');
  assert.equal(settlement.describeEndedBy(null), null);
  assert.equal(settlement.endedByShortLabel('passenger'), 'Pasajero');
});

test('lo recorrido sin odometro muestra solo lo que hay', () => {
  assert.equal(settlement.describeTravelled(4.25, 12), '4,3 km · 12 min');
  assert.equal(settlement.describeTravelled(null, 12), '12 min');
  assert.equal(settlement.describeTravelled(null, null), null);
});

test('Mercado Pago con reembolso parcial muestra el importe devuelto', () => {
  assert.equal(
    settlement.describeSettlementStatus({
      paymentMethod: 'account_money',
      paymentStatus: 'partially_refunded',
      refund: { status: 'processed', formattedAmount: '$ 18.000' },
      formattedCharged: '$ 12.000',
    }),
    'Reembolso parcial: te devolvimos $ 18.000 a Mercado Pago.',
  );
});

test('efectivo y corporativo informan el saldo pendiente y la imputacion', () => {
  assert.equal(
    settlement.describeSettlementStatus({ paymentMethod: 'cash', paymentStatus: null, refund: null, formattedCharged: '$ 12.000' }),
    'Saldo pendiente: $ 12.000 se suman automáticamente a tu próximo viaje.',
  );
  assert.equal(
    settlement.describeSettlementStatus({ paymentMethod: 'corporate', paymentStatus: null, refund: null, formattedCharged: '$ 12.000' }),
    'Se imputaron $ 12.000 a la cuenta corporativa de tu empresa.',
  );
});
