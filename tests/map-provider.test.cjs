const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');

function load(file, mocks, env) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path.join(ROOT, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const module = { exports: {} };
  const localRequire = (id) => {
    if (!(id in mocks)) throw new Error(`Import inesperado: ${id}`);
    return mocks[id];
  };
  new Function('module', 'exports', 'require', 'process', outputText)(module, module.exports, localRequire, { env });
  return module.exports;
}

function provider({ os, expoGo = false, iosKey }) {
  return load(
    'src/presentation/utils/map-provider.ts',
    {
      expo: { isRunningInExpoGo: () => expoGo },
      'react-native': { Platform: { OS: os } },
      'react-native-maps': { PROVIDER_GOOGLE: 'google' },
    },
    { EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY: iosKey },
  ).MAP_PROVIDER;
}

test('Android usa Google siempre, tambien en Expo Go', () => {
  assert.equal(provider({ os: 'android' }), 'google');
  assert.equal(provider({ os: 'android', expoGo: true }), 'google');
});

test('iOS usa Google solo en un build propio y con key', () => {
  assert.equal(provider({ os: 'ios', iosKey: 'key' }), 'google');
  assert.equal(provider({ os: 'ios', iosKey: 'key', expoGo: true }), undefined);
  assert.equal(provider({ os: 'ios' }), undefined);
});

const appConfig = (env) =>
  load('app.config.ts', {}, env).default({ config: { name: 'a', slug: 'a', plugins: ['expo-router'], android: {} } });

test('el plugin de iOS lleva las dos keys: sin la de Android, la borra del manifest', () => {
  const config = appConfig({ EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY: 'android', EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY: 'ios' });
  assert.deepEqual(config.plugins[1], [
    'react-native-maps',
    { iosGoogleMapsApiKey: 'ios', androidGoogleMapsApiKey: 'android' },
  ]);
  assert.equal(config.android.config.googleMaps.apiKey, 'android');
});

test('sin key de iOS no se agrega el plugin y Android queda igual', () => {
  const config = appConfig({ EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY: 'android' });
  assert.deepEqual(config.plugins, ['expo-router']);
  assert.equal(config.android.config.googleMaps.apiKey, 'android');
});
