// Pruebas de extremo a extremo: levanta la app en un puerto libre y usa fetch.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

let server;
let base;
const storageFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wuwa-')), 'users.json');

before(async () => {
  const app = createApp({ storageFile, jwtSecret: 'test-secret' });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(() => server.close());

const call = async (method, url, { body, token } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + url, { method, headers, body: body && JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
};

test('health', async () => {
  const r = await call('GET', '/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'ok');
});

test('lista y detalle de resonadores', async () => {
  const list = await call('GET', '/resonators');
  assert.equal(list.status, 200);
  assert.ok(list.body.count > 0);
  assert.equal(list.body.count, list.body.results.length);
  const first = list.body.results[0];
  const detail = await call('GET', `/resonators/${first.id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.name, first.name);
});

test('filtros y búsqueda de resonadores', async () => {
  const r = await call('GET', '/resonators?attribute=aero&rarity=5');
  assert.ok(r.body.results.every((c) => c.attribute === 'Aero' && c.rarity === 5));
  const s = await call('GET', '/resonators?search=jiy');
  assert.deepEqual(s.body.results.map((c) => c.id), ['jiyan']);
});

test('armas, ecos, atributos y sonatas', async () => {
  for (const col of ['weapons', 'echoes', 'attributes', 'sonatas']) {
    const r = await call('GET', `/${col}`);
    assert.equal(r.status, 200, col);
    assert.ok(r.body.count > 0, col);
    const d = await call('GET', `/${col}/${r.body.results[0].id}`);
    assert.equal(d.status, 200, col);
  }
  const swords = await call('GET', '/weapons?type=sword');
  assert.ok(swords.body.results.every((w) => w.type === 'Sword'));
});

test('404 con formato de error', async () => {
  const r = await call('GET', '/resonators/no-existe');
  assert.equal(r.status, 404);
  assert.equal(r.body.error.code, 'NOT_FOUND');
  const route = await call('GET', '/nada');
  assert.equal(route.body.error.code, 'ROUTE_NOT_FOUND');
});

test('registro, login, perfil y favoritos', async () => {
  const user = { username: 'rover', email: 'Rover@Test.com', password: 'secreto1' };
  const reg = await call('POST', '/auth/register', { body: user });
  assert.equal(reg.status, 201);
  assert.ok(reg.body.token);
  assert.equal(reg.body.user.email, 'rover@test.com');
  assert.equal(reg.body.user.passwordHash, undefined);

  const dup = await call('POST', '/auth/register', { body: user });
  assert.equal(dup.status, 409);

  const bad = await call('POST', '/auth/register', { body: { username: 'x', email: 'a', password: '1' } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, 'VALIDATION_ERROR');

  const wrong = await call('POST', '/auth/login', { body: { email: user.email, password: 'mala123' } });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.error.code, 'INVALID_CREDENTIALS');

  const login = await call('POST', '/auth/login', { body: { email: user.email, password: user.password } });
  assert.equal(login.status, 200);
  const { token } = login.body;

  assert.equal((await call('GET', '/auth/me')).status, 401);
  assert.equal((await call('GET', '/auth/me', { token: 'basura' })).status, 401);
  const me = await call('GET', '/auth/me', { token });
  assert.equal(me.body.username, 'rover');

  assert.equal((await call('GET', '/me/favorites')).status, 401);
  let fav = await call('PUT', '/me/favorites/jiyan', { token });
  fav = await call('PUT', '/me/favorites/jiyan', { token });
  assert.deepEqual(fav.body.results.map((c) => c.id), ['jiyan']);
  assert.equal((await call('PUT', '/me/favorites/no-existe', { token })).status, 404);
  fav = await call('GET', '/me/favorites', { token });
  assert.equal(fav.body.count, 1);
  fav = await call('DELETE', '/me/favorites/jiyan', { token });
  assert.equal(fav.body.count, 0);

  const saved = JSON.parse(fs.readFileSync(storageFile, 'utf8'));
  assert.equal(saved.users.length, 1);
});

test('JSON inválido devuelve 400', async () => {
  const res = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{mal',
  });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'INVALID_JSON');
});
