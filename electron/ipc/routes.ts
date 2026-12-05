import type {
  CreateCollegeInput,
  CreateCompanyInput,
  CreateCompanyQuestionInput,
  UpdateCompanyInput,
  CreateDsaInput,
  CreateRevisionInput,
  CreateSessionInput,
  CreateTaskInput,
  DsaFilter,
  RevisionFilter,
  UpdateCollegeInput,
  UpdateDsaInput,
  UpdateTaskInput,
} from '../../src/shared/ipc';
import { IPC_CHANNELS as C } from '../../src/shared/ipc';
import { collegeService } from '../services/collegeService';
import { companyService } from '../services/companyService';
import { dashboardService } from '../services/dashboardService';
import { dailyService } from '../services/dailyService';
import { planService } from '../services/planService';
import { dsaService } from '../services/dsaService';
import { settingsService } from '../services/settingsService';
import { subjectService } from '../services/subjectService';
import { revisionService } from '../services/revisionService';
import { statsService } from '../services/statsService';
import { date, id, int, num, oneOf, parse, parseOptional, str } from './schema';
import {
  validateCreateSubjectInput,
  validateCreateTopicInput,
  validateDailyCheckInInput,
  validatePositiveIntId,
  validateUpdateSettingsInput,
  validateUpdateSubjectInput,
  validateUpdateTopicInput,
} from './validators';

const DIFF = ['Easy', 'Medium', 'Hard'] as const;
const DSA_STATUS = ['todo', 'attempted', 'solved', 'revisit'] as const;
const PRIORITY = ['low', 'medium', 'high'] as const;
const REV_STATE = ['completed', 'overdue', 'due', 'upcoming'] as const;

const dsaFields = {
  title: str(200),
  topic: str(80),
  difficulty: oneOf(DIFF),
  platform: str(60),
  pattern: str(120),
  status: oneOf(DSA_STATUS),
  referenceLink: str(500),
  notes: str(4000),
};

export type Route = (arg: unknown) => unknown;

/**
 * Every data channel the UI can call, as plain functions (validate input, then call a service).
 * The desktop app mounts these on Electron IPC; the browser build calls them directly.
 */
