import { app, BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'

import { registerDbIpc } from '@/lib/ipc/db'
import { registerExportIpc } from '@/lib/ipc/export'
import { registerBatchIpc } from '@/lib/ipc/batch'
import { registerProfilesIpc } from '@/lib/ipc/profiles'
import { registerSmartIpc } from '@/lib/ipc/smart'
import { registerDbcIpc } from '@/lib/ipc/dbc'
import { registerAutosaveIpc } from '@/lib/ipc/autosave'
import { registerStatsIpc } from '@/lib/ipc/stats'
import { registerBundleIpc } from '@/lib/ipc/bundle'
import { registerMpqIpc } from '@/lib/ipc/mpq'
import { registerMpqImportIpc } from '@/lib/ipc/mpqImport'
import { registerLinterIpc } from '@/lib/ipc/linter'
import { registerAssetsIpc } from '@/lib/ipc/assets'
import { registerBatchSafeIpc } from '@/lib/ipc/batchSafe'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1500,
    height: 950,
    show: false,
    autoHideMenuBar: true,
    title: 'AzerothCore Database Editor',
    backgroundColor: '#0b1220',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.acde.editor')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  registerDbIpc()
  registerExportIpc()
  registerBatchIpc()
  registerProfilesIpc()
  registerSmartIpc()
  registerDbcIpc()
  registerAutosaveIpc()
  registerStatsIpc()
  registerBundleIpc()
  registerMpqIpc()
  registerMpqImportIpc()
  registerLinterIpc()
  registerAssetsIpc()
  registerBatchSafeIpc()

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})