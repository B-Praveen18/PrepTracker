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
  DSA_LIST: 'dsa:list',
  DSA_CREATE: 'dsa:create',
  DSA_UPDATE: 'dsa:update',
  DSA_DELETE: 'dsa:delete',
  REV_LIST: 'revisions:list',
  REV_COMPLETE: 'revisions:complete',
  REV_REOPEN: 'revisions:reopen',
  REV_RESCHEDULE: 'revisions:reschedule',
  REV_NOTES: 'revisions:setNotes',
  REV_CREATE: 'revisions:create',
  REV_HISTORY: 'revisions:history',
  REV_DELETE: 'revisions:delete',
  DAILY_GET_DAY: 'daily:getDay',
  DAILY_TASK_CREATE: 'daily:createTask',
  DAILY_TASK_UPDATE: 'daily:updateTask',
  DAILY_TASK_DELETE: 'daily:deleteTask',
  DAILY_SESSION_CREATE: 'daily:createSession',
  DAILY_SESSION_DELETE: 'daily:deleteSession',
  CAL_MONTH: 'calendar:getMonth',
  CAL_DAY: 'calendar:getDay',
  ANALYTICS_SUMMARY: 'analytics:getSummary',
  PLAN_LOAD_STARTER: 'plan:loadStarter',
  COMPANIES_LIST: 'companies:list',
  COMPANIES_CREATE: 'companies:create',
  COMPANIES_UPDATE: 'companies:update',
  COMPANIES_DELETE: 'companies:delete',
  COMPANY_QUESTIONS_LIST: 'companyQuestions:list',
  COMPANY_QUESTIONS_CREATE: 'companyQuestions:create',
  COMPANY_QUESTIONS_DELETE: 'companyQuestions:delete',
  COLLEGE_LIST: 'college:list',
  COLLEGE_CREATE: 'college:create',
  COLLEGE_UPDATE: 'college:update',
  COLLEGE_DELETE: 'college:delete',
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
  /** Browser build only: whether the browser agreed to keep this site's data when space runs low. */
  storagePersisted?: boolean;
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
  /** Start date and length of the last starter plan the user loaded ('' / 0 when none). */
  planStartDate: string;
  planDays: number;
  /** Which language's fundamentals the study plan schedules. */
  interviewLanguage: 'java' | 'cpp';
  /** Version of the built-in content last loaded into this database (internal). */
  contentVersion: number;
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

// ---------- DSA Practice ----------
export type DsaDifficulty = 'Easy' | 'Medium' | 'Hard';
export type DsaStatus = 'todo' | 'attempted' | 'solved' | 'revisit';

