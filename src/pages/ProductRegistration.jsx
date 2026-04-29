import React, { useState, useEffect } from 'react';

const EMPTY_FORM = { name: '', category: '', price: '', stock: '', imagePath: '' };

export default function ProductRegistration() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [tableImages, setTableImages] = useState({});

  useEffect(() => { loadProducts(); }, []);

  async function loadProducts() {
    const list = await window.api.products.getAll();
    setProducts(list);
    const imgs = {};
    for (const p of list) {
      if (p.image_path) {
        imgs[p.id] = await window.api.image.load(p.image_path);
      }
    }
    setTableImages(imgs);
  }

  function setField(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function pickImage() {
    const filePath = await window.api.dialog.openImage();
    if (!filePath) return;
    setField('imagePath', filePath);
    const data = await window.api.image.load(filePath);
    setImageData(data);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.category || !form.price || form.stock === '') return;

    const payload = {
      name: form.name,
      category: form.category,
      price: Number(form.price),
      stock: Number(form.stock),
      imagePath: form.imagePath || null,
    };

    if (editId !== null) {
      await window.api.products.update({ ...payload, id: editId });
    } else {
      await window.api.products.create(payload);
    }

    setForm(EMPTY_FORM);
    setImageData(null);
    setEditId(null);
    loadProducts();
  }

  async function handleEdit(p) {
    setEditId(p.id);
    setForm({ name: p.name, category: p.category, price: String(p.price), stock: String(p.stock), imagePath: p.image_path || '' });
    if (p.image_path) {
      const data = await window.api.image.load(p.image_path);
      setImageData(data);
    } else {
      setImageData(null);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('この商品を削除しますか？')) return;
    await window.api.products.delete(id);
    loadProducts();
  }

  function handleCancel() {
    setForm(EMPTY_FORM);
    setImageData(null);
    setEditId(null);
  }

  return (
    <div className="reg-layout">
      {/* 登録フォーム */}
      <div className="card" style={{ alignSelf: 'start' }}>
        <h2 style={{ marginBottom: 20, fontSize: 18 }}>{editId ? '商品を編集' : '商品を登録'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>商品名 *</label>
            <input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="例: コーヒー" required />
          </div>
          <div className="form-group">
            <label>分類 *</label>
            <input
              list="category-options"
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
              placeholder="例: ドリンク"
              required
            />
            <datalist id="category-options">
              {[...new Set(products.map((p) => p.category))].filter(Boolean).sort().map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>
          <div className="form-group">
            <label>価格（税込）*</label>
            <input type="number" min="0" value={form.price} onChange={(e) => setField('price', e.target.value)} placeholder="500" required />
          </div>
          <div className="form-group">
            <label>在庫数 *</label>
            <input type="number" min="0" value={form.stock} onChange={(e) => setField('stock', e.target.value)} placeholder="50" required />
          </div>
          <div className="form-group">
            <label>商品画像（任意）</label>
            {imageData && (
              <img src={imageData} alt="preview" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, marginBottom: 8, display: 'block' }} />
            )}
            <button type="button" className="btn btn-ghost" style={{ width: '100%' }} onClick={pickImage}>
              {imageData ? '画像を変更' : '画像を選択'}
            </button>
            {imageData && (
              <button type="button" className="btn btn-ghost" style={{ width: '100%', marginTop: 4 }} onClick={() => { setImageData(null); setField('imagePath', ''); }}>
                画像を削除
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              {editId ? '更新する' : '登録する'}
            </button>
            {editId && (
              <button type="button" className="btn btn-ghost" onClick={handleCancel}>キャンセル</button>
            )}
          </div>
        </form>
      </div>

      {/* 商品一覧 */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <h2 style={{ marginBottom: 16, fontSize: 18 }}>登録済み商品 ({products.length}件)</h2>
        <div style={{ overflowX: 'auto' }}>
          <table className="product-table">
            <thead>
              <tr>
                <th>画像</th>
                <th>商品名</th>
                <th>分類</th>
                <th>価格</th>
                <th>在庫</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}>商品が登録されていません</td></tr>
              )}
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    {tableImages[p.id]
                      ? <img src={tableImages[p.id]} alt={p.name} />
                      : <div className="product-thumb">📦</div>
                    }
                  </td>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td><span style={{ background: 'var(--bg)', padding: '2px 8px', borderRadius: 12, fontSize: 12 }}>{p.category}</span></td>
                  <td>¥{p.price.toLocaleString()}</td>
                  <td style={{ color: p.stock === 0 ? 'var(--danger)' : 'inherit', fontWeight: p.stock === 0 ? 700 : 400 }}>{p.stock}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost" style={{ padding: '4px 12px', fontSize: 13 }} onClick={() => handleEdit(p)}>編集</button>
                      <button className="btn btn-danger" style={{ padding: '4px 12px', fontSize: 13 }} onClick={() => handleDelete(p.id)}>削除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
