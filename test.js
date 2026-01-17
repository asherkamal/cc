const BASE_URL = 'http://localhost:3000';

async function request(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });

  const data = await res.json();
  return { status: res.status, data };
}

let allPassed = true;

function test(name, passed) {
  const icon = passed ? '✓' : '✗';
  console.log(`${icon} ${name}`);
  if (!passed) allPassed = false;
  return passed;
}

async function runTests() {
  console.log('\n=== Auth Service Tests ===\n');

  const testUser = { username: `user_${Date.now()}`, password: 'testpass123' };
  const testAdmin = { email: `admin_${Date.now()}@test.com`, password: 'adminpass123' };
  let userToken = null;
  let adminToken = null;

  // User Registration
  console.log('--- User Registration ---');
  let res = await request('POST', '/register', testUser);
  test('Register new user', res.status === 201);

  res = await request('POST', '/register', testUser);
  test('Reject duplicate user', res.status === 409);

  res = await request('POST', '/register', { username: '', password: '' });
  test('Reject empty credentials', res.status === 400);

  // User Login
  console.log('\n--- User Login ---');
  res = await request('POST', '/login', testUser);
  test('Login with valid credentials', res.status === 200 && res.data.token);
  userToken = res.data.token;

  res = await request('POST', '/login', { username: testUser.username, password: 'wrongpass' });
  test('Reject invalid password', res.status === 401);

  res = await request('POST', '/login', { username: 'nonexistent', password: 'test' });
  test('Reject nonexistent user', res.status === 401);

  // Token Verification
  console.log('\n--- Token Verification ---');
  res = await request('GET', '/verify', null, userToken);
  test('Verify valid token', res.status === 200 && res.data.valid);

  res = await request('GET', '/verify', null, 'invalid-token');
  test('Reject invalid token', res.status === 403);

  res = await request('GET', '/verify');
  test('Reject missing token', res.status === 401);

  // Protected Route
  console.log('\n--- Protected Route ---');
  res = await request('GET', '/protected', null, userToken);
  test('Access protected route with token', res.status === 200);

  res = await request('GET', '/protected');
  test('Reject protected route without token', res.status === 401);

  // Admin Registration
  console.log('\n--- Admin Registration ---');
  res = await request('POST', '/admin/register', testAdmin);
  test('Register new admin', res.status === 201);

  res = await request('POST', '/admin/register', testAdmin);
  test('Reject duplicate admin', res.status === 409);

  res = await request('POST', '/admin/register', { email: 'invalid-email', password: 'test' });
  test('Reject invalid email format', res.status === 400);

  // Admin Login
  console.log('\n--- Admin Login ---');
  res = await request('POST', '/admin/login', testAdmin);
  test('Admin login with valid credentials', res.status === 200 && res.data.token);
  adminToken = res.data.token;

  res = await request('POST', '/admin/login', { email: testAdmin.email, password: 'wrongpass' });
  test('Reject invalid admin password', res.status === 401);

  // Admin Dashboard
  console.log('\n--- Admin Dashboard ---');
  res = await request('GET', '/admin/dashboard', null, adminToken);
  test('Access admin dashboard with admin token', res.status === 200);

  res = await request('GET', '/admin/dashboard', null, userToken);
  test('Reject regular user from admin dashboard', res.status === 403);

  res = await request('GET', '/admin/dashboard');
  test('Reject admin dashboard without token', res.status === 401);

  // Summary
  console.log('\n=== Test Summary ===');
  console.log(allPassed ? '✓ All tests passed!' : '✗ Some tests failed');

  process.exit(allPassed ? 0 : 1);
}

runTests().catch(err => {
  console.error('Test error:', err.message);
  process.exit(1);
});
