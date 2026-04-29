import React, { useState, useEffect } from 'react';

export default function SalesHistory() {
  const [sales, setSales] = useState([]);
  const [openId, setOpenId] = useState(null);

  useEffect(() => { loadSales(); }, []);

  async function loadSales() {
    const list = await window.api.sales.getAll();
    setSales(list);
  }

  async function handleDelete(id) {
    if (!window.confirm('この履歴を削除しますか？')) return;
    await window.api.sales.delete(id);
    loadSales();
  }

  function toggleOpen(id) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  const dailyTotals = sales.reduce((acc, s) => {
    const date = s.created_at.slice(0, 10);
    acc[date] = (acc[date] || 0) + s.total;
    return acc;
  }, {});

  const grandTotal = sales.reduce((sum, s) => sum + s.total, 0);

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* サマリーカード */}
      <div className="card" style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>総売上（全期間）</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--primary)' }}>¥{grandTotal.toLocaleString()}</div>
        </div>
        <div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>会計件数</div>
          <div style={{ fontSize: 26, fontWeight: 800 }}>{sales.length} 件</div>
        </div>
        {Object.keys(dailyTotals).length > 0 && (
          <div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>本日の売上</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--success)' }}>
              ¥{(dailyTotals[new Date().toISOString().slice(0, 10)] || 0).toLocaleString()}
            </div>
          </div>
        )}
      </div>

      {/* 履歴リスト */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 15 }}>
          会計履歴
        </div>
        {sales.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--muted)', padding: 48 }}>
            会計履歴がありません
          </div>
        ) : (
          sales.map((sale) => (
            <div key={sale.id} style={{ borderBottom: '1px solid var(--border)' }}>
              {/* 行ヘッダー */}
              <div
                style={{ display: 'flex', alignItems: 'center', padding: '12px 20px', cursor: 'pointer', gap: 12 }}
                onClick={() => toggleOpen(sale.id)}
              >
                <span style={{ fontSize: 13, color: 'var(--muted)', minWidth: 130 }}>
                  {sale.created_at}
                </span>
                <span style={{ flex: 1, fontSize: 13, color: 'var(--muted)' }}>
                  {sale.items.length} 種類 / {sale.items.reduce((s, i) => s + i.qty, 0)} 点
                </span>
                <span style={{ fontWeight: 700, fontSize: 16 }}>¥{sale.total.toLocaleString()}</span>
                <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 4 }}>
                  {openId === sale.id ? '▲' : '▼'}
                </span>
              </div>

              {/* 展開詳細 */}
              {openId === sale.id && (
                <div style={{ background: 'var(--bg)', padding: '12px 20px 16px', borderTop: '1px solid var(--border)' }}>
                  <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse', marginBottom: 12 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', padding: '4px 0', color: 'var(--muted)', fontWeight: 500 }}>商品名</th>
                        <th style={{ textAlign: 'right', padding: '4px 0', color: 'var(--muted)', fontWeight: 500 }}>単価</th>
                        <th style={{ textAlign: 'right', padding: '4px 0', color: 'var(--muted)', fontWeight: 500 }}>数量</th>
                        <th style={{ textAlign: 'right', padding: '4px 0', color: 'var(--muted)', fontWeight: 500 }}>小計</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sale.items.map((item, i) => (
                        <tr key={i}>
                          <td style={{ padding: '4px 0' }}>{item.product_name}</td>
                          <td style={{ textAlign: 'right', padding: '4px 0' }}>¥{item.price.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '4px 0' }}>{item.qty}</td>
                          <td style={{ textAlign: 'right', padding: '4px 0', fontWeight: 600 }}>¥{(item.price * item.qty).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{ display: 'flex', gap: 16, fontSize: 13, borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                    <span>合計：<strong>¥{sale.total.toLocaleString()}</strong></span>
                    <span>お預かり：<strong>¥{sale.received.toLocaleString()}</strong></span>
                    <span>おつり：<strong>¥{sale.change.toLocaleString()}</strong></span>
                    <span style={{ marginLeft: 'auto' }}>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '3px 12px', fontSize: 12 }}
                        onClick={() => handleDelete(sale.id)}
                      >
                        削除
                      </button>
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
