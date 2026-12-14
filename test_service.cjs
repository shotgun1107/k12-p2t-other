'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const http = require('node:http');
const test = require('node:test');
const { createService } = require('./server.cjs');

const id = 'p2t-other';
const version = 'a4'.repeat(20);

function query(server, method, path) {
  return new Promise((resolve, reject) => {
    const { port } = server.address();
    const req = http.request({ host: '127.0.0.1', port, method, path, agent: false }, res => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { data += chunk; });
      res.on('error', reject);
      res.on('end', () => {
        try { resolve({ code: res.statusCode, headers: res.headers, body: JSON.parse(data) }); }
        catch (error) { reject(error); }
      });
    });
    req.setTimeout(2000, () => req.destroy(new Error('loopback request timed out')));
    req.on('error', reject);
    req.end();
  });
}

test('the exact deployment commit is mandatory', () => {
  for (const invalid of [undefined, '', 'a'.repeat(39), 'F'.repeat(40)]) {
    assert.throws(() => createService(invalid), /K12_COMMIT/);
  }
});

test('loopback responses expose the exact service ID and commit; no writes', async t => {
  const server = createService(version);
  t.after(() => new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve())));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const health = await query(server, 'GET', '/healthz');
  const identity = await query(server, 'GET', '/version?probe=1');
  assert.equal(health.code, 200);
  assert.deepEqual(health.body, { service_id: id, ok: true });
  assert.equal(identity.code, 200);
  assert.deepEqual(identity.body, { service_id: id, version });
  assert.equal(identity.headers['cache-control'], 'no-store');
  assert.equal((await query(server, 'GET', '/')).body.service_id, id);
  const denied = await query(server, 'POST', '/healthz');
  assert.equal(denied.code, 405);
  assert.equal(denied.headers.allow, 'GET');
  assert.equal((await query(server, 'GET', '/missing')).code, 404);
});
