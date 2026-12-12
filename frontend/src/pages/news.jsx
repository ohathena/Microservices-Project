import React, { useState, useEffect, useCallback } from 'react';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  Search,
  RefreshCw,
  ExternalLink,
  Clock,
  Newspaper,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
} from 'lucide-react';

const NEWS_API_CANDIDATES = [
  import.meta.env.VITE_NEWS_API_URL,
  'http://localhost/news',
  'http://localhost:8004',
].filter(Boolean);

async function fetchNewsEndpoint(path, options = {}) {
  let lastError;
  for (const base of NEWS_API_CANDIDATES) {
    try {
      const cleanBase = base.replace(/\/$/, '');
      const res = await fetch(`${cleanBase}${path}`, options);
      if (res.ok) {
        return await res.json();
      }
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Unable to reach News service');
}

function formatDate(dateStr) {
  if (!dateStr) return 'Recently';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function News() {
  const [articles, setArticles] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState(['All', 'GPU', 'CPU', 'Monitors', 'Gaming PCs', 'Components', 'Industry']);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [lastScrapedAt, setLastScrapedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [activeArticle, setActiveArticle] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadMetadata = useCallback(async () => {
    try {
      const [catData, featData] = await Promise.all([
        fetchNewsEndpoint('/categories'),
        fetchNewsEndpoint('/featured?limit=3'),
      ]);
      if (catData?.categories) setCategories(catData.categories);
      if (catData?.counts) setCategoryCounts(catData.counts);
      if (featData?.featured) setFeatured(featData.featured);
    } catch {
      // Metadata failures are handled by main list error state
    }
  }, []);

  const loadNews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '9',
      });
      if (selectedCategory && selectedCategory !== 'All') {
        params.set('category', selectedCategory);
      }
      if (debouncedSearch.trim()) {
        params.set('search', debouncedSearch.trim());
      }

      const data = await fetchNewsEndpoint(`/?${params.toString()}`);
      setArticles(data.articles || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setLastScrapedAt(data.lastScrapedAt || null);
    } catch (err) {
      setError(err.message || 'Failed to load hardware news.');
    } finally {
      setLoading(false);
    }
  }, [page, selectedCategory, debouncedSearch]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await fetchNewsEndpoint('/refresh', { method: 'POST' });
      await Promise.all([loadMetadata(), loadNews()]);
    } catch (err) {
      setError(`Refresh failed: ${err.message}`);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-white text-[#111111] antialiased">
      <Header />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 py-10 md:py-16">
        {/* Top Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-neutral-200">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
              <Newspaper size={14} /> cradle. Editorial & Live Hardware Feed
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-[#111111] mb-3">
              News & Stories
            </h1>
            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
              Live hardware announcements, GPU & CPU benchmarks, display breakthroughs, and industry dispatches curated by the cradle. news service.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {lastScrapedAt && (
              <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500 bg-[#F6F6F4] px-3 py-2 rounded-full">
                <Clock size={13} />
                Updated {formatDate(lastScrapedAt)}
              </span>
            )}
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold hover:bg-neutral-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Refreshing Feeds...' : 'Refresh Feeds'}
            </button>
          </div>
        </div>

        {/* Featured Stories */}
        {featured.length > 0 && !debouncedSearch && selectedCategory === 'All' && page === 1 && (
          <section className="mt-10">
            <div className="flex items-center gap-2 mb-5">
              <Sparkles size={16} className="text-[#111111]" />
              <h2 className="text-sm font-black uppercase tracking-wider text-neutral-900">
                Featured Dispatches
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {featured.map((item, idx) => (
                <article
                  key={item.slug || item._id || idx}
                  onClick={() => setActiveArticle(item)}
                  className="group cursor-pointer rounded-2xl overflow-hidden bg-[#F6F6F4] border border-neutral-200/70 hover:border-neutral-400 transition-all flex flex-col"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-neutral-200 relative">
                    <img
                      src={item.image || 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80'}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-[#111111]/85 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
                      {item.category || 'Hardware'}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between text-[11px] text-neutral-500 mb-2">
                      <span className="font-semibold text-neutral-700">{item.source}</span>
                      <span>{formatDate(item.publishedAt)}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#111111] group-hover:underline line-clamp-2 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-neutral-600 line-clamp-2 mt-auto">
                      {item.summary}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Filter & Search Bar */}
        <section className="mt-12 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              const count = categoryCounts[cat];
              return (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white'
                      : 'bg-[#F6F6F4] text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {cat}
                  {typeof count === 'number' ? ` (${count})` : ''}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hardware news..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F6F6F4] border border-neutral-200 text-xs font-medium text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:border-[#111111]"
            />
          </div>
        </section>

        {/* Error State */}
        {error && (
          <div className="mt-8 p-5 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-red-800">
              <AlertCircle size={18} />
              <div>
                <p className="text-xs font-bold">Could not reach the News microservice</p>
                <p className="text-[11px] text-red-600">{error} — ensure the news service is running on port 8004 or nginx `/news`.</p>
              </div>
            </div>
            <button
              onClick={loadNews}
              className="px-3.5 py-2 rounded-full bg-red-800 text-white text-xs font-bold hover:bg-red-900 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Articles Grid */}
        <section className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-2xl bg-[#F6F6F4] h-80 animate-pulse border border-neutral-200/50" />
              ))}
            </div>
          ) : articles.length === 0 ? (
            <div className="py-20 text-center bg-[#F6F6F4] rounded-2xl border border-neutral-200/60">
              <p className="text-sm font-bold text-neutral-800">No stories match your filter.</p>
              <p className="text-xs text-neutral-500 mt-1">Try another category or clear your search query.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4 text-xs text-neutral-500">
                <span>Showing {articles.length} of {total} stories</span>
                <span>Page {page} of {totalPages}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {articles.map((article, idx) => (
                  <article
                    key={article.slug || article._id || idx}
                    onClick={() => setActiveArticle(article)}
                    className="group cursor-pointer rounded-2xl bg-white border border-neutral-200 hover:border-[#111111] transition-all overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-neutral-100 relative">
                      <img
                        src={article.image || 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80'}
                        alt={article.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <span className="absolute top-3 left-3 bg-white/95 text-[#111111] text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                        {article.category || 'News'}
                      </span>
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between text-[11px] text-neutral-500 mb-2">
                        <span className="font-semibold text-neutral-700">{article.source}</span>
                        <span>{formatDate(article.publishedAt)}</span>
                      </div>

                      <h3 className="text-base font-bold text-[#111111] group-hover:underline line-clamp-2 mb-2">
                        {article.title}
                      </h3>

                      <p className="text-xs text-neutral-600 leading-relaxed line-clamp-3 mb-4">
                        {article.summary}
                      </p>

                      <div className="mt-auto pt-3 border-t border-neutral-100 flex items-center justify-between text-xs font-bold text-[#111111]">
                        <span>Read Dispatch</span>
                        <ExternalLink size={13} className="text-neutral-400 group-hover:text-[#111111]" />
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Pagination */}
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
                    {page} / {totalPages}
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
        </section>
      </main>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-neutral-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full bg-neutral-100">
              <img
                src={activeArticle.image || 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80'}
                alt={activeArticle.title}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 text-[#111111] flex items-center justify-center shadow-md hover:bg-white cursor-pointer"
              >
                <X size={18} />
              </button>
              <span className="absolute bottom-4 left-4 bg-[#111111] text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                {activeArticle.category}
              </span>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 mb-3">
                <span className="font-bold text-[#111111]">{activeArticle.source}</span>
                <span>•</span>
                <span>{activeArticle.author || 'Editorial Staff'}</span>
                <span>•</span>
                <span>{formatDate(activeArticle.publishedAt)}</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black text-[#111111] leading-snug mb-4">
                {activeArticle.title}
              </h2>

              <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line mb-6">
                {activeArticle.content || activeArticle.summary}
              </p>

              <div className="flex items-center justify-between pt-5 border-t border-neutral-200">
                <button
                  onClick={() => setActiveArticle(null)}
                  className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-bold hover:border-[#111111] cursor-pointer"
                >
                  Close
                </button>
                {activeArticle.sourceUrl && (
                  <a
                    href={activeArticle.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold hover:bg-neutral-800"
                  >
                    Read Full Story on {activeArticle.source} <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default News;
