'use strict';

const { createServer } = require('node:http');

const SERVICE_ID = 'p2t-other';
const PORT = 8080;

function createService(version) {
  if (typeof version !== 'string' || !/^[0-9a-f]{40}$/.test(version)) {
    throw new Error('K12_COMMIT must be a full lowercase commit SHA');
  }
  return createServer((req, res) => {
    const path = req.url.split('?', 1)[0];
    const response = (status, fields, headers) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...headers,
      });
      res.end(JSON.stringify({ service_id: SERVICE_ID, ...fields }) + '\n');
    };
    if (req.method !== 'GET') return response(405, { error: 'GET only' }, { Allow: 'GET' });
    if (path === '/healthz') return response(200, { ok: true });
    if (path === '/version') return response(200, { version });
    if (path === '/') return response(200, { message: 'K12 P2 ENTRY trial' });
    return response(404, { error: 'not found' });
  });
}

if (require.main === module) {
  const server = createService(process.env.K12_COMMIT);
  server.listen(PORT, '0.0.0.0');
  process.once('SIGTERM', () => server.close());
}

module.exports = { createService };
