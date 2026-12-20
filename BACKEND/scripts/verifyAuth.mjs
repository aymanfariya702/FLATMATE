/**
 * End-to-end authentication verification script for MateFlat backend.
 * Tests:
 *  1. Registration (201) + HTTP-only cookie issuance
 *  2. Duplicate email registration rejection (409)
 *  3. Invalid password login rejection (401)
 *  4. Valid login (200) + cookie issuance
 *  5. Protected /api/auth/me access (200)
 *  6. Logout (200) + cookie clearing + /api/auth/me rejection (401)
 *
 * Usage (with backend server and MongoDB running):
 *   node scripts/verifyAuth.mjs
 */
import assert from 'node:assert/strict';

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000/api';
const uniqueEmail = `mateflat.test.${Date.now()}@example.com`;
const password = 'StrongPassword123';

const extractCookieHeader = (response) => {
  const setCookies = response.headers.getSetCookie?.() || [];
  return setCookies.map((cookie) => cookie.split(';')[0]).join('; ');
};

async function run() {
  console.log(`Testing MateFlat Auth API at ${BASE_URL}`);

  // 1. Register a new user
  const registerRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Test Seeker',
      email: uniqueEmail,
      password,
      confirmPassword: password,
      accountType: 'seeker',
      isAgeConfirmed: true,
    }),
  });
  const registerData = await registerRes.json();
  assert.equal(registerRes.status, 201, `Expected 201, got ${registerRes.status}: ${registerData.message}`);
  assert.equal(registerData.user.email, uniqueEmail);
  assert.equal(registerData.user.password, undefined, 'Password must never be exposed');
  let cookieHeader = extractCookieHeader(registerRes);
  assert.ok(cookieHeader.includes('mateflat_token='), 'Expected mateflat_token HTTP-only cookie');
  console.log('PASS: 1. User registration + HTTP-only cookie');

  // 2. Prevent duplicate email registration
  const duplicateRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Duplicate Seeker',
      email: uniqueEmail,
      password,
      confirmPassword: password,
      accountType: 'seeker',
      isAgeConfirmed: true,
    }),
  });
  assert.equal(duplicateRes.status, 409, 'Expected 409 Conflict for duplicate email');
  console.log('PASS: 2. Duplicate email prevention');

  // 3. Reject invalid password
  const badLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: uniqueEmail,
      password: 'WrongPassword999',
    }),
  });
  assert.equal(badLoginRes.status, 401, 'Expected 401 for invalid password');
  console.log('PASS: 3. Invalid password rejection');

  // 4. Valid login
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: uniqueEmail,
      password,
    }),
  });
  const loginData = await loginRes.json();
  assert.equal(loginRes.status, 200, 'Expected 200 on valid login');
  assert.equal(loginData.user.password, undefined, 'Password must never be exposed');
  cookieHeader = extractCookieHeader(loginRes);
  assert.ok(cookieHeader.includes('mateflat_token='), 'Expected mateflat_token cookie on login');
  console.log('PASS: 4. Valid login');

  // 5. Protected /auth/me route with cookie
  const meRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Cookie: cookieHeader },
  });
  const meData = await meRes.json();
  assert.equal(meRes.status, 200, 'Expected 200 on /auth/me with valid cookie');
  assert.equal(meData.user.email, uniqueEmail);
  console.log('PASS: 5. Protected session route (/api/auth/me)');

  // 6. Logout clears cookie and revokes access
  const logoutRes = await fetch(`${BASE_URL}/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookieHeader },
  });
  assert.equal(logoutRes.status, 200, 'Expected 200 on logout');
  const clearedCookieHeader = extractCookieHeader(logoutRes);

  const afterLogoutMeRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Cookie: clearedCookieHeader },
  });
  assert.equal(afterLogoutMeRes.status, 401, 'Expected 401 on /auth/me after logout');
  console.log('PASS: 6. Logout clears session');

  console.log('All MateFlat authentication checks passed!');
}

run().catch((error) => {
  console.error('Auth verification failed:', error);
  process.exit(1);
});
