const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function transpile(relative) {
  const source = fs.readFileSync(path.join(__dirname, '..', relative), 'utf8');
  return ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
}

function loadModule(relative, dependencies, globals = {}) {
  const module = { exports: {} };
  const localRequire = (name) => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency ${name}`);
  };
  vm.runInNewContext(transpile(relative), { module, exports: module.exports, require: localRequire, ...globals });
  return module.exports;
}

function loadAvatarAction({ storageStatus = 200 } = {}) {
  const calls = [];
  const errors = loadModule('src/core/api/api-request-error.ts', {});
  const avatarApi = loadModule('src/infrastructure/interfaces/avatar-api.ts', {});
  const api = {
    post: async (url, body) => {
      calls.push(['api.post', url, body]);
      if (url === '/users/me/avatar/upload-url') {
        return { data: { data: { key: 'avatars/u1/x.jpg', upload_url: 'https://s3.example/put', method: 'PUT', headers: { 'Content-Type': body.content_type } } } };
      }
      return { data: { data: { id: 'u1', avatar_url: 'https://s3.example/get' } } };
    },
    delete: async (url) => {
      calls.push(['api.delete', url]);
      return { data: { data: { id: 'u1', avatar_url: null } } };
    },
  };
  const fetchStub = async (url, init) => {
    if (init && init.method === 'PUT') {
      calls.push(['s3.put', url, init.headers['Content-Type'], init.body.byteLength]);
      return { ok: storageStatus < 300, status: storageStatus };
    }
    calls.push(['read', url]);
    return { arrayBuffer: async () => new ArrayBuffer(10) };
  };
  const action = loadModule(
    'src/core/actions/upload-avatar.action.ts',
    {
      '@/core/api/api-request-error': errors,
      '@/core/api/transfer-black-api': { transferBlackApi: api },
      '@/infrastructure/interfaces/avatar-api': avatarApi,
      '@/infrastructure/mappers/user.mapper': { UserMapper: { toAuthUser: (user) => ({ id: user.id, avatarUrl: user.avatar_url }) } },
    },
    { fetch: fetchStub },
  );
  return { action, calls, errors };
}

test('only JPG, PNG and WebP are accepted, normalizing aliases', () => {
  const { action } = loadAvatarAction();
  assert.equal(action.resolveAvatarMimeType('image/jpg', 'file://a'), 'image/jpeg');
  assert.equal(action.resolveAvatarMimeType('image/png', 'file://a'), 'image/png');
  assert.equal(action.resolveAvatarMimeType(null, 'file://photo.WEBP'), 'image/webp');
  assert.equal(action.resolveAvatarMimeType('image/heic', 'file://a.heic'), null);
});

test('uploads like the driver app: presign, PUT to S3, then confirm the key', async () => {
  const { action, calls } = loadAvatarAction();
  const user = await action.uploadAvatarAction({ uri: 'file://photo.jpg', mimeType: 'image/jpeg', fileSize: 10 });
  assert.deepEqual(user, { id: 'u1', avatarUrl: 'https://s3.example/get' });
  assert.deepEqual(calls.map((call) => call[0] + ' ' + call[1]), [
    'api.post /users/me/avatar/upload-url',
    'read file://photo.jpg',
    's3.put https://s3.example/put',
    'api.post /users/me/avatar/confirm',
  ]);
  assert.equal(JSON.stringify(calls[0][2]), JSON.stringify({ content_type: 'image/jpeg', content_length: 10 }));
  assert.equal(calls[2][2], 'image/jpeg');
  assert.equal(JSON.stringify(calls[3][2]), JSON.stringify({ key: 'avatars/u1/x.jpg' }));
});

test('a rejected S3 upload is never confirmed', async () => {
  const { action, calls } = loadAvatarAction({ storageStatus: 403 });
  await assert.rejects(action.uploadAvatarAction({ uri: 'file://photo.png', mimeType: 'image/png' }), (error) => {
    assert.equal(error.code, 'AVATAR_STORAGE_REJECTED');
    assert.equal(error.status, 403);
    return true;
  });
  assert.equal(calls.some((call) => call[1] === '/users/me/avatar/confirm'), false);
});

test('unsupported or oversized images fail before asking the backend', async () => {
  const { action, calls } = loadAvatarAction();
  await assert.rejects(action.uploadAvatarAction({ uri: 'file://a.heic', mimeType: 'image/heic' }), { code: 'AVATAR_INVALID_TYPE' });
  await assert.rejects(action.uploadAvatarAction({ uri: 'file://a.jpg', mimeType: 'image/jpeg', fileSize: 6 * 1024 * 1024 }), { code: 'AVATAR_TOO_LARGE' });
  assert.equal(calls.length, 0);
});

test('removing the photo calls DELETE /users/me/avatar', async () => {
  const { action, calls } = loadAvatarAction();
  const user = await action.deleteAvatarAction();
  assert.deepEqual(user, { id: 'u1', avatarUrl: null });
  assert.deepEqual(calls, [['api.delete', '/users/me/avatar']]);
});
