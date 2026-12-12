import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../components/header';
import Footer from '../components/footer';
import { addToCart } from '../utils/cart';
import { productsApi } from '../utils/api';
import {
  Search,
  ShoppingBag,
  Check,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  AlertCircle,
} from 'lucide-react';

export function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addedId, setAddedId] = useState(null);

  useEffect(() => {
    const urlCat = searchParams.get('category') || 'all';
    const urlSearch = searchParams.get('search') || '';
    setSelectedCategory(urlCat);
    setSearchQuery(urlSearch);
    setDebouncedSearch(urlSearch);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productsApi.getAll({
        page,
        limit: 24,
        category: selectedCategory,
        search: debouncedSearch.trim(),
      });
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Failed to load catalog.');
    } finally {
      setLoading(false);
    }
  }, [page, selectedCategory, debouncedSearch]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const selectCategory = (cat) => {
    setSelectedCategory(cat);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (cat === 'all') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  const handleAdd = (product) => {
    addToCart(product, 1);
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 1600);
  };

  return (
    <div className="flex flex-col min-h-screen bg-white text-[#111111] antialiased">
      <Header />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 py-10 md:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-neutral-200">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
              <SlidersHorizontal size={13} /> cradle. Direct-to-Consumer Catalog
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#111111]">
              All Hardware ({total.toLocaleString()} Items)
            </h1>
          </div>

          <div className="relative w-full md:w-80">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search GPUs, monitors, cases..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F6F6F4] border border-neutral-200 text-xs font-medium focus:outline-none focus:border-[#111111]"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            onClick={() => selectCategory('all')}
            className={`px-3.5 py-2 rounded-full text-xs font-bold uppercase cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#111111] text-white'
                : 'bg-[#F6F6F4] text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => selectCategory(cat)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold uppercase cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#111111] text-white'
                  : 'bg-[#F6F6F4] text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-8 p-5 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-red-800 text-xs">
              <AlertCircle size={18} />
              <span>{error} — ensure the products service is running on port 8002 or nginx `/products`.</span>
            </div>
            <button
              onClick={loadProducts}
              className="px-4 py-2 rounded-full bg-red-800 text-white text-xs font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-80 rounded-2xl bg-[#F6F6F4] animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product) => {
                const isAdded = addedId === product._id;
                return (
                  <div
                    key={product._id}
                    className="rounded-2xl bg-white border border-neutral-200 hover:border-[#111111] transition-all overflow-hidden flex flex-col"
                  >
                    <Link
                      to={`/product/${product._id}`}
                      className="aspect-[4/3] bg-[#F6F6F4] p-4 flex items-center justify-center relative group"
                    >
                      <img
                        src={product.banner || '/images/product_monitor_front.jpg'}
                        alt={product.name}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        loading="lazy"
                      />
                      <span className="absolute top-3 left-3 bg-white text-[#111111] text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border border-neutral-200">
                        {product.type}
                      </span>
                    </Link>
                    <div className="p-4 flex-1 flex flex-col">
                      <Link to={`/product/${product._id}`} className="hover:underline">
                        <h3 className="text-sm font-bold text-[#111111] line-clamp-2 mb-1">
                          {product.name}
                        </h3>
                      </Link>
                      <p className="text-[11px] text-neutral-500 line-clamp-2 mb-4">
                        {product.desc}
                      </p>
                      <div className="mt-auto pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                        <span className="text-base font-black text-[#111111]">
                          US${Number(product.price || 0).toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                            isAdded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#111111] text-white hover:bg-neutral-800'
                          }`}
                        >
                          {isAdded ? <Check size={13} /> : <ShoppingBag size={13} />}
                          <span>{isAdded ? 'Added' : 'Add'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-neutral-300 text-xs font-bold disabled:opacity-40 hover:border-[#111111] cursor-pointer"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <span className="text-xs font-semibold text-neutral-600 px-2">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full border border-neutral-300 text-xs font-bold disabled:opacity-40 hover:border-[#111111] cursor-pointer"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default Catalog;
