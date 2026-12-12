import { shoppingApi } from './api';

const CART_STORAGE_KEY = 'cradle_cart';
const ORDERS_STORAGE_KEY = 'cradle_orders';

export function getCartItems() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((i) => i && typeof i === 'object' && i.name);
  } catch {
    return [];
  }
}

export function saveCartItems(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('cradle-cart-updated', { detail: items }));
  } catch {
    // ignore storage quota errors
  }
}

export function addToCart(product, qty = 1) {
  const items = getCartItems();
  const id = String(product._id || product.id);
  const existingIdx = items.findIndex((i) => String(i.id) === id);

  if (existingIdx >= 0) {
    items[existingIdx] = {
      ...items[existingIdx],
      quantity: items[existingIdx].quantity + qty,
    };
  } else {
    items.push({
      id,
      name: product.name,
      specs: product.desc || product.specs || product.subtitle || 'cradle. Direct Hardware',
      price: Number(product.price || 0),
      quantity: qty,
      image: product.banner || product.image || '/images/product_monitor_front.jpg',
      inStock: product.available !== false,
      type: product.type || 'hardware',
    });
  }

  saveCartItems(items);
  try {
    const token = localStorage.getItem('cradle_token');
    if (token) {
      shoppingApi.syncCartItem(
        {
          _id: id,
          name: product.name,
          desc: product.desc || product.specs || '',
          banner: product.banner || product.image || '',
          type: product.type || 'hardware',
          price: Number(product.price || 0),
          suplier: product.suplier || 'cradle. Direct',
        },
        qty,
        token
      );
    }
  } catch {
    // ignore background sync errors
  }
  return items;
}

export function clearCartStorage() {
  saveCartItems([]);
}

export function getCartCount() {
  return getCartItems().reduce((sum, item) => sum + (item.quantity || 1), 0);
}

export function getLocalOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalOrder(order) {
  try {
    const existing = getLocalOrders();
    const deduped = [order, ...existing.filter((o) => o.orderId !== order.orderId)];
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(deduped));
  } catch {
    // ignore storage errors
  }
}
