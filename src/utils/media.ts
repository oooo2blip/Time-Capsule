import { MediaType } from '@/types'

export function getMediaType(fileName: string): MediaType {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg']
  const videoExtensions = ['mp4', 'avi', 'mov', 'wmv', 'mkv', 'webm', 'flv']
  const audioExtensions = ['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a']
  
  if (imageExtensions.includes(ext)) {
    return MediaType.IMAGE
  }
  if (videoExtensions.includes(ext)) {
    return MediaType.VIDEO
  }
  if (audioExtensions.includes(ext)) {
    return MediaType.AUDIO
  }
  
  return MediaType.DOCUMENT
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function getMediaIcon(type: MediaType): string {
  const iconMap: Record<MediaType, string> = {
    [MediaType.IMAGE]: 'Picture',
    [MediaType.VIDEO]: 'VideoCamera',
    [MediaType.AUDIO]: 'Headset',
    [MediaType.DOCUMENT]: 'Document'
  }
  return iconMap[type]
}

export function validateMediaType(file: File, allowedTypes: MediaType[]): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() || ''
  const mediaType = getMediaType(file.name)
  return allowedTypes.includes(mediaType)
}

export function isImage(fileName: string): boolean {
  return getMediaType(fileName) === MediaType.IMAGE
}

export function isVideo(fileName: string): boolean {
  return getMediaType(fileName) === MediaType.VIDEO
}

export function isAudio(fileName: string): boolean {
  return getMediaType(fileName) === MediaType.AUDIO
}

export default {
  getMediaType,
  formatFileSize,
  getMediaIcon,
  validateMediaType,
  isImage,
  isVideo,
  isAudio
}
