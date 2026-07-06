import { ipcMain, dialog, app } from 'electron'
import { initDb } from './db'
import { exportBackup, importBackup } from './backup'
import * as fs from 'fs'

export function setupIpc(): void {
  // Dynamic database proxy to always retrieve the active, open connection
  const db = {
    prepare: (sql: string) => initDb().prepare(sql),
    transaction: <T extends (...args: any[]) => any>(fn: T) => initDb().transaction(fn),
    exec: (sql: string) => initDb().exec(sql)
  }

  // --- MEDICINES CLIENT API ---

  // Get all medicines with their active batches and total stock
  ipcMain.handle('get-medicines', async () => {
    try {
      const medicines = db.prepare('SELECT * FROM medicines ORDER BY brand_name ASC').all() as any[]
      const getBatches = db.prepare('SELECT * FROM batches WHERE medicine_id = ? ORDER BY expiry_date ASC')
      
      return medicines.map((med) => {
        const batches = getBatches.all(med.id) as any[]
        const totalStock = batches.reduce((sum, b) => sum + b.quantity, 0)
        return {
          ...med,
          batches,
          totalStock
        }
      })
    } catch (error: any) {
      console.error('Error fetching medicines:', error)
      throw new Error(error.message)
    }
  })

  // Add new medicine and optionally its first batch
  ipcMain.handle('add-medicine', async (_, medicineData: any, firstBatch: any) => {
    const insertMed = db.prepare(`
      INSERT INTO medicines (brand_name, generic_name, category, rack_location, supplier_name, supplier_contact, low_stock_threshold)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    const insertBatch = db.prepare(`
      INSERT INTO batches (medicine_id, batch_number, manufacturing_date, expiry_date, quantity, cost_price, selling_price)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    const runTx = db.transaction(() => {
      const result = insertMed.run(
        medicineData.brand_name,
        medicineData.generic_name,
        medicineData.category || 'Tablet',
        medicineData.rack_location || '',
        medicineData.supplier_name || '',
        medicineData.supplier_contact || '',
        parseInt(medicineData.low_stock_threshold, 10) || 20
      )
      const medicineId = result.lastInsertRowid as number

      if (firstBatch && firstBatch.batch_number) {
        insertBatch.run(
          medicineId,
          firstBatch.batch_number,
          firstBatch.manufacturing_date || '',
          firstBatch.expiry_date,
          firstBatch.quantity,
          firstBatch.cost_price, // already in integer (cents/paisa)
          firstBatch.selling_price // already in integer (cents/paisa)
        )

        // Log the initial stock purchase
        db.prepare(`
          INSERT INTO purchase_logs (supplier_name, brand_name, generic_name, batch_number, expiry_date, quantity, cost_price, selling_price)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          medicineData.supplier_name || 'Direct',
          medicineData.brand_name,
          medicineData.generic_name,
          firstBatch.batch_number,
          firstBatch.expiry_date,
          firstBatch.quantity,
          firstBatch.cost_price,
          firstBatch.selling_price
        )
      }
      return medicineId
    })

    try {
      return runTx()
    } catch (error: any) {
      console.error('Error adding medicine:', error)
      throw new Error(error.message)
    }
  })

  // Update medicine details
  ipcMain.handle('update-medicine', async (_, id: number, medicineData: any) => {
    try {
      db.prepare(`
        UPDATE medicines
        SET brand_name = ?, generic_name = ?, category = ?, rack_location = ?, supplier_name = ?, supplier_contact = ?, low_stock_threshold = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        medicineData.brand_name,
        medicineData.generic_name,
        medicineData.category || 'Tablet',
        medicineData.rack_location || '',
        medicineData.supplier_name || '',
        medicineData.supplier_contact || '',
        parseInt(medicineData.low_stock_threshold, 10) || 20,
        id
      )
      return true
    } catch (error: any) {
      console.error('Error updating medicine:', error)
      throw new Error(error.message)
    }
  })

  // Delete medicine (will cascade delete batches)
  ipcMain.handle('delete-medicine', async (_, id: number) => {
    try {
      db.prepare('DELETE FROM medicines WHERE id = ?').run(id)
      return true
    } catch (error: any) {
      console.error('Error deleting medicine:', error)
      throw new Error(error.message)
    }
  })

  // --- BATCHES CLIENT API ---

  // Add batch to an existing medicine
  ipcMain.handle('add-batch', async (_, batchData: any) => {
    const insertBatch = db.prepare(`
      INSERT INTO batches (medicine_id, batch_number, manufacturing_date, expiry_date, quantity, cost_price, selling_price)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    const getMed = db.prepare('SELECT brand_name, generic_name, supplier_name FROM medicines WHERE id = ?')

    const runTx = db.transaction(() => {
      insertBatch.run(
        batchData.medicine_id,
        batchData.batch_number,
        batchData.manufacturing_date || '',
        batchData.expiry_date,
        batchData.quantity,
        batchData.cost_price,
        batchData.selling_price
      )

      // Fetch medicine details for log
      const med = getMed.get(batchData.medicine_id) as any
      if (med) {
        db.prepare(`
          INSERT INTO purchase_logs (supplier_name, brand_name, generic_name, batch_number, expiry_date, quantity, cost_price, selling_price)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          med.supplier_name || 'Direct',
          med.brand_name,
          med.generic_name,
          batchData.batch_number,
          batchData.expiry_date,
          batchData.quantity,
          batchData.cost_price,
          batchData.selling_price
        )
      }
      return true
    })

    try {
      return runTx()
    } catch (error: any) {
      console.error('Error adding batch:', error)
      throw new Error(error.message)
    }
  })

  // Update batch quantities or prices
  ipcMain.handle('update-batch', async (_, id: number, batchData: any) => {
    try {
      db.prepare(`
        UPDATE batches
        SET batch_number = ?, manufacturing_date = ?, expiry_date = ?, quantity = ?, cost_price = ?, selling_price = ?
        WHERE id = ?
      `).run(
        batchData.batch_number,
        batchData.manufacturing_date || '',
        batchData.expiry_date,
        batchData.quantity,
        batchData.cost_price,
        batchData.selling_price,
        id
      )
      return true
    } catch (error: any) {
      console.error('Error updating batch:', error)
      throw new Error(error.message)
    }
  })

  // Delete a batch
  ipcMain.handle('delete-batch', async (_, id: number) => {
    try {
      db.prepare('DELETE FROM batches WHERE id = ?').run(id)
      return true
    } catch (error: any) {
      console.error('Error deleting batch:', error)
      throw new Error(error.message)
    }
  })

  // --- POS / BILLING CLIENT API ---

  // Simulates FIFO splitting before checkout
  ipcMain.handle('simulate-fifo-split', async (_, items: Array<{ medicine_id: number; quantity: number }>) => {
    try {
      const results = items.map((item) => {
        const med = db.prepare('SELECT brand_name, generic_name FROM medicines WHERE id = ?').get(item.medicine_id) as any
        const brandName = med ? med.brand_name : 'Unknown'
        const genericName = med ? med.generic_name : 'Unknown'

        // Fetch all batches for this medicine sorted by expiry date ascending
        const batches = db.prepare(`
          SELECT id, batch_number, expiry_date, quantity, selling_price
          FROM batches
          WHERE medicine_id = ? AND quantity > 0
          ORDER BY expiry_date ASC
        `).all(item.medicine_id) as any[]

        let remaining = item.quantity
        const splits: any[] = []
        let isInsufficient = false

        for (const batch of batches) {
          if (remaining <= 0) break
          const take = Math.min(batch.quantity, remaining)
          splits.push({
            batch_id: batch.id,
            batch_number: batch.batch_number,
            quantity: take,
            selling_price: batch.selling_price,
            expiry_date: batch.expiry_date
          })
          remaining -= take
        }

        if (remaining > 0) {
          isInsufficient = true
        }

        return {
          medicine_id: item.medicine_id,
          brand_name: brandName,
          generic_name: genericName,
          requested_qty: item.quantity,
          splits,
          is_split: splits.length > 1,
          is_insufficient: isInsufficient
        }
      })

      return results
    } catch (error: any) {
      console.error('Error simulating FIFO split:', error)
      throw new Error(error.message)
    }
  })

  // Performs checkout and deducts stock under a secure transaction
  ipcMain.handle('checkout', async (_, saleData: any) => {
    const insertSale = db.prepare(`
      INSERT INTO sales (subtotal, discount_type, discount_value, grand_total, total_profit, patient_name, doctor_name)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    const insertSaleItem = db.prepare(`
      INSERT INTO sale_items (sale_id, medicine_id, batch_id, quantity, selling_price, cost_price)
      VALUES (?, ?, ?, ?, ?, ?)
    `)

    const updateBatchStock = db.prepare(`
      UPDATE batches
      SET quantity = quantity - ?
      WHERE id = ?
    `)

    const getBatches = db.prepare(`
      SELECT id, quantity, cost_price, selling_price
      FROM batches
      WHERE medicine_id = ? AND quantity > 0
      ORDER BY expiry_date ASC
    `)

    const runTx = db.transaction(() => {
      let totalCostOfSale = 0

      // First pass: verify stock and perform deductions
      const processedItems: any[] = []

      for (const item of saleData.items) {
        const availableBatches = getBatches.all(item.medicine_id) as any[]
        let remaining = item.quantity
        const deductions: any[] = []

        for (const batch of availableBatches) {
          if (remaining <= 0) break
          const take = Math.min(batch.quantity, remaining)
          deductions.push({
            batch_id: batch.id,
            take,
            cost_price: batch.cost_price,
            selling_price: batch.selling_price
          })
          remaining -= take
        }

        if (remaining > 0) {
          throw new Error(`Insufficient stock for medicine ID: ${item.medicine_id}`)
        }

        // Deduct from DB and track costs
        for (const deduct of deductions) {
          updateBatchStock.run(deduct.take, deduct.batch_id)
          totalCostOfSale += deduct.cost_price * deduct.take
          processedItems.push({
            medicine_id: item.medicine_id,
            batch_id: deduct.batch_id,
            quantity: deduct.take,
            selling_price: deduct.selling_price,
            cost_price: deduct.cost_price
          })
        }
      }

      // Calculate total profit based on difference between sold price and cost price
      const totalProfit = saleData.grand_total - totalCostOfSale

      // Create the main sale log
      const result = insertSale.run(
        saleData.subtotal,
        saleData.discount_type || 'none',
        saleData.discount_value || 0,
        saleData.grand_total,
        totalProfit,
        saleData.patient_name || null,
        saleData.doctor_name || null
      )
      const saleId = result.lastInsertRowid as number

      // Insert details
      for (const item of processedItems) {
        insertSaleItem.run(
          saleId,
          item.medicine_id,
          item.batch_id,
          item.quantity,
          item.selling_price,
          item.cost_price
        )
      }

      return saleId
    })

    try {
      const saleId = runTx()
      return { success: true, saleId }
    } catch (error: any) {
      console.error('Checkout transaction failed:', error)
      throw new Error(error.message)
    }
  })

  ipcMain.handle('get-dashboard-metrics', async (_, startDateStr: string, endDateStr: string, todayDateStr: string) => {
    try {
      // 1. Total Sales and Transactions count in the period
      const salesTotals = db.prepare(`
        SELECT COALESCE(SUM(grand_total), 0) as total_sales,
               COUNT(*) as total_transactions
        FROM sales
        WHERE DATE(sale_date) BETWEEN ? AND ?
      `).get(startDateStr, endDateStr) as any

      // 2. Low Stock Count (using medicine specific threshold, current state)
      const lowStockData = db.prepare(`
        SELECT COUNT(*) as count FROM (
          SELECT m.id, 
                 COALESCE(SUM(b.quantity), 0) as total_qty, 
                 m.low_stock_threshold as threshold
          FROM medicines m
          LEFT JOIN batches b ON m.id = b.medicine_id
          GROUP BY m.id
          HAVING total_qty < threshold
        )
      `).get() as any

      // 3. Expired Stock Count (current state)
      const expiredData = db.prepare(`
        SELECT COUNT(*) as count
        FROM batches
        WHERE expiry_date < ? AND quantity > 0
      `).get(todayDateStr) as any

      // 4. Sales chart (Daily sales in the selected period)
      const salesHistory = db.prepare(`
        SELECT DATE(sale_date) as date, COALESCE(SUM(grand_total), 0) as amount
        FROM sales
        WHERE DATE(sale_date) BETWEEN ? AND ?
        GROUP BY DATE(sale_date)
        ORDER BY date ASC
      `).all(startDateStr, endDateStr) as any[]

      // 5. Detailed Sales Transactions Table
      const transactions = db.prepare(`
        SELECT s.id, s.sale_date, s.subtotal, s.discount_type, s.discount_value, s.grand_total, s.patient_name, s.doctor_name,
               GROUP_CONCAT(m.brand_name || ' (' || si.quantity || ')', ', ') as items_summary
        FROM sales s
        JOIN sale_items si ON s.id = si.sale_id
        JOIN medicines m ON si.medicine_id = m.id
        WHERE DATE(s.sale_date) BETWEEN ? AND ?
        GROUP BY s.id
        ORDER BY s.sale_date DESC
      `).all(startDateStr, endDateStr) as any[]

      // 6. Alerts Data (current warnings)
      const lowStockAlerts = db.prepare(`
        SELECT m.id, m.brand_name, m.generic_name, m.rack_location,
               COALESCE(SUM(b.quantity), 0) as total_qty,
               m.low_stock_threshold as threshold
        FROM medicines m
        LEFT JOIN batches b ON m.id = b.medicine_id
        GROUP BY m.id
        HAVING total_qty < threshold
        ORDER BY total_qty ASC
        LIMIT 50
      `).all() as any[]

      const expiredAlerts = db.prepare(`
        SELECT b.id as batch_id, b.batch_number, b.expiry_date, b.quantity, m.brand_name, m.generic_name, m.rack_location
        FROM batches b
        JOIN medicines m ON b.medicine_id = m.id
        WHERE b.expiry_date < ? AND b.quantity > 0
        ORDER BY b.expiry_date ASC
        LIMIT 50
      `).all(todayDateStr) as any[]

      // Calculate near expiry boundaries (+30, +60, +90 days)
      const nearExpiryAlerts = db.prepare(`
        SELECT b.id as batch_id, b.batch_number, b.expiry_date, b.quantity, m.brand_name, m.generic_name, m.rack_location,
               (JULIANDAY(b.expiry_date) - JULIANDAY(?)) as days_remaining
        FROM batches b
        JOIN medicines m ON b.medicine_id = m.id
        WHERE b.expiry_date >= ? AND b.expiry_date <= DATE(?, '+90 days') AND b.quantity > 0
        ORDER BY b.expiry_date ASC
        LIMIT 50
      `).all(todayDateStr, todayDateStr, todayDateStr) as any[]

      return {
        metrics: {
          totalSales: salesTotals.total_sales,
          totalTransactions: salesTotals.total_transactions,
          lowStockCount: lowStockData.count,
          expiredCount: expiredData.count
        },
        salesHistory,
        transactions,
        alerts: {
          lowStock: lowStockAlerts,
          expired: expiredAlerts,
          nearExpiry: nearExpiryAlerts
        }
      }
    } catch (error: any) {
      console.error('Error fetching dashboard metrics:', error)
      throw new Error(error.message)
    }
  })

  // --- PURCHASE HISTORY CLIENT API ---

  ipcMain.handle('get-purchase-logs', async () => {
    try {
      return db.prepare('SELECT * FROM purchase_logs ORDER BY purchase_date DESC').all()
    } catch (error: any) {
      console.error('Error fetching purchase logs:', error)
      throw new Error(error.message)
    }
  })

  // --- SYSTEM BACKUP / RESTORE DIALOGS ---

  // Prompts and exports a zip backup
  ipcMain.handle('backup-db-dialog', async (_, password?: string) => {
    const result = await dialog.showSaveDialog({
      title: 'Export Encrypted Backup',
      defaultPath: `arogya_backup_${new Date().toISOString().slice(0, 10)}.zip`,
      filters: [{ name: 'ZIP Archives', extensions: ['zip'] }]
    })

    if (!result.filePath) {
      return { success: false, reason: 'cancelled' }
    }

    try {
      exportBackup(result.filePath, password)
      return { success: true, path: result.filePath }
    } catch (err: any) {
      console.error('Backup failed:', err)
      return { success: false, reason: err.message }
    }
  })

  // Prompts, closes connections, decrypts and restores a database zip
  ipcMain.handle('restore-db-dialog', async (_, password?: string) => {
    const result = await dialog.showOpenDialog({
      title: 'Import Encrypted Backup Archive',
      properties: ['openFile'],
      filters: [{ name: 'ZIP Archives', extensions: ['zip'] }]
    })

    if (!result.filePaths || result.filePaths.length === 0) {
      return { success: false, reason: 'cancelled' }
    }

    const filePath = result.filePaths[0]

    try {
      importBackup(filePath, password)
      return { success: true }
    } catch (err: any) {
      console.error('Restore failed:', err)
      return { success: false, reason: err.message }
    }
  })

  // Selects backup file and detects encryption
  ipcMain.handle('select-backup-file', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Import Backup Archive',
      properties: ['openFile'],
      filters: [{ name: 'ZIP Archives', extensions: ['zip'] }]
    })

    if (!result.filePaths || result.filePaths.length === 0) {
      return { success: false, reason: 'cancelled' }
    }

    const filePath = result.filePaths[0]
    try {
      const fd = fs.openSync(filePath, 'r')
      const buffer = Buffer.alloc(4)
      fs.readSync(fd, buffer, 0, 4, 0)
      fs.closeSync(fd)

      // ZIP magic bytes are 0x50, 0x4B, 0x03, 0x04 (PK\x03\x04)
      const isEncrypted = !(buffer[0] === 0x50 && buffer[1] === 0x4B && buffer[2] === 0x03 && buffer[3] === 0x04)

      return { success: true, filePath, isEncrypted }
    } catch (err: any) {
      console.error('Error reading backup file headers:', err)
      return { success: false, reason: err.message }
    }
  })

  // Restores backup directly
  ipcMain.handle('restore-db', async (_, filePath: string, password?: string) => {
    try {
      importBackup(filePath, password)
      return { success: true }
    } catch (err: any) {
      console.error('Restore failed:', err)
      return { success: false, reason: err.message }
    }
  })

  // --- PHARMACY PROFILE CLIENT API ---

  ipcMain.handle('get-pharmacy-profile', async () => {
    try {
      return db.prepare('SELECT * FROM pharmacy_profile WHERE id = 1').get()
    } catch (error: any) {
      console.error('Error fetching pharmacy profile:', error)
      throw new Error(error.message)
    }
  })

  ipcMain.handle('update-pharmacy-profile', async (_, profileData: any) => {
    try {
      db.prepare(`
        UPDATE pharmacy_profile
        SET pharmacy_name = ?,
            address = ?,
            phone_number = ?,
            pan_number = ?,
            receipt_footer_message = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `).run(
        profileData.pharmacy_name,
        profileData.address,
        profileData.phone_number,
        profileData.pan_number || '',
        profileData.receipt_footer_message || ''
      )
      return true
    } catch (error: any) {
      console.error('Error updating pharmacy profile:', error)
      throw new Error(error.message)
    }
  })

  // Dynamic app version getter
  ipcMain.handle('get-app-version', () => {
    return app.getVersion()
  })
}
