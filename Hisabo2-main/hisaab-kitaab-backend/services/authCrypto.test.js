const assert = require('node:assert/strict');
const test = require('node:test');
const {
  hashPassword,
  verifyPassword,
  createSessionToken,
  hashSessionToken
} = require('./authCrypto');

test('passwords are stored as salted hashes and verify without exposing the original', async () => {
  const password = 'secure-passphrase';
  const storedHash = await hashPassword(password);

  assert.notEqual(storedHash, password);
  assert.equal(await verifyPassword(password, storedHash), true);
  assert.equal(await verifyPassword('wrong-passphrase', storedHash), false);
  assert.equal(await verifyPassword(password, 'invalid-hash'), false);
});

test('session tokens are random and only their hashes are stored', () => {
  const firstToken = createSessionToken();
  const secondToken = createSessionToken();

  assert.equal(firstToken.length, 64);
  assert.notEqual(firstToken, secondToken);
  assert.equal(hashSessionToken(firstToken).length, 64);
  assert.notEqual(hashSessionToken(firstToken), firstToken);
});
