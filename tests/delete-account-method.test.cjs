const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function load() {
  const source = fs.readFileSync(path.join(__dirname, '../src/presentation/utils/delete-account-method.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require });
  return module.exports;
}

const { deleteAccountMethod } = load();
const PHONE = '+5493515550199';

test('con contraseña se confirma con la contraseña, aunque tenga el celular verificado', () => {
  assert.equal(deleteAccountMethod({ hasPassword: true, phone: PHONE, phoneVerified: true }), 'password');
});

test('sin contraseña se confirma con un codigo al celular verificado', () => {
  assert.equal(deleteAccountMethod({ hasPassword: false, phone: PHONE, phoneVerified: true }), 'sms');
});

test('sin contraseña ni celular verificado no hay como confirmar', () => {
  assert.equal(deleteAccountMethod({ hasPassword: false, phone: PHONE, phoneVerified: false }), 'unavailable');
  assert.equal(deleteAccountMethod({ hasPassword: false, phone: null, phoneVerified: false }), 'unavailable');
});
