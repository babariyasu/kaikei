import React, { useState } from 'react';
import ProductRegistration from './pages/ProductRegistration';
import SalesScreen from './pages/SalesScreen';
import CheckoutScreen from './pages/CheckoutScreen';
import SalesHistory from './pages/SalesHistory';

const PAGES = { sales: '販売', history: '会計履歴', registration: '商品登録' };

export default function App() {
  const [page, setPage] = useState('sales');
  const [cart, setCart] = useState(null);

  function handleCheckout(cartItems) {
    setCart(cartItems);
    setPage('checkout');
  }

  function handleComplete() {
    setCart(null);
    setPage('sales');
  }

  function handleBack() {
    setPage('sales');
  }

  return (
    <>
      <nav className="nav">
        <span style={{ color: '#fff', fontWeight: 700, fontSize: 16, marginRight: 16, letterSpacing: '-0.02em' }}>
          🛒 Kaikei POS
        </span>
        {Object.entries(PAGES).map(([key, label]) => (
          <button
            key={key}
            className={page === key ? 'active' : ''}
            onClick={() => { setCart(null); setPage(key); }}
          >
            {label}
          </button>
        ))}
      </nav>

      <main className="page">
        {page === 'sales' && <SalesScreen onCheckout={handleCheckout} />}
        {page === 'checkout' && cart && (
          <CheckoutScreen cart={cart} onComplete={handleComplete} onBack={handleBack} />
        )}
        {page === 'history' && <SalesHistory />}
        {page === 'registration' && <ProductRegistration />}
      </main>
    </>
  );
}
