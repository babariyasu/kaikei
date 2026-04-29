import React, { useState } from 'react';

export default function CheckoutScreen({ cart, onComplete, onBack }) {
  const [received, setReceived] = useState('');
  const [done, setDone] = useState(false);

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const receivedNum = Number(received) || 0;
  const change = receivedNum - total;

  async function handleComplete() {
    if (receivedNum < total) return;
    await window.api.products.decrementStock(cart.map((i) => ({ id: i.id, qty: i.qty })));
    await window.api.sales.create({
      total,
      received: receivedNum,
      change,
      items: cart.map((i) => ({ name: i.name, price: i.price, qty: i.qty })),
    });
    setDone(true);
  }

  if (done) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="card" style={{ textAlign: 'center', padding: 48, maxWidth: 400 }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>✅</div>
          <h2 style={{ marginBottom: 8 }}>会計完了</h2>
          <p style={{ color: 'var(--muted)', marginBottom: 8 }}>合計：¥{total.toLocaleString()}</p>
          <p style={{ color: 'var(--muted)', marginBottom: 24 }}>
            おつり：<strong style={{ color: 'var(--success)', fontSize: 20 }}>¥{change.toLocaleString()}</strong>
          </p>
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={onComplete}>
            次の会計へ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 8 }}>
      <div className="checkout-layout">
        <div className="card">
          <h2 style={{ marginBottom: 16, fontSize: 18 }}>会計内容</h2>
          <div className="checkout-items">
            {cart.map((item) => (
              <div key={item.id} className="checkout-row">
                <span>{item.name} × {item.qty}</span>
                <span>¥{(item.price * item.qty).toLocaleString()}</span>
              </div>
            ))}
          </div>
          <hr className="checkout-divider" />
          <div className="checkout-total">
            <span>合計</span>
            <span>¥{total.toLocaleString()}</span>
          </div>
        </div>

        <div className="card">
          <div className="form-group">
            <label style={{ fontSize: 15, fontWeight: 600 }}>お預かり金額</label>
            <input
              type="number"
              min="0"
              className="payment-input"
              value={received}
              onChange={(e) => setReceived(e.target.value)}
              placeholder="0"
              autoFocus
            />
          </div>

          <div className="change-display">
            <div className="change-label">おつり</div>
            <div className={`change-amount${received && change < 0 ? ' negative' : ''}`}>
              {received === '' ? '---' : `¥${change.toLocaleString()}`}
            </div>
            {received && change < 0 && (
              <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 4 }}>
                ¥{Math.abs(change).toLocaleString()} 不足しています
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-ghost" onClick={onBack} style={{ flex: 1 }}>戻る</button>
            <button
              className="btn btn-success"
              style={{ flex: 2, fontSize: 16 }}
              disabled={!received || change < 0}
              onClick={handleComplete}
            >
              会計を確定する
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
