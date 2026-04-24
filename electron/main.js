const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const log = require('electron-log');
const http = require('http');

// Configure logging
log.transports.file.level = 'info';
log.transports.file.resolvePathFn = () => path.join(app.getPath('userData'), 'logs', 'main.log');

let mainWindow = null;

// API 服务地址
const API_BASE = 'http://localhost:18070';

// 发送 HTTP 请求
function apiRequest(endpoint, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, API_BASE);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: { 'Content-Type': 'application/json' }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({ data });
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(60000, () => reject(new Error('Timeout')));

    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    show: false,
    title: 'XHS自动发布工具'
  });

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    log.info('Window is ready to show');
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  createMenu();
}

function createMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        { label: '刷新', accelerator: 'CmdOrCtrl+R', click: () => mainWindow.reload() },
        { type: 'separator' },
        { label: '退出', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
      ]
    },
    {
      label: '视图',
      submenu: [
        { label: '全屏', accelerator: 'F11', click: () => mainWindow.setFullScreen(!mainWindow.isFullScreen()) },
        { type: 'separator' },
        { label: '开发者工具', accelerator: 'F12', click: () => mainWindow.webContents.toggleDevTools() }
      ]
    },
    {
      label: '帮助',
      submenu: [
        { label: '关于', click: () => {
          const { dialog } = require('electron');
          dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: '关于',
            message: 'XHS自动发布工具 v1.0.0',
            detail: '小红书内容自动抓取、生成、发布工具'
          });
        }}
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// IPC handlers - 接通 API 服务
ipcMain.handle('get-system-stats', async () => {
  try {
    const stats = await apiRequest('/api/stats');
    return {
      success: true,
      data: {
        todayScrape: stats.todayScrape || 0,
        todayClean: stats.todayClean || 0,
        todayStored: stats.todayStored || stats.today入库 || 0,
        todayGenerate: stats.todayGenerate || 0,
        pendingPublish: stats.pendingPublish || 0,
        publishedToday: stats.publishedToday || 0,
        modules: {
          scrape: 'idle',
          clean: 'idle',
          generate: 'idle',
          qc: 'idle',
          publish: 'idle'
        }
      }
    };
  } catch (e) {
    log.error('Stats error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('start-scrape', async (event, keyword) => {
  log.info(`Starting scrape for keyword: ${keyword}`);
  try {
    const result = await apiRequest('/api/scrape', 'POST', { keyword, limit: 20 });
    return { success: true, data: result };
  } catch (e) {
    log.error('Scrape error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('stop-scrape', async () => {
  log.info('Stopping scrape');
  return { success: true, data: { message: '已停止' } };
});

ipcMain.handle('get-scrape-results', async () => {
  try {
    const results = await apiRequest('/api/scrape/results');
    return { success: true, data: results };
  } catch (e) {
    log.error('Get scrape results error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-materials', async (event, filters) => {
  try {
    const params = new URLSearchParams(filters || {}).toString();
    const materials = await apiRequest(`/api/materials?${params}`);
    return { success: true, data: materials };
  } catch (e) {
    log.error('Get materials error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-material-detail', async (event, id) => {
  try {
    const detail = await apiRequest(`/api/materials/${id}`);
    return { success: true, data: detail };
  } catch (e) {
    log.error('Get material detail error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('generate-content', async (event, options) => {
  log.info('Generating content:', options);
  try {
    const result = await apiRequest('/api/generate', 'POST', options);
    return { success: true, data: result };
  } catch (e) {
    log.error('Generate content error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-generated-content', async () => {
  try {
    const contents = await apiRequest('/api/generate/results');
    return { success: true, data: contents };
  } catch (e) {
    log.error('Get generated content error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('save-content', async (event, content) => {
  try {
    const result = await apiRequest('/api/generate/save', 'POST', content);
    return { success: true, data: result };
  } catch (e) {
    log.error('Save content error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('delete-content', async (event, id) => {
  try {
    await apiRequest(`/api/generate/${id}`, 'DELETE');
    return { success: true, data: { id } };
  } catch (e) {
    log.error('Delete content error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-qc-results', async () => {
  try {
    const results = await apiRequest('/api/qc/results');
    return { success: true, data: results };
  } catch (e) {
    log.error('Get QC results error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('fix-content', async (event, contentId, part) => {
  try {
    log.info(`Fixing content ${contentId}, part: ${part}`);
    const result = await apiRequest('/api/qc/fix', 'POST', { contentId, part });
    return { success: true, data: result };
  } catch (e) {
    log.error('Fix content error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-pending-content', async () => {
  try {
    const pending = await apiRequest('/api/pending');
    return { success: true, data: pending };
  } catch (e) {
    log.error('Get pending content error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('publish-content', async (event, contentId) => {
  log.info(`Publishing content: ${contentId}`);
  try {
    const result = await apiRequest('/api/publish', 'POST', { contentId });
    return { success: true, data: result };
  } catch (e) {
    log.error('Publish content error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('delete-pending', async (event, contentId) => {
  try {
    await apiRequest(`/api/pending/${contentId}`, 'DELETE');
    return { success: true, data: { id: contentId } };
  } catch (e) {
    log.error('Delete pending error:', e);
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-logs', async () => {
  try {
    const logs = await apiRequest('/api/logs');
    return { success: true, data: logs };
  } catch (e) {
    log.error('Get logs error:', e);
    return { success: false, error: e.message };
  }
});

app.whenReady().then(() => {
  log.info('App is ready');
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

process.on('uncaughtException', (error) => log.error('Uncaught exception:', error));
process.on('unhandledRejection', (reason) => log.error('Unhandled rejection:', reason));