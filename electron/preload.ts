import { contextBridge, ipcRenderer } from 'electron';
import type {
  CreateSubjectInput,
  DailyCheckInInput,
  PreptrackApi,
  UpdateSettingsInput,
} from '../src/shared/ipc';

const api: PreptrackApi = {
  app: {
    getInfo: () => ipcRenderer.invoke('app:getInfo'),
    openUserDataFolder: () => ipcRenderer.invoke('app:openUserDataFolder'),
    openBackupsFolder: () => ipcRenderer.invoke('app:openBackupsFolder'),
  },
  dashboard: {
    getSummary: () => ipcRenderer.invoke('dashboard:getSummary'),
    saveDailyCheckIn: (input: DailyCheckInInput) =>
      ipcRenderer.invoke('dashboard:saveDailyCheckIn', input),
  },
  subjects: {
    list: () => ipcRenderer.invoke('subjects:list'),
    create: (input: CreateSubjectInput) => ipcRenderer.invoke('subjects:create', input),
    delete: (id: number) => ipcRenderer.invoke('subjects:delete', id),
    clearTestRecords: () => ipcRenderer.invoke('subjects:clearTestRecords'),
  },
  settings: {
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    update: (input: UpdateSettingsInput) => ipcRenderer.invoke('settings:update', input),
  },
  backup: {
    list: () => ipcRenderer.invoke('backup:list'),
    create: (label?: string) => ipcRenderer.invoke('backup:create', label),
    restore: (fileName: string) => ipcRenderer.invoke('backup:restore', fileName),
    exportToFile: () => ipcRenderer.invoke('backup:exportToFile'),
    importFromFile: () => ipcRenderer.invoke('backup:importFromFile'),
  },
};

contextBridge.exposeInMainWorld('preptrack', api);
