import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter, createSessionToken, passwordMatches, verifySessionToken } from '../src/lib/auth-core.ts';

const SECRET = 'x'.repeat(40);

test('valid token verifies', () => {
  assert.equal(verifySessionToken(createSessionToken(SECRET), SECRET), true);
});

test('token signed with another secret is rejected', () => {
  assert.equal(verifySessionToken(createSessionToken('y'.repeat(40)), SECRET), false);
});

test('tampered payload is rejected', () => {
  const [, sig] = createSessionToken(SECRET).split('.');
  const forged = Buffer.from(JSON.stringify({ exp: 9999999999 })).toString('base64url');
  assert.equal(verifySessionToken(`${forged}.${sig}`, SECRET), false);
});

test('expired token is rejected', () => {
  const token = createSessionToken(SECRET, Date.now() - 13 * 3600_000);
  assert.equal(verifySessionToken(token, SECRET), false);
});

test('garbage and empty inputs are rejected', () => {
  for (const t of [undefined, '', '.', 'abc', 'a.b.c']) assert.equal(verifySessionToken(t, SECRET), false);
  assert.equal(verifySessionToken(createSessionToken(SECRET), ''), false);
});

test('password comparison', () => {
  assert.equal(passwordMatches('hunter2', 'hunter2'), true);
  assert.equal(passwordMatches('hunter', 'hunter2'), false);
  assert.equal(passwordMatches('', ''), false, 'empty configured password never matches');
});

test('rate limiter blocks after limit and resets after window', () => {
  const rl = createRateLimiter(2, 1000);
  assert.equal(rl.check('ip', 0), true);
  assert.equal(rl.check('ip', 1), true);
  assert.equal(rl.check('ip', 2), false);
  assert.equal(rl.check('ip', 1001), true);
});
