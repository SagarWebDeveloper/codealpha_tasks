import dotenv from 'dotenv';

dotenv.config();

const baseUrl = (process.env.SMOKE_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const demoEmail = process.env.SMOKE_EMAIL || 'aarav@shopsphere.dev';
const demoPassword = process.env.SMOKE_PASSWORD || 'Demo@12345';
const adminEmail = process.env.SMOKE_ADMIN_EMAIL || '';
const adminPassword = process.env.SMOKE_ADMIN_PASSWORD || '';

let checks = 0;
let skipped = 0;

const assert = (condition, message, detail = '') => {
  checks += 1;
  if (!condition) {
    throw new Error(`${message}${detail ? `: ${detail}` : ''}`);
  }
  console.log(`PASS  ${message}`);
};

const request = async (path, { method = 'GET', body, cookie } = {}) => {
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }

  return { response, data };
};

const getCookie = (response) => {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean);

  return setCookies.map((value) => value.split(';')[0]).join('; ');
};

const login = async (email, password, label) => {
  const { response, data } = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });

  assert(response.status === 200, `${label} login succeeds`, data?.message || `HTTP ${response.status}`);

  const cookie = getCookie(response);
  assert(Boolean(cookie), `${label} login returns an auth cookie`);
  assert(data?.user?.email === email, `${label} login returns the expected account`);

  return { cookie, user: data.user };
};

const main = async () => {
  console.log(`ShopSphere smoke test -> ${baseUrl}`);

  const health = await request('/api/health');
  assert(health.response.status === 200, 'API health endpoint responds');
  assert(health.data?.status === 'ok', 'API reports healthy status');

  const categories = await request('/api/categories');
  assert(categories.response.status === 200, 'Categories endpoint responds');
  assert(
    Array.isArray(categories.data?.categories) && categories.data.categories.length >= 6,
    'Seed categories are present',
    `found ${categories.data?.categories?.length ?? 0}`
  );

  const products = await request('/api/products?limit=6');
  assert(products.response.status === 200, 'Products endpoint responds');
  assert(
    Array.isArray(products.data?.products) && products.data.products.length > 0,
    'Seed products are present',
    `found ${products.data?.total ?? 0} total`
  );

  const featured = await request('/api/products/featured');
  assert(featured.response.status === 200, 'Featured products endpoint responds');
  assert(
    Array.isArray(featured.data?.products) && featured.data.products.length > 0,
    'Featured products are available'
  );

  const anonymousCart = await request('/api/cart');
  assert(anonymousCart.response.status === 401, 'Protected cart rejects anonymous requests');

  const missing = await request('/api/does-not-exist');
  assert(missing.response.status === 404, 'Unknown API routes return 404');

  const { cookie: demoCookie, user: demoUser } = await login(
    demoEmail,
    demoPassword,
    'Demo customer'
  );

  const me = await request('/api/auth/me', { cookie: demoCookie });
  assert(me.response.status === 200, 'Authenticated profile endpoint responds');
  assert(me.data?.user?._id === demoUser._id, 'Authenticated profile matches the logged-in user');

  const cart = await request('/api/cart', { cookie: demoCookie });
  assert(cart.response.status === 200, 'Authenticated cart endpoint responds');

  const wishlist = await request('/api/wishlist', { cookie: demoCookie });
  assert(wishlist.response.status === 200, 'Authenticated wishlist endpoint responds');

  const orders = await request('/api/orders/my-orders', { cookie: demoCookie });
  assert(orders.response.status === 200, 'Customer orders endpoint responds');

  const nonAdminDashboard = await request('/api/admin/dashboard', { cookie: demoCookie });
  assert(nonAdminDashboard.response.status === 403, 'Customer is blocked from admin APIs');

  if (adminEmail && adminPassword) {
    const { cookie: adminCookie } = await login(adminEmail, adminPassword, 'Admin');

    const dashboard = await request('/api/admin/dashboard', { cookie: adminCookie });
    assert(dashboard.response.status === 200, 'Admin dashboard endpoint responds');

    const adminOrders = await request('/api/orders?limit=5', { cookie: adminCookie });
    assert(adminOrders.response.status === 200, 'Admin orders endpoint responds');

    const adminProducts = await request('/api/products?includeInactive=true&limit=5', {
      cookie: adminCookie,
    });
    assert(adminProducts.response.status === 200, 'Admin product visibility endpoint responds');

    const users = await request('/api/admin/users?limit=5', { cookie: adminCookie });
    assert(users.response.status === 200, 'Admin users endpoint responds');
  } else {
    skipped += 1;
    console.log('SKIP  Admin checks (set SMOKE_ADMIN_EMAIL and SMOKE_ADMIN_PASSWORD)');
  }

  console.log(`\n${checks} checks passed${skipped ? `, ${skipped} group skipped` : ''}.`);
};

main().catch((error) => {
  console.error(`\nFAIL  ${error.message}`);
  console.error('Make sure the API is running, MongoDB Atlas is configured, and `npm run seed` has completed.');
  process.exit(1);
});
