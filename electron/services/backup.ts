import { databaseService, BackupInfo, Capsule, Media } from './database'
import { EncryptionService } from './encryption'
import { ipcMain, dialog, app } from 'electron'
import path from 'path'
import fs from 'fs'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'

interface BackupData {
  version: string
  createdAt: string
  capsules: Capsule[]
  media: Media[]
}

function getBackupDirectory(): string {
  const userDataPath = app?.getPath ? app.getPath('userData') : './data'
  const backupDir = path.join(userDataPath, 'time-capsule', 'backups')
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true })
  }
  return backupDir
}

export const backupService = {
  async createBackup(backupPath?: string): Promise<BackupInfo> {
    const capsules = await databaseService.getAllCapsules()
    const allMedia: Media[] = []

    for (const capsule of capsules) {
      const media = await databaseService.getMediaByCapsuleId(capsule.id)
      allMedia.push(...media)
    }

    const backupData: BackupData = {
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      capsules,
      media: allMedia
    }

    const jsonStr = JSON.stringify(backupData)
    const encryptionKey = EncryptionService.generateKey()
    const encryptedData = EncryptionService.encrypt(jsonStr, encryptionKey)

    const backupName = `time-capsule-backup-${dayjs().format('YYYYMMDDHHmmss')}.tcbackup`
    const finalPath = backupPath || path.join(getBackupDirectory(), backupName)

    const backupWithKey = JSON.stringify({
      data: encryptedData,
      key: encryptionKey
    })

    fs.writeFileSync(finalPath, backupWithKey)

    const stats = fs.statSync(finalPath)
    const backupInfo = await databaseService.createBackup({
      name: backupName,
      path: finalPath,
      capsuleCount: capsules.length,
      size: stats.size
    })

    return backupInfo
  },

  async restoreBackup(backupPath: string): Promise<void> {
    if (!fs.existsSync(backupPath)) {
      throw new Error('Backup file not found')
    }

    const fileContent = fs.readFileSync(backupPath, 'utf-8')
    const backupWrapper = JSON.parse(fileContent)
    
    const decryptedData = EncryptionService.decrypt(backupWrapper.data, backupWrapper.key)
    const backupData: BackupData = JSON.parse(decryptedData)

    for (const capsule of backupData.capsules) {
      const existing = await databaseService.getCapsule(capsule.id)
      if (!existing) {
        await databaseService.createCapsule({
          title: capsule.title,
          content: capsule.content,
          encryptedContent: capsule.encryptedContent,
          unlockTime: capsule.unlockTime,
          status: capsule.status,
          mood: capsule.mood,
          isEncrypted: capsule.isEncrypted,
          encryptionKey: capsule.encryptionKey,
          mediaIds: capsule.mediaIds
        })
      }
    }

    const userDataPath = app?.getPath ? app.getPath('userData') : './data'
    const mediaDir = path.join(userDataPath, 'time-capsule', 'media')
    if (!fs.existsSync(mediaDir)) {
      fs.mkdirSync(mediaDir, { recursive: true })
    }

    for (const media of backupData.media) {
      const existingMedia = await databaseService.getMediaByCapsuleId(media.capsuleId)
      const exists = existingMedia.some(m => m.id === media.id)
      
      if (!exists) {
        const fileName = path.basename(media.path)
        const newPath = path.join(mediaDir, fileName)
        
        if (fs.existsSync(media.path) && !fs.existsSync(newPath)) {
          fs.copyFileSync(media.path, newPath)
        }

        await databaseService.createMedia({
          capsuleId: media.capsuleId,
          name: media.name,
          type: media.type,
          path: fs.existsSync(newPath) ? newPath : media.path,
          size: media.size
        })
      }
    }
  },

  async getAllBackups(): Promise<BackupInfo[]> {
    return databaseService.getAllBackups()
  },

  async deleteBackup(backupId: string): Promise<void> {
    const backups = await databaseService.getAllBackups()
    const backup = backups.find(b => b.id === backupId)
    
    if (backup && fs.existsSync(backup.path)) {
      fs.unlinkSync(backup.path)
    }
  },

  async showExportDialog(): Promise<string | null> {
    const result = await dialog.showSaveDialog({
      title: '导出备份',
      defaultPath: path.join(app?.getPath ? app.getPath('documents') : './', 
        `time-capsule-backup-${dayjs().format('YYYYMMDDHHmmss')}.tcbackup`),
      filters: [
        { name: '时空胶囊备份', extensions: ['tcbackup'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    })

    return result.canceled ? null : result.filePath || null
  },

  async showImportDialog(): Promise<string | null> {
    const result = await dialog.showOpenDialog({
      title: '导入备份',
      properties: ['openFile'],
      filters: [
        { name: '时空胶囊备份', extensions: ['tcbackup'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    })

    return result.canceled || result.filePaths.length === 0 ? null : result.filePaths[0]
  }
}

export function registerBackupIPCHandlers(): void {
  ipcMain.handle('backup:create', async (_event, backupPath?: string) => {
    return backupService.createBackup(backupPath)
  })

  ipcMain.handle('backup:restore', async (_event, backupPath: string) => {
    return backupService.restoreBackup(backupPath)
  })

  ipcMain.handle('backup:getAll', async () => {
    return backupService.getAllBackups()
  })

  ipcMain.handle('backup:delete', async (_event, backupId: string) => {
    return backupService.deleteBackup(backupId)
  })

  ipcMain.handle('backup:showExportDialog', async () => {
    return backupService.showExportDialog()
  })

  ipcMain.handle('backup:showImportDialog', async () => {
    return backupService.showImportDialog()
  })
}

export default backupService
