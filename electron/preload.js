const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  products: {
    getAll: () => ipcRenderer.invoke('products:getAll'),
    create: (p) => ipcRenderer.invoke('products:create', p),
    update: (p) => ipcRenderer.invoke('products:update', p),
    delete: (id) => ipcRenderer.invoke('products:delete', id),
    decrementStock: (items) => ipcRenderer.invoke('products:decrementStock', items),
  },
  sales: {
    create: (data) => ipcRenderer.invoke('sales:create', data),
    getAll: () => ipcRenderer.invoke('sales:getAll'),
    delete: (id) => ipcRenderer.invoke('sales:delete', id),
  },
  dialog: {
    openImage: () => ipcRenderer.invoke('dialog:openImage'),
  },
  image: {
    load: (filePath) => ipcRenderer.invoke('image:load', filePath),
  },
});
