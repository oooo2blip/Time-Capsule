import initSqlJs, { Database, SqlJsStatic } from 'sql.js'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

export enum CapsuleStatus {
  DRAFT = 'draft',
  SEALED = 'sealed',
  UNLOCKED = 'unlocked',
  ARCHIVED = 'archived'
}

export enum MoodTag {
  HAPPY = 'happy',
  SAD = 'sad',
  EXCITED = 'excited',
  ANXIOUS = 'anxious',
  GRATEFUL = 'grateful',
  NORMAL = 'normal'
}

export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  DOCUMENT = 'document'
}

export enum NotificationType {
  SEALED = 'sealed',
  UNLOCKED = 'unlocked',
  REMINDER = 'reminder'
}

export interface Capsule {
  id: string
  title: string
  content: string
  encryptedContent: string | null
  unlockTime: string
  createdAt: string
  status: CapsuleStatus
  mood: MoodTag
  isEncrypted: boolean
  encryptionKey: string | null
  mediaIds: string[]
}

export interface Media {
  id: string
  capsuleId: string
  name: string
  type: MediaType
  path: string
  size: number
  createdAt: string
}

export interface Tag {
  id: string
  name: string
  color: string
  createdAt: string
}

export interface Notification {
  id: string
  capsuleId: string | null
  title: string
  message: string
  type: NotificationType
  isRead: boolean
  createdAt: string
}

export interface BackupInfo {
  id: string
  name: string
  path: string
  createdAt: string
  capsuleCount: number
  size: number
}

let SQL: SqlJsStatic | null = null
let db: Database | null = null
let dbPath: string = ''

async function initSQL(): Promise<SqlJsStatic> {
  if (SQL) return SQL
  const wasmPath = path.join(__dirname, '../../node_modules/sql.js/dist/sql-wasm.wasm')
  SQL = await initSqlJs({ locateFile: () => wasmPath })
  return SQL
}

async function getDatabasePath(): Promise<string> {
  if (dbPath) return dbPath
  const userDataPath = app?.getPath ? app.getPath('userData') : './data'
  const dbDir = path.join(userDataPath, 'time-capsule')
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }
  dbPath = path.join(dbDir, 'capsules.db')
  return dbPath
}

async function loadDatabase(): Promise<Database> {
  if (db) return db
  const sql = await initSQL()
  const dbFilePath = await getDatabasePath()
  
  if (fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath)
    db = new sql.Database(fileBuffer)
  } else {
    db = new sql.Database()
  }
  
  await initTables(db)
  return db
}

async function initTables(database: Database): Promise<void> {
  database.run(`
    CREATE TABLE IF NOT EXISTS capsules (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT,
      encrypted_content TEXT,
      unlock_time TEXT NOT NULL,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      mood TEXT NOT NULL DEFAULT 'normal',
      is_encrypted INTEGER NOT NULL DEFAULT 0,
      encryption_key TEXT,
      media_ids TEXT
    )
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      capsule_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      path TEXT NOT NULL,
      size INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (capsule_id) REFERENCES capsules(id)
    )
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS capsule_tags (
      capsule_id TEXT NOT NULL,
      tag_id TEXT NOT NULL,
      PRIMARY KEY (capsule_id, tag_id),
      FOREIGN KEY (capsule_id) REFERENCES capsules(id),
      FOREIGN KEY (tag_id) REFERENCES tags(id)
    )
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      capsule_id TEXT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )
  `)

  database.run(`
    CREATE TABLE IF NOT EXISTS backups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      created_at TEXT NOT NULL,
      capsule_count INTEGER NOT NULL,
      size INTEGER NOT NULL
    )
  `)

  database.run(`CREATE INDEX IF NOT EXISTS idx_capsules_status ON capsules(status)`)
  database.run(`CREATE INDEX IF NOT EXISTS idx_capsules_unlock_time ON capsules(unlock_time)`)
  database.run(`CREATE INDEX IF NOT EXISTS idx_media_capsule_id ON media(capsule_id)`)
}