export function buildRoutes(): Record<string, Route> {
  const routes: Record<string, Route> = {};
  const handle = <R>(channel: string, fn: (arg: unknown) => R): void => {
    routes[channel] = fn;
  };

  // Dashboard & settings
  handle(C.DASHBOARD_GET_SUMMARY, () => dashboardService.getSummary());
  handle(C.DASHBOARD_SAVE_CHECKIN, (p) => dashboardService.saveDailyCheckIn(validateDailyCheckInInput(p)));
  handle(C.SETTINGS_GET_ALL, () => settingsService.getAll());
  handle(C.SETTINGS_UPDATE, (p) => settingsService.update(validateUpdateSettingsInput(p)));

  // Subjects & topics
  handle(C.SUBJECTS_LIST, () => subjectService.list());
  handle(C.SUBJECTS_CREATE, (p) => subjectService.create(validateCreateSubjectInput(p)));
  handle(C.SUBJECTS_UPDATE, (p) => subjectService.update(validateUpdateSubjectInput(p)));
  handle(C.SUBJECTS_DELETE, (p) => subjectService.delete(validatePositiveIntId(p)));
  handle(C.SUBJECTS_CLEAR_TEST_RECORDS, () => subjectService.clearTestRecords());
  handle(C.TOPICS_LIST, (p) => subjectService.listTopics(validatePositiveIntId(p)));
  handle(C.TOPICS_CREATE, (p) => subjectService.createTopic(validateCreateTopicInput(p)));
  handle(C.TOPICS_UPDATE, (p) => subjectService.updateTopic(validateUpdateTopicInput(p)));
  handle(C.TOPICS_DELETE, (p) => subjectService.deleteTopic(validatePositiveIntId(p)));

  // DSA Practice
  handle(C.DSA_LIST, (p) =>
    dsaService.list(
      parseOptional<DsaFilter>(p, {
        search: str(100), topic: str(80), difficulty: oneOf(DIFF), status: oneOf(DSA_STATUS),
      })
    )
  );
  handle(C.DSA_CREATE, (p) =>
    dsaService.create(parse<CreateDsaInput>(p, { ...dsaFields, title: str(200, true), topic: str(80, true), difficulty: oneOf(DIFF, true) }))
  );
  handle(C.DSA_UPDATE, (p) => dsaService.update(parse<UpdateDsaInput>(p, { id: id(), ...dsaFields })));
  handle(C.DSA_DELETE, (p) => dsaService.delete(validatePositiveIntId(p)));

  // Revision Tracker
  handle(C.REV_LIST, (p) =>
    revisionService.list(
      parseOptional<RevisionFilter>(p, {
        subject: str(100), topic: str(100), difficulty: str(20), state: oneOf(REV_STATE),
        dueFrom: date(), dueTo: date(), search: str(100),
      })
    )
  );
  handle(C.REV_COMPLETE, (p) => {
    const v = parse<{ id: number; date?: string }>(p, { id: id(), date: date() });
    return revisionService.complete(v.id, v.date);
  });
  handle(C.REV_REOPEN, (p) => revisionService.reopen(validatePositiveIntId(p)));
  handle(C.REV_RESCHEDULE, (p) => {
    const v = parse<{ id: number; dueDate: string }>(p, { id: id(), dueDate: date(true) });
    return revisionService.reschedule(v.id, v.dueDate);
  });
  handle(C.REV_NOTES, (p) => {
    const v = parse<{ id: number; notes: string }>(p, { id: id(), notes: str(4000, false) });
    return revisionService.setNotes(v.id, v.notes ?? '');
  });
  handle(C.REV_CREATE, (p) =>
    revisionService.create(
      parse<CreateRevisionInput>(p, {
        title: str(200), dueDate: date(true), subjectName: str(100),
        topicId: int(1, Number.MAX_SAFE_INTEGER), dsaProblemId: int(1, Number.MAX_SAFE_INTEGER), notes: str(4000),
      })
    )
  );
  handle(C.REV_HISTORY, (p) => revisionService.history(validatePositiveIntId(p)));
  handle(C.REV_DELETE, (p) => revisionService.delete(validatePositiveIntId(p)));

  // Daily Tracker
  handle(C.DAILY_GET_DAY, (p) => dailyService.getDay(parse<{ date: string }>({ date: p }, { date: date(true) }).date));
  handle(C.DAILY_TASK_CREATE, (p) =>
    dailyService.createTask(
      parse<CreateTaskInput>(p, {
        taskDate: date(true), title: str(200, true), module: str(40), priority: oneOf(PRIORITY),
        estimatedMinutes: int(0, 1440), subjectId: int(1, Number.MAX_SAFE_INTEGER, false, true), notes: str(2000),
      })
    )
  );
  handle(C.DAILY_TASK_UPDATE, (p) =>
    dailyService.updateTask(
      parse<UpdateTaskInput>(p, {
        id: id(), taskDate: date(), title: str(200), module: str(40), priority: oneOf(PRIORITY),
        status: oneOf(['pending', 'in_progress', 'completed', 'skipped']), estimatedMinutes: int(0, 1440), notes: str(2000),
      })
    )
  );
  handle(C.DAILY_TASK_DELETE, (p) => dailyService.deleteTask(validatePositiveIntId(p)));
  handle(C.DAILY_SESSION_CREATE, (p) =>
    dailyService.createSession(
      parse<CreateSessionInput>(p, {
        sessionDate: date(true), title: str(200, true), durationMinutes: int(1, 1440, true), module: str(40),
        subjectId: int(1, Number.MAX_SAFE_INTEGER, false, true), focusScore: int(1, 5), notes: str(2000),
      })
    )
  );
  handle(C.DAILY_SESSION_DELETE, (p) => dailyService.deleteSession(validatePositiveIntId(p)));

  // Companies (placement drives) and their interview-question bank
  const COMPANY_STATUS = ['interested', 'applied', 'online-test', 'interview', 'hr', 'offer', 'rejected', 'withdrawn'] as const;
  const companyFields = {
    name: str(100), role: str(100), companyType: oneOf(['product', 'service', 'startup', 'other']),
    packageLpa: num(0, 500, false, true), location: str(100), applyLink: str(500),
    deadline: date(false, true), nextRoundDate: date(false, true), status: oneOf(COMPANY_STATUS), notes: str(4000),
  };
  handle(C.COMPANIES_LIST, () => companyService.list());
  handle(C.COMPANIES_CREATE, (p) => companyService.create(parse<CreateCompanyInput>(p, { ...companyFields, name: str(100, true) })));
  handle(C.COMPANIES_UPDATE, (p) => companyService.update(parse<UpdateCompanyInput>(p, { id: id(), ...companyFields })));
  handle(C.COMPANIES_DELETE, (p) => companyService.delete(validatePositiveIntId(p)));
  handle(C.COMPANY_QUESTIONS_LIST, (p) => companyService.listQuestions(validatePositiveIntId(p)));
  handle(C.COMPANY_QUESTIONS_CREATE, (p) =>
    companyService.addQuestion(
      parse<CreateCompanyQuestionInput>(p, { companyId: id(), round: str(40, true), question: str(1000, true), answerNotes: str(4000) })
    )
  );
  handle(C.COMPANY_QUESTIONS_DELETE, (p) => companyService.deleteQuestion(validatePositiveIntId(p)));

  // College work
  const KIND = ['assignment', 'lab', 'exam', 'class-study', 'project', 'other'] as const;
  handle(C.COLLEGE_LIST, () => collegeService.list());
  handle(C.COLLEGE_CREATE, (p) =>
    collegeService.create(
      parse<CreateCollegeInput>(p, { course: str(80, true), title: str(200, true), dueDate: date(true), kind: oneOf(KIND), notes: str(2000) })
    )
  );
  handle(C.COLLEGE_UPDATE, (p) =>
    collegeService.update(
      parse<UpdateCollegeInput>(p, {
        id: id(), course: str(80), title: str(200), dueDate: date(), kind: oneOf(KIND), notes: str(2000), status: oneOf(['pending', 'done']),
      })
    )
  );
  handle(C.COLLEGE_DELETE, (p) => collegeService.delete(validatePositiveIntId(p)));

  // Starter plan
  handle(C.PLAN_LOAD_STARTER, (p) => {
    const v = parse<{ days: number; startDate: string }>(p, { days: int(1, 365, true), startDate: date(true) });
    return planService.loadStarter(v.days, v.startDate);
  });

  // Calendar & Analytics (read-only aggregates)
  handle(C.CAL_MONTH, (p) => {
    const v = parse<{ year: number; month: number }>(p, { year: int(2000, 2100, true), month: int(1, 12, true) });
    return statsService.getMonth(v.year, v.month);
  });
  handle(C.CAL_DAY, (p) => statsService.getDayDetail(parse<{ date: string }>({ date: p }, { date: date(true) }).date));
  handle(C.ANALYTICS_SUMMARY, () => statsService.getAnalytics());
  return routes;
}
