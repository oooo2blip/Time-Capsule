import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),
  
  showNotification: (title: string, body: string) => 
    ipcRenderer.invoke('show-notification', title, body),
  
  openFileDialog: (options: Electron.OpenDialogOptions) => 
    ipcRenderer.invoke('open-file-dialog', options),
  
  saveFileDialog: (options: Electron.SaveDialogOptions) => 
    ipcRenderer.invoke('save-file-dialog', options),
  
  onMenuAction: (callback: (action: string) => void) => {
    ipcRenderer.on('menu-action', (_event, action) => callback(action))
  },
  
  invoke: (channel: string, ...args: unknown[]) => 
    ipcRenderer.invoke(channel, ...args),
  
  send: (channel: string, ...args: unknown[]) => 
    ipcRenderer.send(channel, ...args),
  
  on: (channel: string, callback: (...args: unknown[]) => void) => {
    ipcRenderer.on(channel, (_event, ...args) => callback(...args))
  },
  
  removeListener: (channel: string, callback: (...args: unknown[]) => void) => {
    ipcRenderer.removeListener(channel, callback)
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

declare global {
  interface Window {
    electronAPI: typeof electronAPI
  }
}
