import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/header';
import Footer from '../components/footer';
import { getCartItems, saveCartItems, clearCartStorage, saveLocalOrder } from '../utils/cart';
import { shoppingApi } from '../utils/api';
import { formatCardNumber, normalizeCardNumber, validateCardDetails } from '../utils/card-validation';
import {
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  Tag,
  CreditCard,
  Smartphone,
  Building2,
  Banknote,
  Mail,
  CheckCircle2,
  Loader2,
  MapPin,
  Lock,
  AlertCircle,
} from 'lucide-react';

const PAYMENT_METHODS = [
  {
    id: 'CARD',
    title: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay, Amex — demo validation only',
    icon: CreditCard,
  },
  {
    id: 'UPI',
    title: 'UPI / Instant Pay',
    subtitle: 'Mock UPI flow — no money transferred',
    icon: Smartphone,
  },
  {
    id: 'NETBANKING',
    title: 'Net Banking',
    subtitle: 'Bank selection demo — no bank connection',
    icon: Building2,
  },
  {
    id: 'COD',
    title: 'Cash on Delivery (COD)',
    subtitle: 'Pay with cash or UPI at your doorstep upon delivery',
    icon: Banknote,
    badge: 'No Online Fee',
  },
];

export function Cart() {
  const [items, setItems] = useState(() => getCartItems());
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);

  // Checkout steps: 'bag' | 'shipping' | 'payment' | 'confirmed'
  const [step, setStep] = useState('bag');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState(null);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [shipping, setShipping] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('cradle_user') || 'null');
      return {
        fullName: savedUser?.name || '',
        email: savedUser?.email || '',
        phone: '',
        street: '',
        city: '',
        postalCode: '',
        country: 'India',
      };
    } catch {
      return {
        fullName: '',
        email: '',
        phone: '',
        street: '',
        city: '',
        postalCode: '',
        country: 'India',
      };
    }
  });

  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [gatewayReady, setGatewayReady] = useState(false);
  const [cardLastFour, setCardLastFour] = useState('');
  const [cardErrors, setCardErrors] = useState({});
  const [cardDetails, setCardDetails] = useState({
    number: '',
    expiry: '',
    cvv: '',
    name: '',
  });
  const [upiId, setUpiId] = useState('');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  useEffect(() => {
    saveCartItems(items);
  }, [items]);

  const updateQuantity = (id, delta) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = promoApplied ? Number((subtotal * 0.1).toFixed(2)) : 0;
  const total = Math.max(0, Number((subtotal - discount).toFixed(2)));

  const handleApplyPromo = (e) => {
    e.preventDefault();
    if (promoCode.trim().length > 0) {
      setPromoApplied(true);
    }
  };

  const handleShippingSubmit = (e) => {
    e.preventDefault();
    setOrderError(null);
    if (!shipping.fullName.trim() || !shipping.email.trim() || !shipping.street.trim() || !shipping.city.trim() || !shipping.postalCode.trim()) {
      setOrderError('Please fill in all required shipping and contact fields.');
      return;
    }
    setStep('payment');
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setOrderError(null);

    const isCod = paymentMethod === 'COD';

    if (!isCod && !gatewayReady) {
      if (paymentMethod === 'CARD') {
        const errors = validateCardDetails(cardDetails);
        setCardErrors(errors);
        if (Object.keys(errors).length > 0) {
          return;
        }
        setCardLastFour(normalizeCardNumber(cardDetails.number).slice(-4));
        setCardDetails({ number: '', expiry: '', cvv: '', name: '' });
      } else if (paymentMethod === 'UPI') {
        if (!upiId.includes('@')) {
          setOrderError('Please enter a valid UPI ID (e.g. name@upi).');
          return;
        }
      }
      setGatewayReady(true);
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('cradle_token');
      const txnNumber = isCod
        ? `COD-${Date.now().toString().slice(-6)}`
        : `${paymentMethod}-${Date.now().toString().slice(-6)}`;

      const orderPayload = {
        txnNumber,
        paymentMethod,
        shippingAddress: shipping,
        customerEmail: shipping.email,
        customerName: shipping.fullName,
        promoCode: promoApplied ? promoCode.toUpperCase() : '',
        discount,
        items: items.map((i) => ({
          product: {
            _id: String(i.id),
            name: i.name,
            desc: i.specs,
            banner: i.image,
            type: i.type || 'hardware',
            unit: i.quantity,
            price: i.price,
            suplier: 'cradle. Direct',
          },
          unit: i.quantity,
        })),
      };

      const createdOrder = await shoppingApi.placeOrder(orderPayload, token);
      const finalOrder = {
        ...createdOrder,
        paymentMethod: createdOrder.paymentMethod || paymentMethod,
        paymentStatus: createdOrder.paymentStatus || (isCod ? 'Pending (Pay on Delivery)' : 'Demo payment (no charge)'),
        shippingAddress: createdOrder.shippingAddress || shipping,
        customerEmail: shipping.email,
        amount: createdOrder.amount ?? total,
        items: createdOrder.items?.length ? createdOrder.items : orderPayload.items,
        createdAt: createdOrder.createdAt || new Date().toISOString(),
      };

      saveLocalOrder(finalOrder);
      setConfirmedOrder(finalOrder);
      clearCartStorage();
      setItems([]);
      setGatewayReady(false);
      setStep('confirmed');
    } catch (err) {
      setOrderError(err.message || 'Could not place order. Please ensure backend services are running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-white text-[#111111] antialiased">
      <Header />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12 pt-6 pb-20">
        {/* Breadcrumb & Step Indicator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <Link to="/" className="hover:text-black transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-neutral-900">
              {step === 'bag' && 'Shopping Bag'}
              {step === 'shipping' && 'Checkout — Shipping'}
              {step === 'payment' && 'Checkout — Payment'}
              {step === 'confirmed' && 'Order Confirmed'}
            </span>
          </div>

          {step !== 'confirmed' && items.length > 0 && (
            <div className="flex items-center gap-2 text-xs font-bold">
              {[
                { key: 'bag', label: '1. Bag' },
                { key: 'shipping', label: '2. Shipping' },
                { key: 'payment', label: '3. Payment' },
              ].map((s, idx) => (
                <React.Fragment key={s.key}>
                  <span
                    className={`px-3 py-1 rounded-full ${
                      step === s.key
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#F6F6F4] text-neutral-500'
                    }`}
                  >
                    {s.label}
                  </span>
                  {idx < 2 && <span className="text-neutral-300">→</span>}
                </React.Fragment>
              ))}
            </div>
          )}

          <Link
            to="/product"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-black transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Continue Shopping</span>
          </Link>
        </div>

        {/* CONFIRMED ORDER SCREEN */}
        {step === 'confirmed' && confirmedOrder ? (
          <div className="max-w-3xl mx-auto bg-[#F6F6F4] rounded-3xl p-6 sm:p-10 border border-neutral-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 size={26} />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Order Confirmed
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-[#111111]">
                  Thank you, {confirmedOrder.shippingAddress?.fullName || 'Customer'}!
                </h1>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-neutral-200 mb-6 flex items-start gap-3">
              <Mail size={18} className="text-[#111111] mt-0.5 shrink-0" />
              <div className="text-xs text-neutral-700 leading-relaxed">
                <p className="font-bold text-[#111111]">
                  Confirmation email queued for {confirmedOrder.customerEmail}
                </p>
                <p className="text-neutral-500 mt-0.5">
                  Our mail microservice dispatches your itemized receipt automatically via RabbitMQ & Mailpit.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 text-xs">
              <div className="bg-white rounded-2xl p-4 border border-neutral-200">
                <span className="text-neutral-400 font-bold uppercase block mb-1">Order ID</span>
                <span className="text-sm font-black text-[#111111]">{confirmedOrder.orderId}</span>
                <span className="block text-neutral-500 mt-1">Ref: {confirmedOrder.txnNumber}</span>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-neutral-200">
                <span className="text-neutral-400 font-bold uppercase block mb-1">Payment</span>
                <span className="text-sm font-black text-[#111111]">{confirmedOrder.paymentMethod}</span>
                <span className="block text-emerald-700 font-semibold mt-1">
                  {confirmedOrder.paymentStatus}
                </span>
              </div>
            </div>

            {confirmedOrder.shippingAddress && (
              <div className="bg-white rounded-2xl p-4 border border-neutral-200 mb-6 text-xs">
                <span className="text-neutral-400 font-bold uppercase block mb-1">Shipping Address</span>
                <p className="font-semibold text-[#111111]">
                  {confirmedOrder.shippingAddress.fullName} • {confirmedOrder.shippingAddress.phone}
                </p>
                <p className="text-neutral-600 mt-0.5">
                  {confirmedOrder.shippingAddress.street}, {confirmedOrder.shippingAddress.city}{' '}
                  {confirmedOrder.shippingAddress.postalCode}, {confirmedOrder.shippingAddress.country}
                </p>
              </div>
            )}

            <div className="bg-white rounded-2xl p-5 border border-neutral-200 mb-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">
                Items Ordered
              </h3>
              <div className="divide-y divide-neutral-100">
                {(confirmedOrder.items || []).map((entry, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-[#111111]">{entry.product?.name}</p>
                      <p className="text-neutral-500">Qty: {entry.unit}</p>
                    </div>
                    <span className="font-bold text-[#111111]">
                      US${(Number(entry.product?.price || 0) * Number(entry.unit || 1)).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-3 mt-3 border-t border-neutral-200 flex items-center justify-between">
                <span className="text-sm font-bold">Total</span>
                <span className="text-xl font-black">US${Number(confirmedOrder.amount || 0).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/orders"
                  className="px-6 py-3 rounded-xl bg-[#111111] text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800"
                >
                  View Order History
                </Link>
                <Link
                  to="/products"
                  className="px-6 py-3 rounded-xl border border-neutral-300 bg-white text-xs font-bold hover:border-[#111111]"
                >
                  Continue Shopping
                </Link>
              </div>
              <Link
                to="/news"
                className="px-6 py-3 rounded-xl border border-neutral-300 bg-white text-xs font-bold hover:border-[#111111]"
              >
                Read Hardware News
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* EMPTY BAG STATE */
          <div className="py-20 text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mx-auto mb-4 text-neutral-400">
              <ShoppingBag size={28} strokeWidth={1.5} />
            </div>
            <h2 className="text-xl font-bold text-[#111111] mb-2">Your shopping bag is empty</h2>
            <p className="text-xs sm:text-sm text-neutral-500 mb-6 leading-relaxed">
              Explore our D2C catalog of 1,000+ gaming monitors, PC cases, GPUs, and custom hardware.
            </p>
            <Link
              to="/product"
              className="inline-flex items-center gap-2 px-6 py-3 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-neutral-800 transition-colors shadow-sm"
            >
              <span>Explore Catalog</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          /* MAIN 2-COLUMN CART & CHECKOUT LAYOUT */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* LEFT COLUMN (8 Cols) */}
            <div className="lg:col-span-8 space-y-6">
              {orderError && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-xs text-red-800">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{orderError}</span>
                </div>
              )}

              {step === 'bag' && (
                <>
                  <div className="pb-4 border-b border-neutral-200">
                    <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#111111]">
                      Shopping Bag
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500 mt-1">
                      Review {items.reduce((s, i) => s + i.quantity, 0)} item(s) in your bag.
                    </p>
                  </div>

                  <div className="divide-y divide-neutral-200 border-b border-neutral-200">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
                      >
                        <div className="flex items-start gap-4 flex-1 min-w-0">
                          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-[#F6F6F4] rounded-xl border border-neutral-200/70 p-2 flex items-center justify-center shrink-0">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm sm:text-base font-bold text-[#111111] truncate">
                              {item.name}
                            </h3>
                            <p className="text-xs text-neutral-500 mt-0.5 line-clamp-1">{item.specs}</p>
                            <span className="inline-block mt-2 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                              In Stock
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-0 border-neutral-100">
                          <div className="flex items-center border border-neutral-200 rounded-xl bg-white px-2 h-10 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              disabled={item.quantity <= 1}
                              className="w-7 h-7 flex items-center justify-center text-neutral-500 hover:text-black disabled:opacity-30 font-bold"
                              aria-label="Decrease quantity"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="w-7 text-center text-xs font-bold text-black">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              className="w-7 h-7 flex items-center justify-center text-neutral-500 hover:text-black font-bold"
                              aria-label="Increase quantity"
                            >
                              <Plus size={12} />
                            </button>
                          </div>

                          <div className="text-right min-w-[90px]">
                            <span className="text-sm sm:text-base font-black text-[#111111] block">
                              US${(item.price * item.quantity).toFixed(2)}
                            </span>
                            {item.quantity > 1 && (
                              <span className="text-[11px] text-neutral-400 block">
                                US${item.price.toFixed(2)} each
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="p-2 text-neutral-400 hover:text-red-600 transition-colors rounded-lg hover:bg-neutral-50"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs text-neutral-500">
                    <button
                      type="button"
                      onClick={() => setItems([])}
                      className="hover:text-black underline underline-offset-2"
                    >
                      Clear Bag
                    </button>
                    <Link to="/product" className="hover:text-black font-medium">
                      ← Add more items
                    </Link>
                  </div>
                </>
              )}

              {step === 'shipping' && (
                <form onSubmit={handleShippingSubmit} className="bg-[#F6F6F4] p-6 sm:p-8 rounded-3xl border border-neutral-200 space-y-5">
                  <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                    <div className="flex items-center gap-2.5">
                      <MapPin size={18} />
                      <h2 className="text-xl font-black text-[#111111]">Shipping & Contact Details</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep('bag')}
                      className="text-xs font-bold text-neutral-600 hover:text-black underline cursor-pointer"
                    >
                      Edit Bag
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1.5">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={shipping.fullName}
                        onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                        placeholder="Alex Mercer"
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                        Confirmation Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={shipping.email}
                        onChange={(e) => setShipping({ ...shipping, email: e.target.value })}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1.5">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={shipping.phone}
                        onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1.5">Country *</label>
                      <input
                        type="text"
                        required
                        value={shipping.country}
                        onChange={(e) => setShipping({ ...shipping, country: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1.5">Street Address *</label>
                    <input
                      type="text"
                      required
                      value={shipping.street}
                      onChange={(e) => setShipping({ ...shipping, street: e.target.value })}
                      placeholder="42MG Road, Koramangala"
                      className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1.5">City *</label>
                      <input
                        type="text"
                        required
                        value={shipping.city}
                        onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                        placeholder="Bengaluru"
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1.5">Postal Code *</label>
                      <input
                        type="text"
                        required
                        value={shipping.postalCode}
                        onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                        placeholder="560034"
                        className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep('bag')}
                      className="px-5 py-3 rounded-xl border border-neutral-300 bg-white text-xs font-bold hover:border-black cursor-pointer"
                    >
                      Back to Bag
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#111111] text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 cursor-pointer"
                    >
                      <span>Continue to Payment</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </form>
              )}

              {step === 'payment' && (
                <form onSubmit={handlePlaceOrder} className="bg-[#F6F6F4] p-6 sm:p-8 rounded-3xl border border-neutral-200 space-y-6">
                  <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                    <div className="flex items-center gap-2.5">
                      <Lock size={18} />
                      <h2 className="text-xl font-black text-[#111111]">Select Payment Method</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep('shipping')}
                      className="text-xs font-bold text-neutral-600 hover:text-black underline cursor-pointer"
                    >
                      Edit Shipping
                    </button>
                  </div>

                  {/* Payment Options Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map((pm) => {
                      const Icon = pm.icon;
                      const active = paymentMethod === pm.id;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => {
                            setPaymentMethod(pm.id);
                            setGatewayReady(false);
                            setCardLastFour('');
                            setCardErrors({});
                            setOrderError(null);
                          }}
                          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                            active
                              ? 'bg-white border-[#111111] ring-2 ring-[#111111]/10'
                              : 'bg-white/70 border-neutral-200 hover:border-neutral-400'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              active ? 'bg-[#111111] text-white' : 'bg-[#F6F6F4] text-neutral-600'
                            }`}
                          >
                            <Icon size={17} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#111111]">{pm.title}</span>
                              {pm.badge && (
                                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                  {pm.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-neutral-500 mt-1">{pm.subtitle}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {!gatewayReady && <div className="bg-white p-5 rounded-2xl border border-neutral-200">
                    {paymentMethod === 'CARD' && (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[11px] leading-relaxed text-amber-900">
                          BillUpay is a checkout demo only. Use test card details; no real payment is processed.
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-neutral-700 mb-1.5">Card Number</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={23}
                            aria-invalid={Boolean(cardErrors.number)}
                            placeholder="4111 1111 1111 1111"
                            value={cardDetails.number}
                            onChange={(e) => {
                              setCardDetails((current) => ({ ...current, number: formatCardNumber(e.target.value) }));
                              setCardErrors((current) => ({ ...current, number: undefined }));
                            }}
                            className="w-full px-3.5 py-2.5 bg-[#F6F6F4] border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                          />
                          {cardErrors.number && <p role="alert" className="mt-1 text-[11px] text-red-700">{cardErrors.number}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-neutral-700 mb-1.5">Expiry</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              autoComplete="off"
                              maxLength={5}
                              aria-invalid={Boolean(cardErrors.expiry)}
                              placeholder="MM/YY"
                              value={cardDetails.expiry}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                const expiry = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
                                setCardDetails((current) => ({ ...current, expiry }));
                                setCardErrors((current) => ({ ...current, expiry: undefined }));
                              }}
                              className="w-full px-3.5 py-2.5 bg-[#F6F6F4] border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                            />
                            {cardErrors.expiry && <p role="alert" className="mt-1 text-[11px] text-red-700">{cardErrors.expiry}</p>}
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-neutral-700 mb-1.5">CVV</label>
                            <input
                              type="password"
                              inputMode="numeric"
                              autoComplete="off"
                              maxLength={4}
                              aria-invalid={Boolean(cardErrors.cvv)}
                              placeholder="123"
                              value={cardDetails.cvv}
                              onChange={(e) => {
                                setCardDetails((current) => ({ ...current, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }));
                                setCardErrors((current) => ({ ...current, cvv: undefined }));
                              }}
                              className="w-full px-3.5 py-2.5 bg-[#F6F6F4] border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                            />
                            {cardErrors.cvv && <p role="alert" className="mt-1 text-[11px] text-red-700">{cardErrors.cvv}</p>}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-neutral-700 mb-1.5">Name on Card</label>
                          <input
                            type="text"
                            autoComplete="off"
                            aria-invalid={Boolean(cardErrors.name)}
                            placeholder="Test Customer"
                            value={cardDetails.name}
                            onChange={(e) => {
                              setCardDetails((current) => ({ ...current, name: e.target.value }));
                              setCardErrors((current) => ({ ...current, name: undefined }));
                            }}
                            className="w-full px-3.5 py-2.5 bg-[#F6F6F4] border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                          />
                          {cardErrors.name && <p role="alert" className="mt-1 text-[11px] text-red-700">{cardErrors.name}</p>}
                        </div>
                      </div>
                    )}

                    {paymentMethod === 'UPI' && (
                      <div>
                        <label className="block text-xs font-bold text-neutral-700 mb-1.5">UPI ID</label>
                        <input
                          type="text"
                          placeholder="username@okaxis"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#F6F6F4] border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1.5">
                          Instant payment request will be simulated upon placing order.
                        </p>
                      </div>
                    )}

                    {paymentMethod === 'NETBANKING' && (
                      <div>
                        <label className="block text-xs font-bold text-neutral-700 mb-1.5">Select Your Bank</label>
                        <select
                          value={selectedBank}
                          onChange={(e) => setSelectedBank(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#F6F6F4] border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black"
                        >
                          <option>HDFC Bank</option>
                          <option>ICICI Bank</option>
                          <option>State Bank of India (SBI)</option>
                          <option>Axis Bank</option>
                          <option>Kotak Mahindra Bank</option>
                        </select>
                      </div>
                    )}

                    {paymentMethod === 'COD' && (
                      <div className="flex items-start gap-3">
                        <Banknote size={20} className="text-emerald-700 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-[#111111]">Cash on Delivery Selected</p>
                          <p className="text-neutral-600 mt-1">
                            Pay <strong>US${total.toFixed(2)}</strong> in cash or UPI when your cradle. package arrives at{' '}
                            <strong>{shipping.street}, {shipping.city}</strong>. An order confirmation email will be sent to{' '}
                            <strong>{shipping.email}</strong>.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>}

                  {gatewayReady && paymentMethod !== 'COD' && (
                    <div className="overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white shadow-xl">
                      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-7">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-300 text-slate-950">
                            <ShieldCheck size={21} />
                          </span>
                          <div>
                            <p className="text-lg font-black tracking-tight">BillUpay</p>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-200">Demo checkout</p>
                          </div>
                        </div>
                        <span className="rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1 text-[10px] font-bold text-emerald-200">
                          SIMULATION
                        </span>
                      </div>
                      <div className="space-y-5 px-5 py-6 sm:px-7">
                        <div className="flex items-end justify-between gap-4">
                          <div>
                            <p className="text-[11px] text-slate-300">Paying</p>
                            <p className="mt-1 text-sm font-bold">cradle. store</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[11px] text-slate-300">Total</p>
                            <p className="mt-1 text-2xl font-black">US${total.toFixed(2)}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                          <div className="flex items-center gap-3">
                            <CreditCard size={18} className="text-cyan-200" />
                            <div>
                              <p className="text-xs font-bold">{paymentMethod === 'CARD' ? `Card ending in ${cardLastFour}` : paymentMethod}</p>
                              <p className="mt-0.5 text-[10px] text-slate-300">
                                {paymentMethod === 'UPI' ? 'Demo UPI payment' : paymentMethod === 'NETBANKING' ? selectedBank : 'Credit / debit'}
                              </p>
                            </div>
                          </div>
                          <CheckCircle2 size={17} className="text-emerald-300" />
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-300">
                          Demo only: this does not contact a bank, charge a card, or move money. Completing this creates a demo order.
                        </p>
                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setGatewayReady(false);
                              setCardLastFour('');
                            }}
                            className="rounded-xl border border-white/20 px-5 py-3 text-xs font-bold text-white hover:bg-white/10"
                          >
                            Edit payment details
                          </button>
                          <button
                            type="submit"
                            disabled={submitting}
                            className="rounded-xl bg-cyan-300 px-6 py-3 text-xs font-black uppercase tracking-wider text-slate-950 hover:bg-cyan-200 disabled:opacity-60"
                          >
                            {submitting ? 'Confirming...' : 'Payment Done'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setGatewayReady(false);
                        setStep('shipping');
                      }}
                      className="px-5 py-3 rounded-xl border border-neutral-300 bg-white text-xs font-bold hover:border-black cursor-pointer"
                    >
                      Back
                    </button>
                    {!gatewayReady && (
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#111111] text-white text-xs font-bold uppercase tracking-wider hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
                      >
                        {submitting ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />
                            <span>Confirming Order...</span>
                          </>
                        ) : (
                          <>
                            <span>
                              {paymentMethod === 'COD'
                                ? `Place COD Order (US$${total.toFixed(2)})`
                                : `Continue to BillUpay — US$${total.toFixed(2)}`}
                            </span>
                            <Check size={14} />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>

            {/* RIGHT COLUMN: ORDER SUMMARY (4 Cols) */}
            <div className="lg:col-span-4">
              <div className="bg-[#F6F6F4] p-6 sm:p-7 rounded-2xl border border-neutral-200/60 space-y-6">
                <h2 className="text-lg font-bold text-[#111111]">Order Summary</h2>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                    <span className="font-semibold text-[#111111]">US${subtotal.toFixed(2)}</span>
                  </div>

                  {promoApplied && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Promo Discount (10%)</span>
                      <span>-US${discount.toFixed(2)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-neutral-600">
                    <span>Estimated Shipping</span>
                    <span className="font-semibold text-emerald-700">FREE</span>
                  </div>

                  <div className="pt-3 border-t border-neutral-200/80 flex items-baseline justify-between">
                    <div>
                      <span className="text-sm font-bold text-[#111111] block">Total</span>
                      <span className="text-[11px] text-neutral-500">Including all applicable taxes</span>
                    </div>
                    <span className="text-2xl sm:text-3xl font-black text-[#111111] tracking-tight">
                      US${total.toFixed(2)}
                    </span>
                  </div>
                </div>

                {step === 'bag' && (
                  <>
                    <form onSubmit={handleApplyPromo} className="pt-1">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                          <input
                            type="text"
                            value={promoCode}
                            onChange={(e) => setPromoCode(e.target.value)}
                            placeholder="Promo code (e.g. CRADLE10)"
                            disabled={promoApplied}
                            className="w-full pl-9 pr-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:border-black uppercase placeholder:normal-case"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={promoApplied || !promoCode.trim()}
                          className="px-4 py-2 bg-neutral-900 text-white text-xs font-bold rounded-xl hover:bg-black disabled:opacity-40 cursor-pointer"
                        >
                          {promoApplied ? 'Applied' : 'Apply'}
                        </button>
                      </div>
                      {promoApplied && (
                        <p className="text-[11px] text-emerald-700 font-semibold mt-1.5">
                          ✓ 10% promo discount applied!
                        </p>
                      )}
                    </form>

                    <button
                      type="button"
                      onClick={() => setStep('shipping')}
                      className="w-full py-4 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-neutral-800 transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Proceed to Checkout</span>
                      <ArrowRight size={14} />
                    </button>
                  </>
                )}

                <div className="pt-4 border-t border-neutral-200/60 space-y-2.5 text-xs text-neutral-600">
                  <div className="flex items-center gap-2.5">
                    <Truck size={14} className="text-black shrink-0" />
                    <span>Free 2-Day Air Shipping</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck size={14} className="text-black shrink-0" />
                    <span>3-Year Hardware Warranty</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <RotateCcw size={14} className="text-black shrink-0" />
                    <span>30-Day Money-Back Guarantee</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default Cart;
