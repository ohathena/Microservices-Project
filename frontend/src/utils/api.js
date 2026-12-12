const PRODUCTS_CANDIDATES = [
  import.meta.env.DEV ? '/api/products' : '/products',
  import.meta.env.VITE_PRODUCTS_API_URL,
  'http://localhost/products',
  'http://localhost:8002',
].filter(Boolean);

const NEWS_CANDIDATES = [
  import.meta.env.VITE_NEWS_API_URL,
  'http://localhost/news',
  'http://localhost:8004',
].filter(Boolean);

const SHOPPING_CANDIDATES = [
  import.meta.env.VITE_SHOPPING_API_URL,
  'http://localhost/shopping',
  'http://localhost:8003',
].filter(Boolean);

const CUSTOMER_CANDIDATES = [
  '/customer',
  import.meta.env.VITE_CUSTOMER_API_URL,
  'http://localhost/customer',
  'http://localhost:8001',
].filter(Boolean);

const ADMIN_CUSTOMER_BASE = import.meta.env.VITE_ADMIN_CUSTOMER_API_URL || '/customer';
const ADMIN_PRODUCTS_BASE =
  import.meta.env.VITE_ADMIN_PRODUCTS_API_URL ||
  (import.meta.env.DEV ? '/api/products' : '/products');

async function fetchFromBase(base, path, options = {}) {
  const cleanBase = base.replace(/\/$/, '');
  const res = await fetch(`${cleanBase}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || data.message || `HTTP ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return data;
}

async function fetchFromCandidates(candidates, path, options = {}) {
  let lastError;
  for (const base of candidates) {
    try {
      const cleanBase = base.replace(/\/$/, '');
      const res = await fetch(`${cleanBase}${path}`, options);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        return data;
      }
      lastError = new Error(data.error || data.message || `HTTP ${res.status}`);
      lastError.status = res.status;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Service unreachable');
}

export const productsApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.category && params.category !== 'all') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `/?${qs.toString()}` : '/';
    return fetchFromCandidates(PRODUCTS_CANDIDATES, suffix);
  },
  getById: (id) => fetchFromCandidates(PRODUCTS_CANDIDATES, `/${encodeURIComponent(id)}`),
  getByCategory: (category) =>
    fetchFromCandidates(PRODUCTS_CANDIDATES, `/category/${encodeURIComponent(category)}`),
};

export const newsApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    return fetchFromCandidates(NEWS_CANDIDATES, `/?${qs.toString()}`);
  },
  getCategories: () => fetchFromCandidates(NEWS_CANDIDATES, '/categories'),
  getFeatured: (limit = 3) => fetchFromCandidates(NEWS_CANDIDATES, `/featured?limit=${limit}`),
  refresh: () => fetchFromCandidates(NEWS_CANDIDATES, '/refresh', { method: 'POST' }),
};

export const shoppingApi = {
  placeOrder: (payload, token) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return fetchFromCandidates(SHOPPING_CANDIDATES, '/order', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
  },
  getOrders: (token, email) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const qs = email ? `?email=${encodeURIComponent(email)}` : '';
    return fetchFromCandidates(SHOPPING_CANDIDATES, `/orders${qs}`, { headers });
  },
  syncCartItem: (product, qty, token) => {
    if (!token) return Promise.resolve(null);
    return fetchFromCandidates(SHOPPING_CANDIDATES, '/cart', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ product, qty }),
    }).catch(() => null);
  },
};

export const customerApi = {
  login: (email, password) =>
    fetchFromBase(ADMIN_CUSTOMER_BASE, '/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),
  verifyAdmin: (token) =>
    fetchFromBase(ADMIN_CUSTOMER_BASE, '/admin/verify', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  getProfile: (token) =>
    fetchFromCandidates(CUSTOMER_CANDIDATES, '/profile', {
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export const adminProductsApi = {
  create: (product, token) =>
    fetchFromBase(ADMIN_PRODUCTS_BASE, '/product/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(product),
    }),
  update: (id, product, token) =>
    fetchFromBase(ADMIN_PRODUCTS_BASE, `/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(product),
    }),
  delete: (id, token) =>
    fetchFromBase(ADMIN_PRODUCTS_BASE, `/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
};
