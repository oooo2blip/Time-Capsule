import dayjs from 'dayjs'
import { databaseService, Capsule, CapsuleStatus, MoodTag, NotificationType, Media, MediaType } from './database'
import { EncryptionService } from './encryption'
import { ipcMain, Notification, app } from 'electron'
import path from 'path'
import fs from 'fs'

let reminderInterval: NodeJS.Timeout | null = null

function getMediaDirectory(): string {
  const userDataPath = app?.getPath ? app.getPath('userData') : './data'
  const mediaDir = path.join(userDataPath, 'time-capsule', 'media')
  if (!fs.existsSync(mediaDir)) {
    fs.mkdirSync(mediaDir, { recursive: true })
  }
  return mediaDir
}

export const capsuleService = {
  async createCapsule(data: {
    title: string
    content: string
    unlockTime: string
    mood: MoodTag
    mediaFiles?: Array<{
      name: string
      type: MediaType
      buffer: Uint8Array
      size: number
    }>
  }): Promise<Capsule> {
    const capsule = await databaseService.createCapsule({
      title: data.title,
      content: data.content,
      encryptedContent: null,
      unlockTime: data.unlockTime,
      status: CapsuleStatus.DRAFT,
      mood: data.mood,
      isEncrypted: false,
      encryptionKey: null,
      mediaIds: []
    })

    if (data.mediaFiles && data.mediaFiles.length > 0) {
      const mediaDir = getMediaDirectory()
      const mediaIds: string[] = []

      for (const file of data.mediaFiles) {
        const ext = file.name.split('.').pop() || ''
        const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${ext}`
        const filePath = path.join(mediaDir, fileName)
        
        fs.writeFileSync(filePath, Buffer.from(file.buffer))

        const media = await databaseService.createMedia({
          capsuleId: capsule.id,
          name: file.name,
          type: file.type,
          path: filePath,
          size: file.size
        })

        mediaIds.push(media.id)
      }

      capsule.mediaIds = mediaIds
      await databaseService.updateCapsule(capsule)
    }

    return capsule
  },

  async sealCapsule(capsuleId: string): Promise<Capsule> {
    const capsule = await databaseService.getCapsule(capsuleId)
    if (!capsule) {
      throw new Error('Capsule not found')
    }

    if (capsule.status !== CapsuleStatus.DRAFT) {
      throw new Error('Only draft capsules can be sealed')
    }

    const encryptionKey = EncryptionService.generateKey()
    const contentToEncrypt = JSON.stringify({
      content: capsule.content,
      encryptedAt: new Date().toISOString()
    })
    const encryptedContent = EncryptionService.encrypt(contentToEncrypt, encryptionKey)

    capsule.encryptedContent = encryptedContent
    capsule.encryptionKey = encryptionKey
    capsule.isEncrypted = true
    capsule.status = CapsuleStatus.SEALED
    capsule.content = ''

    await databaseService.updateCapsule(capsule)

    await databaseService.createNotification({
      capsuleId: capsule.id,
      title: '胶囊已封存',
      message: `「${capsule.title}」已成功封存，将在 ${dayjs(capsule.unlockTime).format('YYYY-MM-DD HH:mm')} 开启`,
      type: NotificationType.SEALED
    })

    return capsule
  },

  async unlockCapsule(capsuleId: string): Promise<Capsule> {
    const capsule = await databaseService.getCapsule(capsuleId)
    if (!capsule) {
      throw new Error('Capsule not found')
    }

    if (dayjs().isBefore(dayjs(capsule.unlockTime))) {
      throw new Error('Capsule is not yet ready to be unlocked')
    }

    if (capsule.status !== CapsuleStatus.SEALED) {
      throw new Error('Only sealed capsules can be unlocked')
    }

    if (!capsule.encryptedContent || !capsule.encryptionKey) {
      throw new Error('Missing encrypted content or key')
    }

    const decrypted = EncryptionService.decrypt(capsule.encryptedContent, capsule.encryptionKey)
    const parsed = JSON.parse(decrypted)

    capsule.content = parsed.content
    capsule.status = CapsuleStatus.UNLOCKED

    await databaseService.updateCapsule(capsule)

    await databaseService.createNotification({
      capsuleId: capsule.id,
      title: '胶囊已解锁',
      message: `「${capsule.title}」已解锁，快去查看你写给未来的信吧！`,
      type: NotificationType.UNLOCKED
    })

    return capsule
  },

  async getCapsule(capsuleId: string): Promise<Capsule | null> {
    return databaseService.getCapsule(capsuleId)
  },

  async getAllCapsules(): Promise<Capsule[]> {
    return databaseService.getAllCapsules()
  },

  async getCapsulesByStatus(status: CapsuleStatus): Promise<Capsule[]> {
    return databaseService.getCapsulesByStatus(status)
  },

  async updateCapsule(capsule: Capsule): Promise<Capsule> {
    if (capsule.status !== CapsuleStatus.DRAFT) {
      throw new Error('Only draft capsules can be updated')
    }
    return databaseService.updateCapsule(capsule)
  },

  async deleteCapsule(capsuleId: string): Promise<void> {
    const mediaList = await databaseService.getMediaByCapsuleId(capsuleId)
    
    for (const media of mediaList) {
      if (fs.existsSync(media.path)) {
        fs.unlinkSync(media.path)
      }
    }

    return databaseService.deleteCapsule(capsuleId)
  },

  async getMediaForCapsule(capsuleId: string): Promise<Media[]> {
    return databaseService.getMediaByCapsuleId(capsuleId)
  },

  async archiveCapsule(capsuleId: string): Promise<Capsule> {
    const capsule = await databaseService.getCapsule(capsuleId)
    if (!capsule) {
      throw new Error('Capsule not found')
    }

    if (capsule.status !== CapsuleStatus.UNLOCKED) {
      throw new Error('Only unlocked capsules can be archived')
    }

    capsule.status = CapsuleStatus.ARCHIVED
    return databaseService.updateCapsule(capsule)
  },

  async checkAndUnlockDueCapsules(): Promise<Capsule[]> {
    const sealedCapsules = await databaseService.getCapsulesByStatus(CapsuleStatus.SEALED)
    const now = dayjs()
    const unlockedCapsules: Capsule[] = []

    for (const capsule of sealedCapsules) {
      if (now.isAfter(dayjs(capsule.unlockTime))) {
        try {
          const unlocked = await this.unlockCapsule(capsule.id)
          unlockedCapsules.push(unlocked)

          if (Notification.isSupported()) {
            const notification = new Notification({
              title: '时空胶囊已解锁',
              body: `「${capsule.title}」已解锁，快去查看！`,
              icon: path.join(__dirname, '../../public/icon.png')
            })
            notification.show()
          }
        } catch (error) {
          console.error(`Failed to unlock capsule ${capsule.id}:`, error)
        }
      }
    }

    return unlockedCapsules
  },

  startReminderCheck(): void {
    if (reminderInterval) {
      clearInterval(reminderInterval)
    }

    this.checkAndUnlockDueCapsules()

    reminderInterval = setInterval(() => {
      this.checkAndUnlockDueCapsules()
    }, 60000)
  },

  stopReminderCheck(): void {
    if (reminderInterval) {
      clearInterval(reminderInterval)
      reminderInterval = null
    }
  }
}

export function registerCapsuleIPCHandlers(): void {
  ipcMain.handle('capsule:create', async (_event, data) => {
    return capsuleService.createCapsule(data)
  })

  ipcMain.handle('capsule:seal', async (_event, capsuleId: string) => {
    return capsuleService.sealCapsule(capsuleId)
  })

  ipcMain.handle('capsule:unlock', async (_event, capsuleId: string) => {
    return capsuleService.unlockCapsule(capsuleId)
  })

  ipcMain.handle('capsule:get', async (_event, capsuleId: string) => {
    return capsuleService.getCapsule(capsuleId)
  })

  ipcMain.handle('capsule:getAll', async () => {
    return capsuleService.getAllCapsules()
  })

  ipcMain.handle('capsule:getByStatus', async (_event, status: CapsuleStatus) => {
    return capsuleService.getCapsulesByStatus(status)
  })

  ipcMain.handle('capsule:update', async (_event, capsule) => {
    return capsuleService.updateCapsule(capsule)
  })

  ipcMain.handle('capsule:delete', async (_event, capsuleId: string) => {
    return capsuleService.deleteCapsule(capsuleId)
  })

  ipcMain.handle('capsule:archive', async (_event, capsuleId: string) => {
    return capsuleService.archiveCapsule(capsuleId)
  })

  ipcMain.handle('capsule:getMedia', async (_event, capsuleId: string) => {
    return capsuleService.getMediaForCapsule(capsuleId)
  })

  ipcMain.handle('capsule:checkDue', async () => {
    return capsuleService.checkAndUnlockDueCapsules()
  })
}

export default capsuleService
