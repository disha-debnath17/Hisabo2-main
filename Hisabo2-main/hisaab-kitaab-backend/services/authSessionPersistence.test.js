const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BACKEND_DIR = path.join(__dirname, '..');
const PORT = 5055;
const BASE = `http://127.0.0.1:${PORT}`;

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function startServer(dbPath) {
  const child = spawn(process.execPath, [path.join(BACKEND_DIR, 'server.js')], {
    cwd: BACKEND_DIR,
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: 'test',
      MONGO_URI: '',
      MONGO_FALLBACK_DB_PATH: dbPath,
      GEMINI_API_KEY: ''
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  child.stdout.on('data', (chunk) => { logs += chunk; });
  child.stderr.on('data', (chunk) => { logs += chunk; });
  return { child, getLogs: () => logs };
}

async function waitUntilReady(server, timeoutMs = 90000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (server.child.exitCode !== null) {
      throw new Error(`Server exited early (code ${server.child.exitCode}):\n${server.getLogs()}`);
    }
    try {
      // 401 means the DB guard passed and auth is reachable (no cookie sent)
      const res = await fetch(`${BASE}/api/auth/me`);
      if (res.status === 401) return;
    } catch {
      // not up yet
    }
    await wait(500);
  }
  throw new Error(`Server did not become ready in ${timeoutMs}ms:\n${server.getLogs()}`);
}

function stopServer(server) {
  if (!server || server.child.exitCode !== null) return;
  if (process.platform === 'win32') {
    // kill the whole tree so the spawned mongod does not outlive the server
    spawnSync('taskkill', ['/pid', String(server.child.pid), '/T', '/F']);
  } else {
    server.child.kill('SIGKILL');
  }
}

test('accounts and sessions survive a backend restart (persistent local DB)', async () => {
  const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), 'hisabo-auth-test-'));
  let server = null;

  try {
    server = startServer(dbPath);
    await waitUntilReady(server);

    const credentials = { phone: '9876543210', password: 'test-password-123' };
    const registerRes = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Shopkeeper',
        email: 'shopkeeper@example.com',
        shopName: 'Test Store',
        language: 'en',
        ...credentials
      })
    });
    assert.equal(registerRes.status, 201, await registerRes.text());

    const setCookie = registerRes.headers.get('set-cookie') || '';
    const sessionCookie = setCookie.split(';')[0];
    assert.ok(sessionCookie.startsWith('hk_session='), 'session cookie must be set on register');

    const meRes = await fetch(`${BASE}/api/auth/me`, { headers: { cookie: sessionCookie } });
    assert.equal(meRes.status, 200);

    // Simulate a backend restart with the same database folder
    stopServer(server);
    await wait(1500);
    server = startServer(dbPath);
    await waitUntilReady(server);

    const meAfterRestart = await fetch(`${BASE}/api/auth/me`, { headers: { cookie: sessionCookie } });
    assert.equal(meAfterRestart.status, 200, 'refresh after restart must keep the user signed in');
    const { user } = await meAfterRestart.json();
    assert.equal(user.phone, credentials.phone);

    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    assert.equal(loginRes.status, 200, 'the same account must still exist after restart');
  } finally {
    stopServer(server);
    await wait(500);
    fs.rmSync(dbPath, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  }
});