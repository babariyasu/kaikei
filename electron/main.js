const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = process.env.NODE_ENV === 'development';

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  setupDatabase();
  setupIpcHandlers();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---- Database setup ----
let db;

function setupDatabase() {
  const Database = require('better-sqlite3');
  const userDataPath = app.getPath('userData');
  const dbPath = path.join(userDataPath, 'kaikei.db');

  db = new Database(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      image_path TEXT
    );
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      total INTEGER NOT NULL,
      received INTEGER NOT NULL,
      change INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      price INTEGER NOT NULL,
      qty INTEGER NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
    );
  `);
}

// ---- IPC Handlers ----
function setupIpcHandlers() {
  // 商品一覧取得
  ipcMain.handle('products:getAll', () => {
    return db.prepare('SELECT * FROM products ORDER BY category, name').all();
  });

  // 商品登録
  ipcMain.handle('products:create', (_, product) => {
    const stmt = db.prepare(
      'INSERT INTO products (name, category, price, stock, image_path) VALUES (?, ?, ?, ?, ?)'
    );
    const result = stmt.run(
      product.name,
      product.category,
      product.price,
      product.stock,
      product.imagePath || null
    );
    return { id: result.lastInsertRowid };
  });

  // 商品更新
  ipcMain.handle('products:update', (_, product) => {
    const stmt = db.prepare(
      'UPDATE products SET name=?, category=?, price=?, stock=?, image_path=? WHERE id=?'
    );
    stmt.run(product.name, product.category, product.price, product.stock, product.imagePath || null, product.id);
    return { ok: true };
  });

  // 商品削除
  ipcMain.handle('products:delete', (_, id) => {
    db.prepare('DELETE FROM products WHERE id=?').run(id);
    return { ok: true };
  });

  // 在庫更新（販売時に呼ぶ）
  ipcMain.handle('products:decrementStock', (_, items) => {
    const stmt = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
    const update = db.transaction((items) => {
      for (const item of items) {
        stmt.run(item.qty, item.id);
      }
    });
    update(items);
    return { ok: true };
  });

  // 会計を保存
  ipcMain.handle('sales:create', (_, { total, received, change, items }) => {
    const insertSale = db.prepare('INSERT INTO sales (total, received, change) VALUES (?, ?, ?)');
    const insertItem = db.prepare('INSERT INTO sale_items (sale_id, product_name, price, qty) VALUES (?, ?, ?, ?)');
    const save = db.transaction(() => {
      const { lastInsertRowid } = insertSale.run(total, received, change);
      for (const item of items) {
        insertItem.run(lastInsertRowid, item.name, item.price, item.qty);
      }
      return lastInsertRowid;
    });
    return { id: save() };
  });

  // 会計履歴を取得（新しい順）
  ipcMain.handle('sales:getAll', () => {
    const sales = db.prepare('SELECT * FROM sales ORDER BY id DESC').all();
    const getItems = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?');
    return sales.map((s) => ({ ...s, items: getItems.all(s.id) }));
  });

  // 会計履歴を削除
  ipcMain.handle('sales:delete', (_, id) => {
    db.prepare('DELETE FROM sales WHERE id=?').run(id);
    return { ok: true };
  });

  // 画像ファイル選択ダイアログ
  ipcMain.handle('dialog:openImage', async () => {
    const result = await dialog.showOpenDialog(win, {
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const srcPath = result.filePaths[0];
    const userDataPath = app.getPath('userData');
    const imagesDir = path.join(userDataPath, 'product-images');
    if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });

    const ext = path.extname(srcPath);
    const destName = `${Date.now()}${ext}`;
    const destPath = path.join(imagesDir, destName);
    fs.copyFileSync(srcPath, destPath);

    return destPath;
  });

  // 画像ファイルをBase64で返す（Reactで表示するため）
  ipcMain.handle('image:load', (_, filePath) => {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const data = fs.readFileSync(filePath);
    const ext = path.extname(filePath).slice(1).toLowerCase();
    const mime = ext === 'jpg' ? 'jpeg' : ext;
    return `data:image/${mime};base64,${data.toString('base64')}`;
  });
}
