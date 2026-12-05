import { contextBridge, ipcRenderer } from 'electron';
import type {
  CreateSubjectInput,
  CreateTopicInput,
  UpdateSubjectInput,
  UpdateTopicInput,
  DailyCheckInInput,
  PreptrackApi,
  UpdateSettingsInput,
} from '../src/shared/ipc';

const call =
  (channel: string) =>
  (arg?: unknown): Promise<any> =>
    ipcRenderer.invoke(channel, arg);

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
    update: (input: UpdateSubjectInput) => ipcRenderer.invoke('subjects:update', input),
  },
  topics: {
    list: (subjectId: number) => ipcRenderer.invoke('topics:list', subjectId),
    create: (input: CreateTopicInput) => ipcRenderer.invoke('topics:create', input),
    update: (input: UpdateTopicInput) => ipcRenderer.invoke('topics:update', input),
    delete: (id: number) => ipcRenderer.invoke('topics:delete', id),
  },
  dsa: {
    list: call('dsa:list'),
    create: call('dsa:create'),
    update: call('dsa:update'),
    delete: call('dsa:delete'),
  },
  revisions: {
    list: call('revisions:list'),
    complete: call('revisions:complete'),
    reopen: call('revisions:reopen'),
    reschedule: call('revisions:reschedule'),
    setNotes: call('revisions:setNotes'),
    create: call('revisions:create'),
    history: call('revisions:history'),
    delete: call('revisions:delete'),
  },
  daily: {
    getDay: call('daily:getDay'),
    createTask: call('daily:createTask'),
    updateTask: call('daily:updateTask'),
    deleteTask: call('daily:deleteTask'),
    createSession: call('daily:createSession'),
    deleteSession: call('daily:deleteSession'),
  },
  calendar: {
    getMonth: call('calendar:getMonth'),
    getDay: call('calendar:getDay'),
  },
  companies: {
    list: call('companies:list'),
    create: call('companies:create'),
    update: call('companies:update'),
    delete: call('companies:delete'),
    listQuestions: call('companyQuestions:list'),
    addQuestion: call('companyQuestions:create'),
    deleteQuestion: call('companyQuestions:delete'),
  },
  college: {
    list: call('college:list'),
    create: call('college:create'),
    update: call('college:update'),
    delete: call('college:delete'),
  },
  plan: {
    loadStarter: call('plan:loadStarter'),
  },
  analytics: {
    getSummary: call('analytics:getSummary'),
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
