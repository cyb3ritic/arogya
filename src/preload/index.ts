import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  // Medicines
  getMedicines: () => ipcRenderer.invoke('get-medicines'),
  addMedicine: (medicineData: any, firstBatch: any) => 
    ipcRenderer.invoke('add-medicine', medicineData, firstBatch),
  updateMedicine: (id: number, medicineData: any) => 
    ipcRenderer.invoke('update-medicine', id, medicineData),
  deleteMedicine: (id: number) => 
    ipcRenderer.invoke('delete-medicine', id),

  // Batches
  addBatch: (batchData: any) => 
    ipcRenderer.invoke('add-batch', batchData),
  updateBatch: (id: number, batchData: any) => 
    ipcRenderer.invoke('update-batch', id, batchData),
  deleteBatch: (id: number) => 
    ipcRenderer.invoke('delete-batch', id),

  // POS / Sales
  simulateFifoSplit: (items: Array<{ medicine_id: number; quantity: number }>) => 
    ipcRenderer.invoke('simulate-fifo-split', items),
  checkout: (saleData: any) => 
    ipcRenderer.invoke('checkout', saleData),

  getDashboardMetrics: (startDateStr: string, endDateStr: string, todayDateStr: string) => 
    ipcRenderer.invoke('get-dashboard-metrics', startDateStr, endDateStr, todayDateStr),
  getPurchaseLogs: () => 
    ipcRenderer.invoke('get-purchase-logs'),

  // Backup / Restore
  backupDbDialog: (password?: string) => 
    ipcRenderer.invoke('backup-db-dialog', password),
  restoreDbDialog: (password?: string) => 
    ipcRenderer.invoke('restore-db-dialog', password),
  selectBackupFile: () => 
    ipcRenderer.invoke('select-backup-file'),
  restoreDb: (filePath: string, password?: string) => 
    ipcRenderer.invoke('restore-db', filePath, password),

  // Auto Updater
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  checkForUpdates: () => ipcRenderer.send('check-for-updates'),
  quitAndInstall: () => ipcRenderer.send('quit-and-install'),
  onUpdateStatus: (callback: (status: string, info?: any) => void) => {
    const subscription = (_event: any, status: string, info?: any) => callback(status, info)
    ipcRenderer.on('update-status', subscription)
    return () => {
      ipcRenderer.removeListener('update-status', subscription)
    }
  },

  // Pharmacy Profile
  getPharmacyProfile: () => ipcRenderer.invoke('get-pharmacy-profile'),
  updatePharmacyProfile: (profileData: any) => ipcRenderer.invoke('update-pharmacy-profile', profileData)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
