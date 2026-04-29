import React, { useState, useEffect } from 'react';

export default function SalesScreen({ onCheckout }) {
  const [products, setProducts] = useState([]);
  const [images, setImages] = useState({});
  const [activeCategory, setActiveCategory] = useState('すべて');
  const [cart, setCart] = useState([]);

  useEffect(() => { loadProducts(); }, []);

  async function loadProducts() {
    const list = await window.api.products.getAll();
    setProducts(list);
    const imgs = {};
    for (const p of list) {
      if (p.image_path) imgs[p.id] = await window.api.image.load(p.image_path);
    }
    setImages(imgs);
  }

  const categories = ['すべて', ...Array.from(new Set(products.map((p) => p.category)))];
  const filtered = activeCategory === 'すべて' ? products : products.filter((p) => p.category === activeCategory);

  function addToCart(product) {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) return prev;
        return prev.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...product, qty: 1 }];
    });
  }

  function setQty(id, qty) {
    const product = products.find((p) => p.id === id);
    if (qty < 1) { removeFromCart(id); return; }
    if (product && qty > product.stock) return;
    setCart((prev) => prev.map((i) => i.id === id ? { ...i, qty } : i));
  }

  function removeFromCart(id) {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  function handleCheckout() {
    if (cart.length === 0) return;
    onCheckout(cart);
  }

  return (
    <div className="sales-layout">
      {/* 商品エリア */}
      <div>
        <div className="category-tabs">
          {categories.map((cat) => (
            <button key={cat} className={`category-tab${activeCategory === cat ? ' active' : ''}`} onClick={() => setActiveCategory(cat)}>
              {cat}
            </button>
          ))}
        </div>
        <div className="product-grid">
          {filtered.map((p) => (
            <div
              key={p.id}
              className={`product-card${p.stock === 0 ? ' out-of-stock' : ''}`}
              onClick={() => addToCart(p)}
            >
              {images[p.id]
                ? <img src={images[p.id]} alt={p.name} />
                : <div className="no-img">📦</div>
              }
              <div className="name">{p.name}</div>
              <div className="price">¥{p.price.toLocaleString()}</div>
              <div className="stock">{p.stock === 0 ? '在庫なし' : `在庫 ${p.stock}`}</div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--muted)', padding: 48 }}>商品がありません</div>
          )}
        </div>
      </div>

      {/* カートパネル */}
      <div className="cart-panel card">
        <h3 style={{ fontSize: 16, marginBottom: 8 }}>カート</h3>
        {cart.length === 0
          ? <div className="cart-empty">商品を選択してください</div>
          : (
            <div className="cart-items">
              {cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <div className="item-name">{item.name}</div>
                  <div className="item-row">
                    <div className="qty-control">
                      <button onClick={() => setQty(item.id, item.qty - 1)}>−</button>
                      <span>{item.qty}</span>
                      <button onClick={() => setQty(item.id, item.qty + 1)}>＋</button>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 13, color: 'var(--muted)' }}>¥{item.price.toLocaleString()} × {item.qty}</div>
                      <div style={{ fontWeight: 700 }}>¥{(item.price * item.qty).toLocaleString()}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    style={{ fontSize: 11, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', marginTop: 4 }}
                  >
                    削除
                  </button>
                </div>
              ))}
            </div>
          )
        }

        <div className="cart-total">
          <div className="label">合計金額</div>
          <div className="amount">¥{total.toLocaleString()}</div>
        </div>

        <button
          className="btn btn-success"
          style={{ width: '100%', padding: '14px', fontSize: 16 }}
          disabled={cart.length === 0}
          onClick={handleCheckout}
        >
          会計へ進む
        </button>

        {cart.length > 0 && (
          <button className="btn btn-ghost" style={{ width: '100%' }} onClick={() => setCart([])}>
            カートをリセット
          </button>
        )}
      </div>
    </div>
  );
}
