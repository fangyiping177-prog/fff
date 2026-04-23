const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // System stats
  getSystemStats: () => ipcRenderer.invoke('get-system-stats'),

  // Scrape operations
  startScrape: (keyword) => ipcRenderer.invoke('start-scrape', keyword),
  stopScrape: () => ipcRenderer.invoke('stop-scrape'),
  getScrapeResults: () => ipcRenderer.invoke('get-scrape-results'),

  // Materials
  getMaterials: (filters) => ipcRenderer.invoke('get-materials', filters),
  getMaterialDetail: (id) => ipcRenderer.invoke('get-material-detail', id),

  // Content generation
  generateContent: (options) => ipcRenderer.invoke('generate-content', options),
  getGeneratedContent: () => ipcRenderer.invoke('get-generated-content'),
  saveContent: (content) => ipcRenderer.invoke('save-content', content),
  deleteContent: (id) => ipcRenderer.invoke('delete-content', id),

  // Quality check
  getQCResults: () => ipcRenderer.invoke('get-qc-results'),
  fixContent: (contentId, part) => ipcRenderer.invoke('fix-content', contentId, part),

  // Publishing
  getPendingContent: () => ipcRenderer.invoke('get-pending-content'),
  publishContent: (contentId) => ipcRenderer.invoke('publish-content', contentId),
  deletePending: (contentId) => ipcRenderer.invoke('delete-pending', contentId),

  // Logs
  getLogs: () => ipcRenderer.invoke('get-logs'),

  // Event listeners
  onScrapeProgress: (callback) => {
    ipcRenderer.on('scrape-progress', (event, data) => callback(data));
  },
  onGenerateProgress: (callback) => {
    ipcRenderer.on('generate-progress', (event, data) => callback(data));
  },
  onPublishResult: (callback) => {
    ipcRenderer.on('publish-result', (event, data) => callback(data));
  }
});