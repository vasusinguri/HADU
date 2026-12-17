const { app, BrowserWindow, Menu, ipcMain, protocol, net, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { createDesktopStorage } = require('./desktopStorage.cjs');

// Privileged standard scheme lets PDF.js module workers, fetch(cmaps), and IndexedDB work natively offline
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const singleInstanceLock = app.requestSingleInstanceLock();
if (!singleInstanceLock) {
  app.quit();
}

let mainWindow = null;

function resolveAppIconPath() {
  const distIcon = path.join(__dirname, '..', 'dist', 'icon.ico');
  if (fs.existsSync(distIcon)) return distIcon;
  return path.join(__dirname, '..', 'public', 'icon.ico');
}

function registerAppProtocol() {
  const distDir = path.resolve(__dirname, '..', 'dist');
  const distPrefix = distDir.endsWith(path.sep) ? distDir : distDir + path.sep;

  protocol.handle('app', (request) => {
    const reqUrl = new URL(request.url);
    let relPath = decodeURIComponent(reqUrl.pathname || '/');
    if (relPath === '/' || relPath === '') {
      relPath = '/index.html';
    }

    const normalized = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
    let resolvedFile = path.resolve(distDir, normalized);

    if (!resolvedFile.startsWith(distPrefix) && resolvedFile !== distDir) {
      resolvedFile = path.join(distDir, 'index.html');
    }

    return net.fetch(pathToFileURL(resolvedFile).toString());
  });
}

function registerStorageIpc(storage) {
  const methods = [
    'getAllBooks',
    'getBook',
    'saveBook',
    'getBookFileData',
    'deleteBook',
    'updateBookProgress',
    'updateBookZoom',
    'addReadingTime',
    'toggleFavorite',
    'updateBookShelf',
    'updateBookMetadata',
    'getBookmarksForBook',
    'addBookmark',
    'deleteBookmark',
    'getHighlightsForBook',
    'addHighlight',
    'deleteHighlight',
    'getStoredSettings',
    'saveStoredSettings',
    'exportLibraryMetadata',
  ];

  for (const name of methods) {
    ipcMain.handle(`hadu-storage:${name}`, async (_event, ...args) => {
      return await storage[name](...args);
    });
  }
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 420,
    minHeight: 560,
    title: 'HADU',
    icon: resolveAppIconPath(),
    backgroundColor: '#0A0A0C',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
    },
  });

  Menu.setApplicationMenu(null);

  win.once('ready-to-show', () => {
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.HADU_DEV_URL;
  if (!app.isPackaged && devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadURL('app://hadu/index.html');
  }

  mainWindow = win;
  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.hadu.reader');
  const storage = createDesktopStorage(app.getPath('userData'));
  registerStorageIpc(storage);
  registerAppProtocol();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
