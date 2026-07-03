import AdmZip from 'adm-zip'
import * as fs from 'fs'
import * as crypto from 'crypto'
import { getDbPath, closeDb, initDb } from './db'

/**
 * Exports the SQLite database file into a timestamped, optionally AES-256 encrypted file.
 */
export function exportBackup(destinationPath: string, password?: string): void {
  const dbPath = getDbPath()
  if (!fs.existsSync(dbPath)) {
    throw new Error('Database file does not exist yet.')
  }

  // Read raw DB file contents
  const dbBytes = fs.readFileSync(dbPath)

  // Package into a ZIP file in memory
  const zip = new AdmZip()
  zip.addFile('pharmacy.db', dbBytes)
  const zipBuffer = zip.toBuffer()

  if (password && password.trim() !== '') {
    // Generate salt and IV
    const salt = crypto.randomBytes(16)
    const iv = crypto.randomBytes(16)

    // Derive 32-byte key using scrypt
    const key = crypto.scryptSync(password, salt, 32)

    // Encrypt
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
    const encrypted = Buffer.concat([cipher.update(zipBuffer), cipher.final()])

    // Save final output: [SALT (16B)] + [IV (16B)] + [ENCRYPTED PAYLOAD]
    const finalBuffer = Buffer.concat([salt, iv, encrypted])
    fs.writeFileSync(destinationPath, finalBuffer)
  } else {
    // Save plain ZIP
    fs.writeFileSync(destinationPath, zipBuffer)
  }
}

/**
 * Decrypts and restores the SQLite database file from a ZIP file, closing and reopening connection.
 */
export function importBackup(sourcePath: string, password?: string): void {
  const fileBuffer = fs.readFileSync(sourcePath)
  let zipBuffer: Buffer

  if (password && password.trim() !== '') {
    if (fileBuffer.length < 32) {
      throw new Error('Invalid backup file (too small to contain encryption headers).')
    }

    const salt = fileBuffer.subarray(0, 16)
    const iv = fileBuffer.subarray(16, 32)
    const encryptedData = fileBuffer.subarray(32)

    // Derive the same key
    const key = crypto.scryptSync(password, salt, 32)

    try {
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv)
      zipBuffer = Buffer.concat([decipher.update(encryptedData), decipher.final()])
    } catch (err) {
      throw new Error('Incorrect decryption password or corrupted backup file.')
    }
  } else {
    zipBuffer = fileBuffer
  }

  // Parse ZIP in memory
  let zip: AdmZip
  try {
    zip = new AdmZip(zipBuffer)
  } catch (err) {
    throw new Error('Failed to parse ZIP archive. Make sure the file is decrypted correctly.')
  }

  const dbEntry = zip.getEntry('pharmacy.db')
  if (!dbEntry) {
    throw new Error('Invalid backup: pharmacy.db file not found inside the ZIP.')
  }

  const dbData = zip.readFile(dbEntry)
  if (!dbData) {
    throw new Error('Failed to read database file from ZIP.')
  }

  // CRITICAL: Close active SQLite connection
  closeDb()

  try {
    // Overwrite SQLite database file
    const dbPath = getDbPath()
    fs.writeFileSync(dbPath, dbData)
  } finally {
    // Re-initialize database connection
    initDb()
  }
}
