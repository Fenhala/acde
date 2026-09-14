import { ElectronAPI } from '@electron-toolkit/preload'
import type { AcdeApi } from './index'

declare global {
  interface Window {
    electron: ElectronAPI
    acde: AcdeApi
  }
}