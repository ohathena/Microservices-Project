import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/header';
import Footer from '../components/footer';
import { shoppingApi } from '../utils/api';
import { getLocalOrders } from '../utils/cart';
import {
  Package,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Banknote,
  MapPin,
} from 'lucide-react';

export function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const localOrders = getLocalOrders();
    try {
      const token = localStorage.getItem('cradle_token');
      const savedUser = JSON.parse(localStorage.getItem('cradle_user') || 'null');
      const email = savedUser?.email || localOrders[0]?.customerEmail || '';

      let remoteOrders = [];
      if (token || email) {
        const res = await shoppingApi.getOrders(token, email);
        if (Array.isArray(res)) {
          remoteOrders = res;
        }
      }

      // Merge remote and local orders, deduplicated by orderId
      const seen = new Set();
      const merged = [];
      for (const ord of [...remoteOrders, ...localOrders]) {
        const key = ord.orderId || ord._id;
        if (key && !seen.has(key)) {
          seen.add(key);
          merged.push(ord);
        }
      }
      setOrders(merged);
    } catch {
      setOrders(localOrders);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <div className="flex flex-col min-h-screen bg-white text-[#111111] antialiased">
      <Header />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 sm:px-8 md:px-12 lg:px-16 py-10 md:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-1">
              cradle. Account & Orders
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#111111]">
              Order History
            </h1>
          </div>

          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F6F6F4] border border-neutral-200 text-xs font-bold hover:border-black cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh Orders
          </button>
        </div>

        {loading ? (
          <div className="mt-8 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-40 rounded-2xl bg-[#F6F6F4] animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-10 py-20 text-center bg-[#F6F6F4] rounded-3xl border border-neutral-200/70 max-w-xl mx-auto px-6">
            <Package size={36} className="mx-auto text-neutral-400 mb-3" />
            <h2 className="text-xl font-bold text-[#111111] mb-2">No orders placed yet</h2>
            <p className="text-xs text-neutral-500 mb-6">
              Add hardware to your bag and complete checkout (Card, UPI, Net Banking, or COD) to see your orders here.
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#111111] text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800"
            >
              Browse Catalog <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {orders.map((order) => {
              const isCod = String(order.paymentMethod || '').toUpperCase() === 'COD';
              const createdDate = order.createdAt
                ? new Date(order.createdAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Just now';

              return (
                <div
                  key={order.orderId || order._id}
                  className="rounded-3xl bg-[#F6F6F4] border border-neutral-200 p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-200">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-base font-black text-[#111111]">
                          Order #{order.orderId}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            isCod
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isCod ? <Clock size={11} /> : <CheckCircle2 size={11} />}
                          {order.paymentStatus || (isCod ? 'Pending (COD)' : 'Paid')}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 mt-1">
                        Placed {createdDate} • Ref: {order.txnNumber || 'N/A'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-neutral-500 block">Total</span>
                      <span className="text-2xl font-black text-[#111111]">
                        US${Number(order.amount || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4 text-xs">
                    <div className="flex items-center gap-2 text-neutral-700">
                      {isCod ? <Banknote size={15} /> : <CreditCard size={15} />}
                      <span>
                        Payment: <strong>{order.paymentMethod || 'CARD'}</strong>
                      </span>
                    </div>
                    {order.shippingAddress && (
                      <div className="md:col-span-2 flex items-center gap-2 text-neutral-700">
                        <MapPin size={15} className="shrink-0" />
                        <span>
                          {order.shippingAddress.fullName}, {order.shippingAddress.street},{' '}
                          {order.shippingAddress.city} {order.shippingAddress.postalCode},{' '}
                          {order.shippingAddress.country}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-neutral-200 divide-y divide-neutral-100">
                    {(order.items || []).map((entry, idx) => (
                      <div key={idx} className="p-4 flex items-center justify-between gap-4 text-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={entry.product?.banner || '/images/product_monitor_front.jpg'}
                            alt={entry.product?.name}
                            className="w-12 h-12 rounded-lg bg-[#F6F6F4] object-contain p-1 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-[#111111] truncate">
                              {entry.product?.name || 'Product'}
                            </p>
                            <p className="text-neutral-500">Qty: {entry.unit || 1}</p>
                          </div>
                        </div>
                        <span className="font-bold text-[#111111] shrink-0">
                          US${(Number(entry.product?.price || 0) * Number(entry.unit || 1)).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default Orders;
