const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

const APP_DIR = path.join(__dirname, '../src/app/(app)');

/** Carga el modulo con el store y el formulario simulados: solo importa que se muestra. */
function load(user) {
  const file = path.join(__dirname, '../src/presentation/components/RequireCompleteProfile.tsx');
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const stubs = {
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }), Fragment: 'Fragment' },
    '@/presentation/screens/CompleteProfileScreen': { CompleteProfileScreen: 'CompleteProfileScreen' },
    '@/presentation/store/useAuthStore': { useAuthStore: (selector) => selector({ user }) },
  };
  const module = { exports: {} };
  // Un import que no este simulado (por ejemplo, el router) falla: el guard no navega.
  vm.runInNewContext(outputText, { module, exports: module.exports, require: (name) => {
    if (!(name in stubs)) throw new Error(`Import inesperado: ${name}`);
    return stubs[name];
  } });
  return module.exports.RequireCompleteProfile;
}

test('con datos incompletos muestra el formulario en el lugar, sin navegar', () => {
  const element = load({ profileComplete: false })({ children: 'pantalla' });
  assert.equal(element.type, 'CompleteProfileScreen');
});

test('con el perfil completo muestra la pantalla pedida', () => {
  const element = load({ profileComplete: true })({ children: 'pantalla' });
  assert.equal(element.props.children, 'pantalla');
});

test('todas las rutas que inician un pedido estan protegidas', () => {
  for (const route of ['search', 'guest', 'pricing']) {
    assert.match(fs.readFileSync(path.join(APP_DIR, `${route}.tsx`), 'utf8'), /<RequireCompleteProfile>/, route);
  }
});

test('el layout privado no reemplaza la navegacion por datos incompletos', () => {
  assert.doesNotMatch(fs.readFileSync(path.join(APP_DIR, '_layout.tsx'), 'utf8'), /profileComplete/);
});
