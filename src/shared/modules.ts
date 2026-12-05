export type ModuleId =
  | 'dashboard'
  | 'daily-tracker'
  | 'dsa-practice'
  | 'subject-tracker'
  | 'revision-tracker'
  | 'study-calendar'
  | 'college-work'
  | 'companies'
  | 'analytics'
  | 'settings';

export type ModuleStatus = 'active';

export interface ModuleDefinition {
  id: ModuleId;
  name: string;
  shortDescription: string;
  status: ModuleStatus;
  tables: string[];
  plannedCapabilities: string[];
}

export const MODULE_DEFINITIONS: readonly ModuleDefinition[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    shortDescription: 'Your plan, the tasks for today and progress across every subject.',
    status: 'active',
    tables: ['daily_logs', 'DailyTasks', 'StudySessions', 'AppSettings', 'backup_history'],
    plannedCapabilities: [
      'Local SQLite health & userData storage verification',
      'Quick daily check-in persisted directly to SQLite',
      'Module readiness overview across all 8 domains',
    ],
  },
  {
    id: 'daily-tracker',
    name: 'Daily Tracker',
    shortDescription: 'Log daily study hours, mood, focus score, and placement targets.',
    status: 'active',
    tables: ['DailyTasks', 'daily_logs', 'StudySessions'],
    plannedCapabilities: [
      'Full daily log editor & streak tracking',
      'Timed study session entries by module',
      'Daily goal completion history',
    ],
  },
  {
    id: 'dsa-practice',
    name: 'DSA Practice',
    shortDescription: 'Track coding problems by topic, difficulty, pattern, and solve status.',
    status: 'active',
    tables: ['DSAProblems'],
    plannedCapabilities: [
      'Problem bank with topic/difficulty filters',
      'Attempt status, approach notes, and local references',
      'Topic mastery progress tracking',
    ],
  },
  {
    id: 'subject-tracker',
    name: 'Subject Tracker',
    shortDescription: 'Organize CS fundamentals (OS, DBMS, CN, OOP, System Design) and topic progress.',
    status: 'active',
    tables: ['Subjects', 'Topics'],
    plannedCapabilities: [
      'Structured syllabus checklist per core subject',
      'Topic priority and confidence rating',
      'Completion progress rollups',
    ],
  },
  {
    id: 'revision-tracker',
    name: 'Revision Tracker',
    shortDescription: 'Spaced repetition queue for DSA problems and core subject concepts.',
    status: 'active',
    tables: ['Revisions', 'RevisionHistory'],
    plannedCapabilities: [
      'Spaced repetition intervals and due queue',
      'One-click review logging with confidence rating',
      'Overdue and upcoming revision alerts',
    ],
  },
  {
    id: 'study-calendar',
    name: 'Study Calendar',
    shortDescription: 'Monthly and weekly offline schedule of study sessions and review milestones.',
    status: 'active',
    tables: ['DailyTasks', 'StudySessions', 'Revisions'],
    plannedCapabilities: [
      'Offline heatmap & monthly consistency view',
      'Day-by-day session & revision inspection',
      'Target placement countdown milestones',
    ],
  },
  {
    id: 'college-work',
    name: 'College Work',
    shortDescription: 'Assignments, lab records, exams and class study for your college semester.',
    status: 'active',
    tables: ['CollegeItems'],
    plannedCapabilities: [
      'Track assignments, labs and exams by course',
      'Due-date and overdue tracking',
      'Shown on the Study Calendar',
    ],
  },
  {
    id: 'companies',
    name: 'Companies',
    shortDescription: 'Placement drives: deadlines, rounds, results and an interview-question bank per company.',
    status: 'active',
    tables: ['Companies', 'CompanyQuestions'],
    plannedCapabilities: ['Application pipeline per company', 'Deadline and round dates on the calendar', 'Questions asked in each round'],
  },
  {
    id: 'analytics',
    name: 'Analytics',
    shortDescription: 'Local-only charts and insights computed directly from your SQLite database.',
    status: 'active',
    tables: ['DailyTasks', 'DSAProblems', 'Subjects', 'StudySessions', 'RevisionHistory'],
    plannedCapabilities: [
      'Weekly study hours & focus trends',
      'DSA difficulty & topic distribution',
      'Readiness score computed 100% offline',
    ],
  },
  {
    id: 'settings',
    name: 'Settings',
    shortDescription: 'Personal goals, offline preferences, and automatic SQLite backup & restore.',
    status: 'active',
    tables: ['AppSettings', 'backup_history', 'schema_migrations'],
    plannedCapabilities: [
      'Placement target & daily study goal settings',
      'Automatic & manual local SQLite backups',
      'Integrity-verified restore, export, and import',
    ],
  },
];
