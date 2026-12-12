import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { adminProductsApi, customerApi, productsApi } from '../utils/api';

const EMPTY_PRODUCT = {
  name: '',
  desc: '',
  type: '',
  unit: '10',
  price: '',
  available: true,
  suplier: 'cradle. Direct',
  banner: '',
};

function ProductForm({ value, editing, saving, onChange, onSubmit, onCancel }) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black">{editing ? 'Edit product' : 'Add product'}</h2>
        {editing && (
          <button type="button" onClick={onCancel} aria-label="Cancel edit" className="rounded-full p-2 hover:bg-neutral-100">
            <X size={16} />
          </button>
        )}
      </div>

      <label className="block text-xs font-semibold">
        Product name
        <input required maxLength={160} value={value.name} onChange={(event) => onChange('name', event.target.value)} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-semibold">
          Category
          <input required maxLength={80} value={value.type} onChange={(event) => onChange('type', event.target.value)} placeholder="keyboards" className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-semibold">
          Supplier
          <input maxLength={120} value={value.suplier} onChange={(event) => onChange('suplier', event.target.value)} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
        </label>
      </div>

      <label className="block text-xs font-semibold">
        Description
        <textarea maxLength={2000} rows={3} value={value.desc} onChange={(event) => onChange('desc', event.target.value)} className="mt-1 w-full resize-y rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-semibold">
          Price (USD)
          <input required type="number" min="0" step="0.01" value={value.price} onChange={(event) => onChange('price', event.target.value)} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-semibold">
          Stock
          <input type="number" min="0" step="1" value={value.unit} onChange={(event) => onChange('unit', event.target.value)} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
        </label>
      </div>

      <label className="block text-xs font-semibold">
        Image URL <span className="font-normal text-neutral-500">(optional; blank creates unique product artwork)</span>
        <input type="url" value={value.banner} onChange={(event) => onChange('banner', event.target.value)} placeholder="https://your-image-cdn.example/product.jpg" className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
      </label>

      <label className="flex items-center gap-2 text-xs font-semibold">
        <input type="checkbox" checked={value.available} onChange={(event) => onChange('available', event.target.checked)} />
        Available for sale
      </label>

      <button disabled={saving} className="w-full rounded-full bg-[#111111] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
        {saving ? 'Saving…' : editing ? 'Save changes' : 'Create product'}
      </button>
    </form>
  );
}