export interface DsaProblemRecord {
  id: number;
  title: string;
  platform: string;
  topic: string;
  pattern: string;
  difficulty: DsaDifficulty;
  status: DsaStatus;
  referenceLink: string;
  notes: string;
  solvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DsaFilter {
  search?: string;
  topic?: string;
  difficulty?: DsaDifficulty;
  status?: DsaStatus;
}

export interface DsaListResult {
  problems: DsaProblemRecord[];
  topics: string[];
  stats: {
    total: number; solved: number; attempted: number; todo: number; revisit: number;
    easy: number; medium: number; hard: number;
    easySolved: number; mediumSolved: number; hardSolved: number;
  };
  /** Every topic with how many problems it has and how many are solved (unfiltered). */
  topicStats: Array<{ topic: string; total: number; solved: number }>;
}

export interface CreateDsaInput {
  title: string;
  topic: string;
  difficulty: DsaDifficulty;
  platform?: string;
  pattern?: string;
  status?: DsaStatus;
  referenceLink?: string;
  notes?: string;
}

export type UpdateDsaInput = { id: number } & Partial<CreateDsaInput>;

// ---------- Revisions ----------
export type RevisionState = 'completed' | 'overdue' | 'due' | 'upcoming';

export interface RevisionItem {
  id: number;
  sourceType: 'dsa' | 'topic' | 'custom';
  topicId: number | null;
  dsaProblemId: number | null;
  title: string;
  subjectName: string;
  groupLabel: string;
  difficulty: string;
  originalDate: string;
  revisionNumber: number;
  intervalDays: number;
  dueDate: string;
  status: 'pending' | 'completed';
  completedDate: string | null;
  notes: string;
  state: RevisionState;
  daysOverdue: number;
}

export interface RevisionFilter {
  subject?: string;
  topic?: string;
  difficulty?: string;
  state?: RevisionState;
  dueFrom?: string;
  dueTo?: string;
  search?: string;
}

export interface RevisionStats {
  totalSources: number;
  dueToday: number;
  overdue: number;
  upcoming: number;
  completed: number;
  total: number;
  completionPct: number;
}

export interface RevisionListResult {
  today: string;
  items: RevisionItem[];
  stats: RevisionStats;
  subjects: string[];
  topics: string[];
}

export interface CreateRevisionInput {
  title: string;
  dueDate: string;
  subjectName?: string;
  topicId?: number;
  dsaProblemId?: number;
  notes?: string;
}

export interface RevisionEvent {
  id: number;
  event: string;
  eventDate: string;
  detail: string;
}

// ---------- Daily Tracker ----------
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';

export interface DailyTaskRecord {
  id: number;
  taskDate: string;
  title: string;
  module: string;
  priority: TopicPriority;
  status: TaskStatus;
  estimatedMinutes: number;
  subjectId: number | null;
  topicId: number | null;
  dsaProblemId: number | null;
  notes: string;
  completedAt: string | null;
}

export interface CreateTaskInput {
  taskDate: string;
  title: string;
  module?: string;
  priority?: TopicPriority;
  estimatedMinutes?: number;
  subjectId?: number | null;
  topicId?: number | null;
  dsaProblemId?: number | null;
  notes?: string;
}

export type UpdateTaskInput = { id: number } & Partial<
  Omit<CreateTaskInput, 'subjectId' | 'topicId' | 'dsaProblemId'>
> & {
  status?: TaskStatus;
};

export interface StudySessionRecord {
  id: number;
  sessionDate: string;
  module: string;
  title: string;
  durationMinutes: number;
  subjectId: number | null;
  subjectName: string | null;
  focusScore: number;
  notes: string;
}

export interface CreateSessionInput {
  sessionDate: string;
  title: string;
  durationMinutes: number;
  module?: string;
  subjectId?: number | null;
  focusScore?: number;
  notes?: string;
}

export interface DailyDayResult {
  date: string;
  tasks: DailyTaskRecord[];
  sessions: StudySessionRecord[];
  totalMinutes: number;
  goalMinutes: number;
  streak: number;
  dsaSolvedToday: number;
  revisionsDueToday: number;
  /** Which day of the loaded starter plan this date is, or null if outside the plan. */
  plan: { day: number; total: number; startDate: string } | null;
  subjects: Array<{ id: number; name: string }>;
}

// ---------- Calendar ----------
export interface CalendarDay {
  date: string;
  minutes: number;
  tasksDone: number;
  tasksTotal: number;
  dsaSolved: number;
  revisionsDue: number;
  revisionsDone: number;
  collegeDue: number;
  companyEvents: number;
  state: 'completed' | 'partial' | 'missed' | 'none';
}

export interface CalendarMonthResult {
  year: number;
  month: number;
  today: string;
  days: CalendarDay[];
  stats: {
    studyDays: number;
    totalMinutes: number;
    avgMinutes: number;
    completedSessions: number;
    streak: number;
    goalMinutes: number;
    monthGoalMinutes: number;
  };
  upcoming: {
    tasks: DailyTaskRecord[];
    revisions: RevisionItem[];
  };
}

export interface CalendarDayDetail {
  date: string;
  sessions: StudySessionRecord[];
  tasks: DailyTaskRecord[];
  dsaSolved: DsaProblemRecord[];
  revisionsDue: RevisionItem[];
  college: CollegeItem[];
  companies: Array<{ id: number; name: string; event: 'deadline' | 'round'; status: CompanyStatus }>;
  totalMinutes: number;
  logNotes: string;
}

// ---------- College work ----------
export type CollegeKind = 'assignment' | 'lab' | 'exam' | 'class-study' | 'project' | 'other';

export interface CollegeItem {
  id: number;
  course: string;
  title: string;
  kind: CollegeKind;
  dueDate: string;
  status: 'pending' | 'done';
  completedDate: string | null;
  notes: string;
  state: 'done' | 'overdue' | 'today' | 'upcoming';
  daysLeft: number;
}

export interface CreateCollegeInput {
  course: string;
  title: string;
  dueDate: string;
  kind?: CollegeKind;
  notes?: string;
}

export type UpdateCollegeInput = { id: number } & Partial<CreateCollegeInput> & {
  status?: 'pending' | 'done';
};

export interface CollegeListResult {
  today: string;
  items: CollegeItem[];
  courses: string[];
  stats: { pending: number; overdue: number; dueToday: number; dueThisWeek: number; done: number };
}

// ---------- Companies (placement drives) ----------
export type CompanyStatus = 'interested' | 'applied' | 'online-test' | 'interview' | 'hr' | 'offer' | 'rejected' | 'withdrawn';
export type CompanyType = 'product' | 'service' | 'startup' | 'other';

export interface CompanyRecord {
  id: number;
  name: string;
  role: string;
  companyType: CompanyType;
  packageLpa: number | null;
  location: string;
  applyLink: string;
  deadline: string | null;
  nextRoundDate: string | null;
  status: CompanyStatus;
  notes: string;
  questionCount: number;
  /** Days until the application deadline (negative when passed), or null without a deadline. */
  daysToDeadline: number | null;
}

export interface CreateCompanyInput {
  name: string;
  role?: string;
  companyType?: CompanyType;
  packageLpa?: number | null;
  location?: string;
  applyLink?: string;
  deadline?: string | null;
  nextRoundDate?: string | null;
  status?: CompanyStatus;
  notes?: string;
}

export type UpdateCompanyInput = { id: number } & Partial<CreateCompanyInput>;

export interface CompanyListResult {
  today: string;
  companies: CompanyRecord[];
  stats: { total: number; applied: number; inProgress: number; offers: number; rejected: number; deadlinesThisWeek: number };
}

export interface CompanyQuestion {
  id: number;
  companyId: number;
  round: string;
  question: string;
  answerNotes: string;
  createdAt: string;
}

export interface CreateCompanyQuestionInput {
  companyId: number;
  round: string;
  question: string;
  answerNotes?: string;
}

// ---------- Starter plan ----------
export interface LoadStarterPlanInput {
  days: number;
  startDate: string;
}

export interface PlanCoverageItem {
  /** Items scheduled by this plan. */
  planned: number;
  /** Items already completed before this plan was built. */
  done: number;
  /** All built-in items of this kind. */
  total: number;
}

export type PlanCoverage = Record<
  'dsa' | 'core' | 'language' | 'systemDesign' | 'sql' | 'tools' | 'aptitude' | 'projects' | 'hr',
  PlanCoverageItem
>;

export interface LoadStarterPlanResult {
  planDays: number;
  coverage: PlanCoverage;
  subjectsAdded: number;
  topicsAdded: number;
  problemsAdded: number;
  tasksAdded: number;
  lastPlannedDate: string;
}

// ---------- Analytics ----------
export interface AnalyticsSummary {
  totals: { studyMinutes: number; sessions: number; dsaSolved: number; streak: number; longestStreak: number; activeDays: number };
  last30: Array<{ date: string; minutes: number }>;
  bySubject: Array<{ name: string; minutes: number }>;
  dsaByDifficulty: Array<{ name: string; solved: number; total: number }>;
  dsaByTopic: Array<{ name: string; solved: number; total: number }>;
  revision: { total: number; completed: number; overdue: number; pct: number };
  subjectProgress: Array<{ name: string; done: number; total: number; confidence: number }>;
  weeklyMinutes: Array<{ week: string; minutes: number }>;
}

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
  dsa: {
    list: (filter?: DsaFilter) => Promise<IpcResult<DsaListResult>>;
    create: (input: CreateDsaInput) => Promise<IpcResult<DsaProblemRecord>>;
    update: (input: UpdateDsaInput) => Promise<IpcResult<DsaProblemRecord>>;
    delete: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
  };
  revisions: {
    list: (filter?: RevisionFilter) => Promise<IpcResult<RevisionListResult>>;
    complete: (input: { id: number; date?: string }) => Promise<IpcResult<RevisionItem>>;
    reopen: (id: number) => Promise<IpcResult<RevisionItem>>;
    reschedule: (input: { id: number; dueDate: string }) => Promise<IpcResult<RevisionItem>>;
    setNotes: (input: { id: number; notes: string }) => Promise<IpcResult<RevisionItem>>;
    create: (input: CreateRevisionInput) => Promise<IpcResult<RevisionItem>>;
    history: (id: number) => Promise<IpcResult<RevisionEvent[]>>;
    delete: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
  };
  daily: {
    getDay: (date: string) => Promise<IpcResult<DailyDayResult>>;
    createTask: (input: CreateTaskInput) => Promise<IpcResult<DailyTaskRecord>>;
    updateTask: (input: UpdateTaskInput) => Promise<IpcResult<DailyTaskRecord>>;
    deleteTask: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
    createSession: (input: CreateSessionInput) => Promise<IpcResult<StudySessionRecord>>;
    deleteSession: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
  };
  calendar: {
    getMonth: (input: { year: number; month: number }) => Promise<IpcResult<CalendarMonthResult>>;
    getDay: (date: string) => Promise<IpcResult<CalendarDayDetail>>;
  };
  companies: {
    list: () => Promise<IpcResult<CompanyListResult>>;
    create: (input: CreateCompanyInput) => Promise<IpcResult<CompanyRecord>>;
    update: (input: UpdateCompanyInput) => Promise<IpcResult<CompanyRecord>>;
    delete: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
    listQuestions: (companyId: number) => Promise<IpcResult<CompanyQuestion[]>>;
    addQuestion: (input: CreateCompanyQuestionInput) => Promise<IpcResult<CompanyQuestion>>;
    deleteQuestion: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
  };
  college: {
    list: () => Promise<IpcResult<CollegeListResult>>;
    create: (input: CreateCollegeInput) => Promise<IpcResult<CollegeItem>>;
    update: (input: UpdateCollegeInput) => Promise<IpcResult<CollegeItem>>;
    delete: (id: number) => Promise<IpcResult<{ deleted: boolean }>>;
  };
  plan: {
    loadStarter: (input: LoadStarterPlanInput) => Promise<IpcResult<LoadStarterPlanResult>>;
  };
  analytics: {
    getSummary: () => Promise<IpcResult<AnalyticsSummary>>;
  };
  /** Only present in the browser build. */
  web?: {
    resetData: () => Promise<IpcResult<{ reset: true }>>;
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