async function saveDatabase(): Promise<void> {
  if (!db) return
  const dbFilePath = await getDatabasePath()
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(dbFilePath, buffer)
}

function parseRow(row: unknown[], columns: string[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  columns.forEach((col, index) => {
    obj[col] = row[index]
  })
  return obj
}

export const databaseService = {
  async initialize(): Promise<void> {
    await loadDatabase()
  },

  async close(): Promise<void> {
    if (db) {
      await saveDatabase()
      db.close()
      db = null
    }
  },

  async createCapsule(capsule: Omit<Capsule, 'id' | 'createdAt'>): Promise<Capsule> {
    const database = await loadDatabase()
    const id = require('crypto').randomUUID()
    const now = new Date().toISOString()
    
    const newCapsule: Capsule = {
      ...capsule,
      id,
      createdAt: now
    }

    database.run(
      `INSERT INTO capsules (
        id, title, content, encrypted_content, unlock_time, created_at,
        status, mood, is_encrypted, encryption_key, media_ids
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        newCapsule.title,
        newCapsule.content,
        newCapsule.encryptedContent,
        newCapsule.unlockTime,
        newCapsule.createdAt,
        newCapsule.status,
        newCapsule.mood,
        newCapsule.isEncrypted ? 1 : 0,
        newCapsule.encryptionKey,
        JSON.stringify(newCapsule.mediaIds)
      ]
    )

    await saveDatabase()
    return newCapsule
  },

  async updateCapsule(capsule: Capsule): Promise<Capsule> {
    const database = await loadDatabase()
    
    database.run(
      `UPDATE capsules SET
        title = ?, content = ?, encrypted_content = ?, unlock_time = ?,
        status = ?, mood = ?, is_encrypted = ?, encryption_key = ?, media_ids = ?
      WHERE id = ?`,
      [
        capsule.title,
        capsule.content,
        capsule.encryptedContent,
        capsule.unlockTime,
        capsule.status,
        capsule.mood,
        capsule.isEncrypted ? 1 : 0,
        capsule.encryptionKey,
        JSON.stringify(capsule.mediaIds),
        capsule.id
      ]
    )

    await saveDatabase()
    return capsule
  },

  async getCapsule(id: string): Promise<Capsule | null> {
    const database = await loadDatabase()
    const result = database.exec(
      `SELECT * FROM capsules WHERE id = ?`,
      [id]
    )

    if (result.length === 0 || result[0].values.length === 0) {
      return null
    }

    const row = result[0].values[0]
    const columns = result[0].columns
    
    const obj = parseRow(row, columns)
    const capsule: Capsule = {
      id: obj.id as string,
      title: obj.title as string,
      content: (obj.content as string) || '',
      encryptedContent: (obj.encrypted_content as string) || null,
      unlockTime: obj.unlock_time as string,
      createdAt: obj.created_at as string,
      status: obj.status as CapsuleStatus,
      mood: obj.mood as MoodTag,
      isEncrypted: (obj.is_encrypted as number) === 1,
      encryptionKey: (obj.encryption_key as string) || null,
      mediaIds: JSON.parse((obj.media_ids as string) || '[]')
    }

    return capsule
  },

  async getAllCapsules(): Promise<Capsule[]> {
    const database = await loadDatabase()
    const result = database.exec(`SELECT * FROM capsules ORDER BY created_at DESC`)

    if (result.length === 0) return []

    const capsules: Capsule[] = []
    const columns = result[0].columns

    for (const row of result[0].values) {
      const obj = parseRow(row, columns)
      capsules.push({
        id: obj.id as string,
        title: obj.title as string,
        content: (obj.content as string) || '',
        encryptedContent: (obj.encrypted_content as string) || null,
        unlockTime: obj.unlock_time as string,
        createdAt: obj.created_at as string,
        status: obj.status as CapsuleStatus,
        mood: obj.mood as MoodTag,
        isEncrypted: (obj.is_encrypted as number) === 1,
        encryptionKey: (obj.encryption_key as string) || null,
        mediaIds: JSON.parse((obj.media_ids as string) || '[]')
      })
    }

    return capsules
  },

  async getCapsulesByStatus(status: CapsuleStatus): Promise<Capsule[]> {
    const database = await loadDatabase()
    const result = database.exec(
      `SELECT * FROM capsules WHERE status = ? ORDER BY created_at DESC`,
      [status]
    )

    if (result.length === 0) return []

    const capsules: Capsule[] = []
    const columns = result[0].columns

    for (const row of result[0].values) {
      const obj = parseRow(row, columns)
      capsules.push({
        id: obj.id as string,
        title: obj.title as string,
        content: (obj.content as string) || '',
        encryptedContent: (obj.encrypted_content as string) || null,
        unlockTime: obj.unlock_time as string,
        createdAt: obj.created_at as string,
        status: obj.status as CapsuleStatus,
        mood: obj.mood as MoodTag,
        isEncrypted: (obj.is_encrypted as number) === 1,
        encryptionKey: (obj.encryption_key as string) || null,
        mediaIds: JSON.parse((obj.media_ids as string) || '[]')
      })
    }

    return capsules
  },

  async deleteCapsule(id: string): Promise<void> {
    const database = await loadDatabase()
    database.run(`DELETE FROM capsules WHERE id = ?`, [id])
    database.run(`DELETE FROM media WHERE capsule_id = ?`, [id])
    database.run(`DELETE FROM capsule_tags WHERE capsule_id = ?`, [id])
    await saveDatabase()
  },

  async createMedia(media: Omit<Media, 'id' | 'createdAt'>): Promise<Media> {
    const database = await loadDatabase()
    const id = require('crypto').randomUUID()
    const now = new Date().toISOString()

    const newMedia: Media = {
      ...media,
      id,
      createdAt: now
    }

    database.run(
      `INSERT INTO media (id, capsule_id, name, type, path, size, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, newMedia.capsuleId, newMedia.name, newMedia.type, newMedia.path, newMedia.size, newMedia.createdAt]
    )

    await saveDatabase()
    return newMedia
  },

  async getMediaByCapsuleId(capsuleId: string): Promise<Media[]> {
    const database = await loadDatabase()
    const result = database.exec(
      `SELECT * FROM media WHERE capsule_id = ?`,
      [capsuleId]
    )

    if (result.length === 0) return []

    const mediaList: Media[] = []
    const columns = result[0].columns

    for (const row of result[0].values) {
      const obj = parseRow(row, columns)
      mediaList.push({
        id: obj.id as string,
        capsuleId: obj.capsule_id as string,
        name: obj.name as string,
        type: obj.type as MediaType,
        path: obj.path as string,
        size: obj.size as number,
        createdAt: obj.created_at as string
      })
    }

    return mediaList
  },

  async deleteMedia(id: string): Promise<void> {
    const database = await loadDatabase()
    database.run(`DELETE FROM media WHERE id = ?`, [id])
    await saveDatabase()
  },

  async createTag(tag: Omit<Tag, 'id' | 'createdAt'>): Promise<Tag> {
    const database = await loadDatabase()
    const id = require('crypto').randomUUID()
    const now = new Date().toISOString()

    const newTag: Tag = {
      ...tag,
      id,
      createdAt: now
    }

    database.run(
      `INSERT INTO tags (id, name, color, created_at) VALUES (?, ?, ?, ?)`,
      [id, newTag.name, newTag.color, newTag.createdAt]
    )

    await saveDatabase()
    return newTag
  },

  async getAllTags(): Promise<Tag[]> {
    const database = await loadDatabase()
    const result = database.exec(`SELECT * FROM tags ORDER BY name`)

    if (result.length === 0) return []

    const tags: Tag[] = []
    const columns = result[0].columns

    for (const row of result[0].values) {
      const obj = parseRow(row, columns)
      tags.push({
        id: obj.id as string,
        name: obj.name as string,
        color: obj.color as string,
        createdAt: obj.created_at as string
      })
    }

    return tags
  },

  async addTagToCapsule(capsuleId: string, tagId: string): Promise<void> {
    const database = await loadDatabase()
    database.run(
      `INSERT OR IGNORE INTO capsule_tags (capsule_id, tag_id) VALUES (?, ?)`,
      [capsuleId, tagId]
    )
    await saveDatabase()
  },

  async removeTagFromCapsule(capsuleId: string, tagId: string): Promise<void> {
    const database = await loadDatabase()
    database.run(
      `DELETE FROM capsule_tags WHERE capsule_id = ? AND tag_id = ?`,
      [capsuleId, tagId]
    )
    await saveDatabase()
  },

  async createNotification(notification: Omit<Notification, 'id' | 'createdAt' | 'isRead'>): Promise<Notification> {
    const database = await loadDatabase()
    const id = require('crypto').randomUUID()
    const now = new Date().toISOString()

    const newNotification: Notification = {
      ...notification,
      id,
      createdAt: now,
      isRead: false
    }

    database.run(
      `INSERT INTO notifications (id, capsule_id, title, message, type, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        newNotification.capsuleId,
        newNotification.title,
        newNotification.message,
        newNotification.type,
        newNotification.isRead ? 1 : 0,
        newNotification.createdAt
      ]
    )

    await saveDatabase()
    return newNotification
  },

  async getUnreadNotifications(): Promise<Notification[]> {
    const database = await loadDatabase()
    const result = database.exec(
      `SELECT * FROM notifications WHERE is_read = 0 ORDER BY created_at DESC`
    )

    if (result.length === 0) return []

    const notifications: Notification[] = []
    const columns = result[0].columns

    for (const row of result[0].values) {
      const obj = parseRow(row, columns)
      notifications.push({
        id: obj.id as string,
        capsuleId: (obj.capsule_id as string) || null,
        title: obj.title as string,
        message: obj.message as string,
        type: obj.type as NotificationType,
        isRead: (obj.is_read as number) === 1,
        createdAt: obj.created_at as string
      })
    }

    return notifications
  },

  async markNotificationAsRead(id: string): Promise<void> {
    const database = await loadDatabase()
    database.run(`UPDATE notifications SET is_read = 1 WHERE id = ?`, [id])
    await saveDatabase()
  },

  async createBackup(backup: Omit<BackupInfo, 'id' | 'createdAt'>): Promise<BackupInfo> {
    const database = await loadDatabase()
    const id = require('crypto').randomUUID()
    const now = new Date().toISOString()

    const newBackup: BackupInfo = {
      ...backup,
      id,
      createdAt: now
    }

    database.run(
      `INSERT INTO backups (id, name, path, created_at, capsule_count, size)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, newBackup.name, newBackup.path, newBackup.createdAt, newBackup.capsuleCount, newBackup.size]
    )

    await saveDatabase()
    return newBackup
  },

  async getAllBackups(): Promise<BackupInfo[]> {
    const database = await loadDatabase()
    const result = database.exec(`SELECT * FROM backups ORDER BY created_at DESC`)

    if (result.length === 0) return []

    const backups: BackupInfo[] = []
    const columns = result[0].columns

    for (const row of result[0].values) {
      const obj = parseRow(row, columns)
      backups.push({
        id: obj.id as string,
        name: obj.name as string,
        path: obj.path as string,
        createdAt: obj.created_at as string,
        capsuleCount: obj.capsule_count as number,
        size: obj.size as number
      })
    }

    return backups
  },

  async getDatabasePath(): Promise<string> {
    return getDatabasePath()
  }
}

export default databaseService