export function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem('cradle_admin_token') || '');
  const [authStatus, setAuthStatus] = useState(() => (
    sessionStorage.getItem('cradle_admin_token') ? 'checking' : 'signed-out'
  ));
  const [login, setLogin] = useState({ email: '', password: '' });
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    customerApi.verifyAdmin(token)
      .then(() => {
        if (active) setAuthStatus('authorized');
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          sessionStorage.removeItem('cradle_admin_token');
          setToken('');
        }
        setAuthStatus('signed-out');
        setNotice({ type: 'error', message: error.message || 'Admin access required.' });
      });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (authStatus !== 'authorized') return undefined;
    let active = true;
    productsApi.getAll({ page, limit: 24, search: submittedSearch })
      .then((result) => {
        if (!active) return;
        setProducts(result.products || []);
        setTotal(result.total || 0);
        setTotalPages(result.totalPages || 1);
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setNotice({ type: 'error', message: error.message || 'Could not load products.' });
        setLoading(false);
      });
    return () => { active = false; };
  }, [authStatus, page, reloadKey, submittedSearch]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setNotice(null);
    try {
      const result = await customerApi.login(login.email.trim(), login.password);
      if (!result.token) throw new Error('Sign-in did not return an authentication token.');
      await customerApi.verifyAdmin(result.token);
      sessionStorage.setItem('cradle_admin_token', result.token);
      setToken(result.token);
      setAuthStatus('authorized');
      setLogin((current) => ({ ...current, password: '' }));
    } catch (error) {
      setNotice({ type: 'error', message: error.message || 'Admin sign-in failed.' });
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('cradle_admin_token');
    setToken('');
    setAuthStatus('signed-out');
    setProducts([]);
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const startEditing = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name || '',
      desc: product.desc || '',
      type: product.type || '',
      unit: String(product.unit ?? 0),
      price: String(product.price ?? ''),
      available: product.available !== false,
      suplier: product.suplier || '',
      banner: product.banner?.startsWith('data:image/svg+xml,') ? '' : (product.banner || ''),
    });
    setNotice(null);
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_PRODUCT);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    const payload = {
      ...form,
      unit: Number(form.unit),
      price: Number(form.price),
      banner: form.banner.trim(),
    };
    try {
      if (editingId) {
        await adminProductsApi.update(editingId, payload, token);
        resetForm();
        setNotice({ type: 'success', message: 'Product updated.' });
        setReloadKey((current) => current + 1);
      } else {
        await adminProductsApi.create(payload, token);
        resetForm();
        setNotice({ type: 'success', message: 'Product created.' });
        if (page === 1) setReloadKey((current) => current + 1);
        else setPage(1);
      }
    } catch (error) {
      setNotice({ type: 'error', message: error.message || 'Could not save product.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" from the catalog?`)) return;
    setNotice(null);
    try {
      await adminProductsApi.delete(product._id, token);
      if (editingId === product._id) resetForm();
      setNotice({ type: 'success', message: 'Product deleted.' });
      if (products.length === 1 && page > 1) setPage((current) => current - 1);
      else setReloadKey((current) => current + 1);
    } catch (error) {
      setNotice({ type: 'error', message: error.message || 'Could not delete product.' });
    }
  };

  if (authStatus === 'checking') {
    return <main className="grid min-h-screen place-items-center bg-[#f6f6f4] text-sm font-semibold">Verifying admin access…</main>;
  }

  if (authStatus !== 'authorized') {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f6f6f4] px-4 py-10 text-[#111111]">
        <div className="w-full max-w-md rounded-3xl border border-neutral-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#111111] text-white">
            <ShieldCheck size={23} />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">Cradle. Store Operations</p>
          <h1 className="mt-2 text-3xl font-black">Admin sign in</h1>
          <p className="mt-2 text-sm text-neutral-600">Use your staff account. Access is granted by an administrator; there is no shared default password.</p>
          {notice && (
            <div role="alert" className="mt-5 flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800">
              <AlertCircle size={17} className="mt-0.5 shrink-0" /> {notice.message}
            </div>
          )}
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <label className="block text-xs font-semibold">
              Email
              <input required type="email" autoComplete="username" value={login.email} onChange={(event) => setLogin((current) => ({ ...current, email: event.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm" />
            </label>
            <label className="block text-xs font-semibold">
              Password
              <input required type="password" autoComplete="current-password" value={login.password} onChange={(event) => setLogin((current) => ({ ...current, password: event.target.value }))} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm" />
            </label>
            <button className="w-full rounded-full bg-[#111111] px-4 py-3 text-sm font-bold text-white">Sign in securely</button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f6f4] px-4 py-6 text-[#111111] sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">Cradle. Store Operations</p>
            <h1 className="mt-1 text-3xl font-black">Product catalog</h1>
            <p className="mt-1 text-sm text-neutral-600">{total.toLocaleString()} catalog items</p>
          </div>
          <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-bold hover:bg-neutral-100">
            <LogOut size={15} /> Sign out
          </button>
        </header>

        {notice && (
          <div role="status" className={`mb-5 flex items-center gap-2 rounded-xl p-3 text-sm ${notice.type === 'error' ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>
            {notice.type === 'error' ? <AlertCircle size={17} /> : <Check size={17} />}
            {notice.message}
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4">
              <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSubmittedSearch(search.trim()); }} className="flex min-w-[240px] flex-1 gap-2">
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" className="min-w-0 flex-1 rounded-full border border-neutral-300 px-4 py-2 text-sm" />
                <button aria-label="Search products" className="rounded-full bg-[#111111] p-2.5 text-white"><Search size={16} /></button>
              </form>
              <button onClick={resetForm} className="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-4 py-2 text-sm font-bold hover:bg-neutral-100">
                <Plus size={16} /> New product
              </button>
            </div>

            {loading ? (
              <p className="p-8 text-center text-sm text-neutral-500">Loading catalog…</p>
            ) : products.length === 0 ? (
              <p className="p-8 text-center text-sm text-neutral-500">No matching products.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] text-left text-sm">
                  <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                    <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {products.map((product) => (
                      <tr key={product._id}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img src={product.banner || '/images/product_monitor_front.jpg'} alt="" className="h-12 w-14 rounded-lg bg-neutral-100 object-contain" />
                            <span className="max-w-[240px] font-semibold">{product.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{product.type}</td>
                        <td className="px-4 py-3">{product.unit ?? 0}</td>
                        <td className="px-4 py-3 font-bold">US${Number(product.price || 0).toFixed(2)}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button onClick={() => startEditing(product)} aria-label={`Edit ${product.name}`} className="rounded-lg border border-neutral-200 p-2 hover:bg-neutral-100"><Pencil size={14} /></button>
                            <button onClick={() => handleDelete(product)} aria-label={`Delete ${product.name}`} className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-xs">
              <span className="text-neutral-500">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-full border border-neutral-300 px-3 py-1.5 font-semibold disabled:opacity-40">Previous</button>
                <button disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded-full border border-neutral-300 px-3 py-1.5 font-semibold disabled:opacity-40">Next</button>
              </div>
            </div>
          </section>

          <ProductForm
            value={form}
            editing={Boolean(editingId)}
            saving={saving}
            onChange={updateForm}
            onSubmit={handleSave}
            onCancel={resetForm}
          />
        </div>
      </div>
    </main>
  );
}
