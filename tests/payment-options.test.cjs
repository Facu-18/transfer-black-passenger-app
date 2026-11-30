const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function loadPaymentOptions() {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/utils/payment-options.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports;
}

test('a new quote starts with cash when there is no preferred method', () => {
  const { toPaymentOption, DEFAULT_PAYMENT_OPTION } = loadPaymentOptions();
  assert.equal(toPaymentOption(null), 'cash');
  assert.equal(DEFAULT_PAYMENT_OPTION, 'cash');
});

test('a preferred method still decides the starting option', () => {
  const { toPaymentOption } = loadPaymentOptions();
  assert.equal(toPaymentOption('corporate'), 'corporate');
  assert.equal(toPaymentOption('cash'), 'cash');
  assert.equal(toPaymentOption('account_money'), 'mercado_pago');
});

test('card and Mercado Pago still map to the same backend method', () => {
  const { toPaymentMethod } = loadPaymentOptions();
  assert.equal(toPaymentMethod('cash'), 'cash');
  assert.equal(toPaymentMethod('card'), 'account_money');
  assert.equal(toPaymentMethod('mercado_pago'), 'account_money');
  assert.equal(toPaymentMethod('corporate'), 'corporate');
});
