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

export interface CapsuleTag {
  capsuleId: string
  tagId: string
}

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

export interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
}

export interface Notification {
  id: string
  capsuleId: string
  title: string
  message: string
  type: NotificationType
  isRead: boolean
  createdAt: string
}

export enum NotificationType {
  SEALED = 'sealed',
  UNLOCKED = 'unlocked',
  REMINDER = 'reminder'
}

export interface BackupInfo {
  id: string
  name: string
  path: string
  createdAt: string
  capsuleCount: number
  size: number
}
