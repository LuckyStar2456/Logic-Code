export interface ElectronAPI {
  selectFolder: () => Promise<string | null>
  getAppPath: () => Promise<string>
  showError: (title: string, message: string) => Promise<void>
}

export interface Window {
  electron?: ElectronAPI
}

declare global {
  interface Window {
    electron?: ElectronAPI
  }
}
