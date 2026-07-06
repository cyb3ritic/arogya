import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { initDb, closeDb } from './db'
import { setupIpc } from './ipc'
import { autoUpdater } from 'electron-updater'

// Turn off hardware-accelerated composite layout overlays for legacy environments
app.disableHardwareAcceleration()

// Disable SSL/Certificate verification on legacy Windows 7 targets where root CAs are outdated
app.commandLine.appendSwitch('ignore-certificate-errors')
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // Set up auto-updater listeners and triggers
  setupAutoUpdater(mainWindow)
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Initialize Database
  initDb()
  
  // Setup IPC Handlers
  setupIpc()

  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  // Close database cleanly
  closeDb()

  if (process.platform !== 'darwin') {
    app.quit()
  }
})

function setupAutoUpdater(mainWindow: BrowserWindow): void {
  // Direct updater configuration
  autoUpdater.autoDownload = true

  // Remove existing listeners in case of reload/hot updates
  autoUpdater.removeAllListeners('checking-for-update')
  autoUpdater.removeAllListeners('update-available')
  autoUpdater.removeAllListeners('update-not-available')
  autoUpdater.removeAllListeners('error')
  autoUpdater.removeAllListeners('download-progress')
  autoUpdater.removeAllListeners('update-downloaded')

  autoUpdater.on('checking-for-update', () => {
    mainWindow.webContents.send('update-status', 'checking')
  })

  autoUpdater.on('update-available', (info) => {
    mainWindow.webContents.send('update-status', 'update-available', info)
  })

  autoUpdater.on('update-not-available', (info) => {
    mainWindow.webContents.send('update-status', 'update-not-available', info)
  })

  autoUpdater.on('error', (err) => {
    mainWindow.webContents.send('update-status', 'error', err.message || String(err))
  })

  autoUpdater.on('download-progress', (progressObj) => {
    mainWindow.webContents.send('update-status', 'download-progress', {
      percent: progressObj.percent,
      bytesPerSecond: progressObj.bytesPerSecond,
      transferred: progressObj.transferred,
      total: progressObj.total
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    mainWindow.webContents.send('update-status', 'downloaded', info)

    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: 'A new version of Arogya Pharmacy is ready to install. Restart now to complete the update?',
      buttons: ['Yes, Restart', 'Later']
    }).then((result) => {
      if (result.response === 0) {
        autoUpdater.quitAndInstall()
      }
    })
  })

  ipcMain.removeAllListeners('check-for-updates')
  ipcMain.on('check-for-updates', () => {
    console.log('[Updater] Checking for updates triggered by user.')
    autoUpdater.checkForUpdates().catch((err) => {
      console.error('[Updater] Failed to check for updates:', err)
      mainWindow.webContents.send('update-status', 'error', err.message || String(err))
    })
  })

  ipcMain.removeAllListeners('quit-and-install')
  ipcMain.on('quit-and-install', () => {
    console.log('[Updater] Quit and install triggered.')
    autoUpdater.quitAndInstall()
  })
}

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
