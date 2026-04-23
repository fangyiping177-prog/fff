const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const log = require('electron-log');

// Configure logging
log.transports.file.level = 'info';
log.transports.file.resolvePathFn = () => path.join(app.getPath('userData'), 'logs', 'main.log');

let mainWindow = null;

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

  // Load the app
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

  // Create menu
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

// IPC handlers - will be implemented with actual module integrations
ipcMain.handle('get-system-stats', async () => {
  // TODO: Integrate with existing modules
  return {
    todayScrape: 0,
    todayClean: 0,
    today入库: 0,
    todayGenerate: 0,
    pendingPublish: 0,
    publishedToday: 0,
    modules: {
      scrape: 'idle',
      clean: 'idle',
      generate: 'idle',
      qc: 'idle',
      publish: 'idle'
    }
  };
});

ipcMain.handle('start-scrape', async (event, keyword) => {
  log.info(`Starting scrape for keyword: ${keyword}`);
  // TODO: Call existing scraper module
  return { success: true, message: '抓取任务已启动' };
});

ipcMain.handle('stop-scrape', async () => {
  log.info('Stopping scrape');
  // TODO: Stop scraper
  return { success: true };
});

ipcMain.handle('get-materials', async (event, filters) => {
  // TODO: Query from database
  return [];
});

ipcMain.handle('generate-content', async (event, options) => {
  log.info('Generating content:', options);
  // TODO: Call generator module
  return { success: true };
});

ipcMain.handle('get-pending-content', async () => {
  // TODO: Query pending content
  return [];
});

ipcMain.handle('publish-content', async (event, contentId) => {
  log.info(`Publishing content: ${contentId}`);
  // TODO: Call publisher module
  return { success: true };
});

// App lifecycle
app.whenReady().then(() => {
  log.info('App is ready');
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Global error handler
process.on('uncaughtException', (error) => {
  log.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  log.error('Unhandled rejection:', reason);
});