import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/header';
import Footer from '../components/footer';
import { addToCart } from '../utils/cart';
import { productsApi } from '../utils/api';
import {
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  ChevronRight,
  Heart,
  ShoppingBag,
  Award,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Package,
} from 'lucide-react';

export function Product() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [cartAlert, setCartAlert] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    setError(null);
    setQuantity(1);
    try {
      let item = null;
      if (id) {
        item = await productsApi.getById(id);
      } else {
        const res = await productsApi.getAll({ page: 1, limit: 1 });
        item = (res.products && res.products[0]) || null;
      }

      if (!item || !item._id) {
        throw new Error('Product not found');
      }

      setProduct(item);

      if (item.type) {
        const relRes = await productsApi.getAll({ category: item.type, limit: 5 });
        const relItems = (relRes.products || []).filter((p) => p._id !== item._id).slice(0, 4);
        setRelated(relItems);
      }
    } catch (err) {
      setError(err.message || 'Unable to load product from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    window.scrollTo(0, 0);
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, quantity);
    setCartAlert(true);
    setTimeout(() => setCartAlert(false), 3500);
  };

  const totalPrice = product ? (Number(product.price || 0) * quantity).toFixed(2) : '0.00';

  return (
    <div className="flex flex-col min-h-screen bg-white text-[#111111] antialiased">
      <Header />

      {cartAlert && product && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#111111] text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-neutral-800">
          <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Check size={16} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-xs font-bold">Added to Shopping Bag</p>
            <p className="text-[11px] text-neutral-400">
              {quantity}x {product.name}
            </p>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12 pt-6 pb-16">
        <nav className="flex items-center justify-between text-xs text-neutral-500 mb-6">
          <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap">
            <Link to="/" className="hover:text-black transition-colors">
              Home
            </Link>
            <ChevronRight size={12} />
            <Link to="/products" className="hover:text-black transition-colors">
              Catalog
            </Link>
            {product?.type && (
              <>
                <ChevronRight size={12} />
                <Link
                  to={`/products?category=${encodeURIComponent(product.type)}`}
                  className="hover:text-black transition-colors uppercase"
                >
                  {product.type}
                </Link>
              </>
            )}
            {product?.name && (
              <>
                <ChevronRight size={12} />
                <span className="font-semibold text-[#111111] truncate max-w-[240px]">
                  {product.name}
                </span>
              </>
            )}
          </div>
        </nav>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 aspect-[4/3] rounded-3xl bg-[#F6F6F4] animate-pulse" />
            <div className="lg:col-span-5 space-y-4">
              <div className="h-8 bg-[#F6F6F4] rounded-xl animate-pulse w-3/4" />
              <div className="h-6 bg-[#F6F6F4] rounded-xl animate-pulse w-1/3" />
              <div className="h-32 bg-[#F6F6F4] rounded-2xl animate-pulse" />
            </div>
          </div>
        ) : error ? (
          <div className="p-8 rounded-3xl bg-red-50 border border-red-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-red-800">
              <AlertCircle size={20} />
              <div>
                <p className="text-sm font-bold">Could not load product</p>
                <p className="text-xs text-red-600">{error} — ensure the products service is running.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={loadProduct}
                className="px-4 py-2 rounded-full bg-red-800 text-white text-xs font-bold cursor-pointer"
              >
                Retry
              </button>
              <Link
                to="/products"
                className="px-4 py-2 rounded-full border border-red-300 text-red-900 text-xs font-bold"
              >
                Browse Catalog
              </Link>
            </div>
          </div>
        ) : product ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Product Visual */}
              <div className="lg:col-span-7">
                <div className="bg-[#F6F6F4] rounded-3xl border border-neutral-200/70 p-8 sm:p-14 aspect-[4/3] flex items-center justify-center relative">
                  <img
                    src={product.banner || '/images/product_monitor_front.jpg'}
                    alt={product.name}
                    className="max-h-full max-w-full object-contain"
                  />
                  <span className="absolute top-5 left-5 bg-[#111111] text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                    {product.type}
                  </span>
                </div>
              </div>

              {/* Product Details & Buy Box */}
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                      {product.suplier || 'cradle. Direct'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        product.available !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      <CheckCircle2 size={12} />
                      {product.available !== false ? `In Stock (${product.unit ?? 10} units)` : 'Out of Stock'}
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#111111]">
                    {product.name}
                  </h1>
                </div>

                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-black text-[#111111]">
                    US${Number(product.price || 0).toFixed(2)}
                  </span>
                  <span className="text-xs text-neutral-500">Direct D2C Price</span>
                </div>

                <p className="text-sm text-neutral-600 leading-relaxed border-y border-neutral-200 py-5">
                  {product.desc}
                </p>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#F6F6F4] p-3.5 rounded-xl border border-neutral-200/60">
                    <span className="text-neutral-400 font-bold uppercase block mb-0.5">Category</span>
                    <span className="font-bold text-[#111111] uppercase">{product.type}</span>
                  </div>
                  <div className="bg-[#F6F6F4] p-3.5 rounded-xl border border-neutral-200/60">
                    <span className="text-neutral-400 font-bold uppercase block mb-0.5">Supplier</span>
                    <span className="font-bold text-[#111111]">{product.suplier || 'cradle. Direct'}</span>
                  </div>
                </div>

                {/* Quantity + Add to Cart */}
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex items-center border border-neutral-300 rounded-xl bg-white px-2 h-12">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 flex items-center justify-center font-bold text-neutral-600 hover:text-black cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-8 h-8 flex items-center justify-center font-bold text-neutral-600 hover:text-black cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={product.available === false}
                    className="flex-1 h-12 bg-[#111111] text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
                  >
                    <ShoppingBag size={15} />
                    <span>Add to Bag • US${totalPrice}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsWishlisted((w) => !w)}
                    aria-label="Toggle wishlist"
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                      isWishlisted
                        ? 'border-red-500 bg-red-50 text-red-600'
                        : 'border-neutral-300 text-neutral-600 hover:border-black'
                    }`}
                  >
                    <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <Link
                  to="/cart"
                  className="w-full py-3 rounded-xl border border-neutral-300 text-xs font-bold text-center block hover:border-[#111111] transition-colors"
                >
                  View Shopping Bag & Checkout →
                </Link>

                <div className="pt-4 border-t border-neutral-200 grid grid-cols-2 gap-3 text-xs text-neutral-600">
                  <div className="flex items-center gap-2">
                    <Truck size={15} className="text-[#111111]" />
                    <span>Free Express Shipping</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={15} className="text-[#111111]" />
                    <span>3-Year D2C Warranty</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <RotateCcw size={15} className="text-[#111111]" />
                    <span>30-Day Returns</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Award size={15} className="text-[#111111]" />
                    <span>COD & Online Pay</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Related Products from Backend */}
            {related.length > 0 && (
              <section className="mt-16 pt-10 border-t border-neutral-200">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl sm:text-2xl font-black text-[#111111]">
                    More in {product.type}
                  </h2>
                  <Link
                    to={`/products?category=${encodeURIComponent(product.type)}`}
                    className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                  >
                    View all <ArrowRight size={13} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {related.map((item) => (
                    <Link
                      key={item._id}
                      to={`/product/${item._id}`}
                      className="group rounded-2xl bg-[#F6F6F4] p-5 border border-neutral-200/60 hover:border-[#111111] transition-all flex flex-col"
                    >
                      <div className="aspect-square flex items-center justify-center p-3 mb-3">
                        <img
                          src={item.banner || '/images/product_monitor_front.jpg'}
                          alt={item.name}
                          className="max-h-36 object-contain group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <h3 className="text-sm font-bold text-[#111111] line-clamp-2 group-hover:underline mb-2">
                        {item.name}
                      </h3>
                      <span className="mt-auto text-sm font-black text-[#111111]">
                        US${Number(item.price || 0).toFixed(2)}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="py-20 text-center">
            <Package size={32} className="mx-auto text-neutral-400 mb-3" />
            <p className="text-sm font-bold">No product found.</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default Product;
