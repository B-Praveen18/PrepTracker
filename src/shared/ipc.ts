export const IPC_CHANNELS = {
  APP_GET_INFO: 'app:getInfo',
  APP_OPEN_USER_DATA_FOLDER: 'app:openUserDataFolder',
  APP_OPEN_BACKUPS_FOLDER: 'app:openBackupsFolder',
  DASHBOARD_GET_SUMMARY: 'dashboard:getSummary',
  DASHBOARD_SAVE_CHECKIN: 'dashboard:saveDailyCheckIn',
  SETTINGS_GET_ALL: 'settings:getAll',
  SETTINGS_UPDATE: 'settings:update',
  BACKUP_LIST: 'backup:list',
  BACKUP_CREATE: 'backup:create',
  BACKUP_RESTORE: 'backup:restore',
  BACKUP_EXPORT: 'backup:exportToFile',
  BACKUP_IMPORT: 'backup:importFromFile',
  SUBJECTS_LIST: 'subjects:list',
  SUBJECTS_CREATE: 'subjects:create',
  SUBJECTS_DELETE: 'subjects:delete',
  SUBJECTS_CLEAR_TEST_RECORDS: 'subjects:clearTestRecords',
  SUBJECTS_UPDATE: 'subjects:update',
  TOPICS_LIST: 'topics:list',
  TOPICS_CREATE: 'topics:create',
  TOPICS_UPDATE: 'topics:update',
  TOPICS_DELETE: 'topics:delete',
} as const;

export interface IpcError {
  code: string;
  message: string;
  details?: string;
}

export type IpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: IpcError };

export interface AppInfo {
  appName: string;
  appVersion: string;
  electronVersion: string;
  chromeVersion: string;
  nodeVersion: string;
  platform: string;
  arch: string;
  userDataPath: string;
  databasePath: string;
  backupsDir: string;
  logsDir: string;
  schemaVersion: number;
  offlineMode: true;
  databaseStatus: 'connected' | 'error';
  databaseSizeBytes: number;
}

export interface DailyLogRecord {
  id: number;
  logDate: string;
  studyMinutes: number;
  dsaSolvedCount: number;
  focusScore: number;
  mood: 'focused' | 'steady' | 'tired' | 'energized';
  notes: string;
  updatedAt: string;
}

export interface DailyCheckInInput {
  logDate: string;
  studyMinutes: number;
  dsaSolvedCount: number;
  focusScore: number;
  mood: 'focused' | 'steady' | 'tired' | 'energized';
  notes: string;
}

export interface ModuleTableCounts {
  dailyLogs: number;
  dsaProblems: number;
  subjects: number;
  subjectTopics: number;
  revisionItems: number;
  studySessions: number;
  backups: number;
}

export interface DashboardSummary {
  todayDate: string;
  todayLog: DailyLogRecord | null;
  recentLogs: DailyLogRecord[];
  counts: ModuleTableCounts;
  settings: AppSettings;
  lastBackupAt: string | null;
}

export interface AppSettings {
  profileName: string;
  targetRole: string;
  targetDate: string;
  dailyStudyGoalMinutes: number;
  dailyDsaGoal: number;
  autoBackupEnabled: boolean;
  autoBackupRetention: number;
}

export type UpdateSettingsInput = Partial<AppSettings>;

export type BackupType = 'auto-daily' | 'manual' | 'pre-migration' | 'pre-restore' | 'imported';

export interface BackupEntry {
  fileName: string;
  filePath: string;
  backupType: BackupType;
  sizeBytes: number;
  schemaVersion: number | null;
  createdAt: string;
  existsOnDisk: boolean;
}

export interface BackupResult {
  backup: BackupEntry;
  prunedCount: number;
}

export interface RestoreResult {
  restoredFrom: string;
  safetyBackupPath: string;
  schemaVersion: number;
}

export interface ExportBackupResult {
  canceled: boolean;
  exportedPath: string | null;
}

export interface ImportBackupResult {
  canceled: boolean;
  restore: RestoreResult | null;
}

export interface SubjectRecord {
  id: number;
  name: string;
  category: string;
  description: string;
  confidenceLevel: number;
  isTestRecord: boolean;
  topicCount: number;
  completedTopicCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubjectInput {
  name: string;
  category: string;
  description?: string;
  confidenceLevel?: number;
  isTestRecord?: boolean;
}

export type UpdateSubjectInput = { id: number } & Partial<
  Pick<CreateSubjectInput, 'name' | 'category' | 'description' | 'confidenceLevel'>
>;

export type TopicStatus = 'pending' | 'in_progress' | 'completed';
export type TopicPriority = 'low' | 'medium' | 'high';

export interface TopicRecord {
  id: number;
  subjectId: number;
  title: string;
  status: TopicStatus;
  priority: TopicPriority;
  notes: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTopicInput {
  subjectId: number;
  title: string;
  priority?: TopicPriority;
  notes?: string;
}

export type UpdateTopicInput = { id: number } & Partial<
  Pick<TopicRecord, 'title' | 'status' | 'priority' | 'notes'>
>;

export interface PreptrackApi {
  app: {
    getInfo: () => Promise<IpcResult<AppInfo>>;
    openUserDataFolder: () => Promise<IpcResult<{ opened: boolean }>>;
    openBackupsFolder: () => Promise<IpcResult<{ opened: boolean }>>;
  };
  dashboard: {
    getSummary: () => Promise<IpcResult<DashboardSummary>>;
    saveDailyCheckIn: (input: DailyCheckInInput) => Promise<IpcResult<DailyLogRecord>>;
  };
  subjects: {
    list: () => Promise<IpcResult<SubjectRecord[]>>;
    create: (input: CreateSubjectInput) => Promise<IpcResult<SubjectRecord>>;
    delete: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
    clearTestRecords: () => Promise<IpcResult<{ deletedCount: number }>>;
    update: (input: UpdateSubjectInput) => Promise<IpcResult<SubjectRecord>>;
  };
  topics: {
    list: (subjectId: number) => Promise<IpcResult<TopicRecord[]>>;
    create: (input: CreateTopicInput) => Promise<IpcResult<TopicRecord>>;
    update: (input: UpdateTopicInput) => Promise<IpcResult<TopicRecord>>;
    delete: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
  };
  settings: {
    getAll: () => Promise<IpcResult<AppSettings>>;
    update: (input: UpdateSettingsInput) => Promise<IpcResult<AppSettings>>;
  };
  backup: {
    list: () => Promise<IpcResult<BackupEntry[]>>;
    create: (label?: string) => Promise<IpcResult<BackupResult>>;
    restore: (fileName: string) => Promise<IpcResult<RestoreResult>>;
    exportToFile: () => Promise<IpcResult<ExportBackupResult>>;
    importFromFile: () => Promise<IpcResult<ImportBackupResult>>;
  };
}
