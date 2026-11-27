'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app } = require('../src/server');

function requestJson(server, method, path, body = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
            }
          : {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('fabric-service routes and live Fabric connectivity', async () => {
  const server = app.listen(0);
  try {
    const health = await requestJson(server, 'GET', '/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');
    assert.equal(health.body.fabric.configured, true);
    assert.equal(health.body.fabric.connected, true);

    const badReg = await requestJson(server, 'POST', '/api/fabric/documents', {
      documentId: 'DOC-TEST',
    });
    assert.equal(badReg.status, 400);
    assert.equal(badReg.body.error, 'VALIDATION_ERROR');

    const badVerify = await requestJson(server, 'POST', '/api/fabric/verify', {});
    assert.equal(badVerify.status, 400);

    const missingDoc = await requestJson(server, 'GET', '/api/fabric/documents/DOC-DOES-NOT-EXIST-999');
    assert.equal(missingDoc.status, 404);
  } finally {
    server.close();
  }
});
