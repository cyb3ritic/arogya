import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'

let db: Database.Database | null = null

export function getDbPath(): string {
  const userDataPath = app.getPath('userData')
  if (!existsSync(userDataPath)) {
    mkdirSync(userDataPath, { recursive: true })
  }
  return join(userDataPath, 'pharmacy.db')
}

export function initDb(): Database.Database {
  if (db && db.open) {
    return db
  }

  const dbPath = getDbPath()
  console.log(`[Database] Connecting to SQLite at: ${dbPath}`)
  db = new Database(dbPath)
  db.pragma('foreign_keys = ON')

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS medicines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand_name TEXT NOT NULL,
      generic_name TEXT NOT NULL,
      category TEXT DEFAULT 'Tablet',
      rack_location TEXT,
      supplier_name TEXT,
      supplier_contact TEXT,
      low_stock_threshold INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      medicine_id INTEGER NOT NULL,
      batch_number TEXT NOT NULL,
      manufacturing_date TEXT,
      expiry_date TEXT NOT NULL, -- YYYY-MM-DD
      quantity INTEGER NOT NULL CHECK (quantity >= 0),
      cost_price INTEGER NOT NULL CHECK (cost_price >= 0),
      selling_price INTEGER NOT NULL CHECK (selling_price >= 0), -- MRP
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      subtotal INTEGER NOT NULL,
      discount_type TEXT CHECK (discount_type IN ('flat', 'percent', 'none')),
      discount_value INTEGER DEFAULT 0,
      grand_total INTEGER NOT NULL,
      total_profit INTEGER NOT NULL,
      patient_name TEXT,
      doctor_name TEXT
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      medicine_id INTEGER NOT NULL,
      batch_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      selling_price INTEGER NOT NULL, -- MRP at sale time
      cost_price INTEGER NOT NULL CHECK (cost_price >= 0),
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY (medicine_id) REFERENCES medicines(id),
      FOREIGN KEY (batch_id) REFERENCES batches(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      supplier_name TEXT NOT NULL,
      brand_name TEXT NOT NULL,
      generic_name TEXT,
      batch_number TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      cost_price INTEGER NOT NULL,
      selling_price INTEGER NOT NULL
    );

    -- Create indexes
    CREATE INDEX IF NOT EXISTS idx_medicines_brand ON medicines(brand_name);
    CREATE INDEX IF NOT EXISTS idx_medicines_generic ON medicines(generic_name);
    CREATE INDEX IF NOT EXISTS idx_batches_expiry ON batches(expiry_date);
    CREATE INDEX IF NOT EXISTS idx_batches_number ON batches(batch_number);
    CREATE INDEX IF NOT EXISTS idx_batches_medicine ON batches(medicine_id);
  `)

  // Migration: verify if category column exists in medicines
  try {
    const pragma = db.pragma('table_info(medicines)') as any[]
    const hasCategory = pragma.some((col) => col.name === 'category')
    if (!hasCategory) {
      db.exec("ALTER TABLE medicines ADD COLUMN category TEXT DEFAULT 'Tablet'")
      console.log("[Database] Migrated medicines table: added category column.")
    }
  } catch (err) {
    console.error("[Database] Migration check failed:", err)
  }

  // Migration: enforce low_stock_threshold value presence (convert NULL values to default 20)
  try {
    db.exec("UPDATE medicines SET low_stock_threshold = 20 WHERE low_stock_threshold IS NULL")
    console.log("[Database] Migration completed: updated nullable low_stock_thresholds to default.")
  } catch (err) {
    console.error("[Database] Low stock migration failed:", err)
  }

  // Schema & Seeding: Pharmacy Profile Configurations
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS pharmacy_profile (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pharmacy_name TEXT NOT NULL DEFAULT 'My Pharmacy',
        address TEXT NOT NULL DEFAULT '',
        phone_number TEXT NOT NULL DEFAULT '',
        pan_number TEXT DEFAULT '',
        receipt_footer_message TEXT DEFAULT 'Thank you for your visit!',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `)
    
    const profileCount = db.prepare('SELECT COUNT(*) as count FROM pharmacy_profile').get() as any
    if (profileCount.count === 0) {
      db.prepare(`
        INSERT INTO pharmacy_profile (id, pharmacy_name, address, phone_number, pan_number, receipt_footer_message)
        VALUES (1, 'Arogya Local Pharmacy', 'Chabahil, Kathmandu', '01-445566', '', 'Thank you for choosing Arogya! Get well soon.')
      `).run()
      console.log("[Database] Seeded default pharmacy profile settings.")
    }
  } catch (err) {
    console.error("[Database] Failed to initialize pharmacy profile table:", err)
  }

  return db
}

export function closeDb(): void {
  if (db) {
    console.log('[Database] Closing SQLite database connection...')
    try {
      db.close()
      console.log('[Database] SQLite database connection closed cleanly.')
    } catch (err) {
      console.error('[Database] Error closing SQLite connection:', err)
    } finally {
      db = null
    }
  }
}
