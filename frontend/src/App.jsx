import React from 'react';
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Home } from "./pages/home";
import { Login } from "./pages/loginsignup";
import { Product } from "./pages/product";
import { Catalog } from "./pages/catalog";
import { CookiePolicy } from "./pages/cookie-policy";
import { PrivacyPolicy } from "./pages/privacy-policy";
import { ProductSecurity } from "./pages/product-security";
import { TermsOfUse } from "./pages/terms-of-use";
import { Cart } from "./pages/cart";
import { News } from "./pages/news";
import { Orders } from "./pages/orders";
import { Admin } from "./pages/admin";
import './App.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white text-[#111111] p-6">
          <div className="max-w-md w-full bg-[#F6F6F4] p-6 rounded-2xl border border-neutral-200 space-y-4">
            <h2 className="text-lg font-black">Something went wrong</h2>
            <p className="text-xs text-red-700 font-mono break-all">
              {this.state.error?.message || 'Unknown render error'}
            </p>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('cradle_cart');
                window.location.href = '/';
              }}
              className="px-4 py-2 rounded-xl bg-[#111111] text-white text-xs font-bold cursor-pointer"
            >
              Reset Cache & Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <div>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/product" element={<Product />} />
            <Route path="/products" element={<Catalog />} />
            <Route path="/product/:id" element={<Product />} />
            <Route path="/products/:id" element={<Product />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/product-security" element={<ProductSecurity />} />
            <Route path="/terms-of-use" element={<TermsOfUse />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/news" element={<News />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </BrowserRouter>
      </div>
    </ErrorBoundary>
  );
}

export default App
