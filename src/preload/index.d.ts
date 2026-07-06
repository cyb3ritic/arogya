import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getMedicines: () => Promise<any[]>
      addMedicine: (medicineData: any, firstBatch: any) => Promise<number>
      updateMedicine: (id: number, medicineData: any) => Promise<boolean>
      deleteMedicine: (id: number) => Promise<boolean>
      addBatch: (batchData: any) => Promise<boolean>
      updateBatch: (id: number, batchData: any) => Promise<boolean>
      deleteBatch: (id: number) => Promise<boolean>
      simulateFifoSplit: (items: Array<{ medicine_id: number; quantity: number }>) => Promise<any[]>
      checkout: (saleData: any) => Promise<{ success: boolean; saleId: number }>
      getDashboardMetrics: (startDateStr: string, endDateStr: string, todayDateStr: string) => Promise<any>
      getPurchaseLogs: () => Promise<any[]>
      backupDbDialog: (password?: string) => Promise<{ success: boolean; path?: string; reason?: string }>
      restoreDbDialog: (password?: string) => Promise<{ success: boolean; reason?: string }>
      selectBackupFile: () => Promise<{ success: boolean; filePath?: string; isEncrypted?: boolean; reason?: string }>
      restoreDb: (filePath: string, password?: string) => Promise<{ success: boolean; reason?: string }>
      checkForUpdates: () => void
      getAppVersion: () => Promise<string>
      quitAndInstall: () => void
      onUpdateStatus: (callback: (status: string, info?: any) => void) => () => void
      getPharmacyProfile: () => Promise<any>
      updatePharmacyProfile: (profileData: any) => Promise<boolean>
    }
  }
}
