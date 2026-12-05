import type {
  CreateSubjectInput,
  CreateTopicInput,
  UpdateSubjectInput,
  UpdateTopicInput,
  DailyCheckInInput,
  IpcResult,
  UpdateSettingsInput,
} from '../../src/shared/ipc';
import { logger } from '../logger';

export class IpcValidationError extends Error {
  readonly code = 'VALIDATION_ERROR';

  constructor(message: string) {
    super(message);
    this.name = 'IpcValidationError';
  }
}

export async function wrapIpcHandler<T>(
  channel: string,
  handler: () => T | Promise<T>
): Promise<IpcResult<T>> {
  try {
    const data = await handler();
    return { ok: true, data };
  } catch (error) {
    if (error instanceof IpcValidationError) {
      logger.warn('IPC', `Validation error on ${channel}: ${error.message}`);
      return {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
        },
      };
    }

    const message = error instanceof Error ? error.message : 'Unexpected internal error.';
    logger.error('IPC', `Handler failed on ${channel}`, error);
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message,
      },
    };
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_MOODS = new Set(['focused', 'steady', 'tired', 'energized']);

export function validateDailyCheckInInput(payload: unknown): DailyCheckInInput {
  if (!isPlainObject(payload)) {
    throw new IpcValidationError('Daily check-in payload must be an object.');
  }

  const { logDate, studyMinutes, dsaSolvedCount, focusScore, mood, notes } = payload;

  if (typeof logDate !== 'string' || !DATE_RE.test(logDate)) {
    throw new IpcValidationError('logDate must be in YYYY-MM-DD format.');
  }
  if (
    typeof studyMinutes !== 'number' ||
    !Number.isInteger(studyMinutes) ||
    studyMinutes < 0 ||
    studyMinutes > 1440
  ) {
    throw new IpcValidationError('studyMinutes must be an integer between 0 and 1440.');
  }
  if (
    typeof dsaSolvedCount !== 'number' ||
    !Number.isInteger(dsaSolvedCount) ||
    dsaSolvedCount < 0 ||
    dsaSolvedCount > 500
  ) {
    throw new IpcValidationError('dsaSolvedCount must be an integer between 0 and 500.');
  }
  if (
    typeof focusScore !== 'number' ||
    !Number.isInteger(focusScore) ||
    focusScore < 1 ||
    focusScore > 5
  ) {
    throw new IpcValidationError('focusScore must be an integer between 1 and 5.');
  }
  if (typeof mood !== 'string' || !ALLOWED_MOODS.has(mood)) {
    throw new IpcValidationError('mood must be one of focused, steady, tired, or energized.');
  }
  if (typeof notes !== 'string' || notes.length > 4000) {
    throw new IpcValidationError('notes must be a string up to 4000 characters.');
  }

  return {
    logDate,
    studyMinutes,
    dsaSolvedCount,
    focusScore,
    mood: mood as DailyCheckInInput['mood'],
    notes: notes.trim(),
  };
}

export function validateUpdateSettingsInput(payload: unknown): UpdateSettingsInput {
  if (!isPlainObject(payload)) {
    throw new IpcValidationError('Settings payload must be an object.');
  }

  const out: UpdateSettingsInput = {};

  if (payload.profileName !== undefined) {
    if (
      typeof payload.profileName !== 'string' ||
      payload.profileName.trim().length === 0 ||
      payload.profileName.trim().length > 80
    ) {
      throw new IpcValidationError('profileName must be a non-empty string (max 80 chars).');
    }
    out.profileName = payload.profileName.trim();
  }

  if (payload.targetRole !== undefined) {
    if (
      typeof payload.targetRole !== 'string' ||
      payload.targetRole.trim().length === 0 ||
      payload.targetRole.trim().length > 100
    ) {
      throw new IpcValidationError('targetRole must be a non-empty string (max 100 chars).');
    }
    out.targetRole = payload.targetRole.trim();
  }

  if (payload.targetDate !== undefined) {
    if (
      typeof payload.targetDate !== 'string' ||
      (payload.targetDate !== '' && !DATE_RE.test(payload.targetDate))
    ) {
      throw new IpcValidationError('targetDate must be empty or YYYY-MM-DD.');
    }
    out.targetDate = payload.targetDate;
  }

  if (payload.interviewLanguage !== undefined) {
    if (payload.interviewLanguage !== 'java' && payload.interviewLanguage !== 'cpp') {
      throw new IpcValidationError('interviewLanguage must be java or cpp.');
    }
    out.interviewLanguage = payload.interviewLanguage;
  }

  if (payload.dailyStudyGoalMinutes !== undefined) {
    if (
      typeof payload.dailyStudyGoalMinutes !== 'number' ||
      !Number.isInteger(payload.dailyStudyGoalMinutes) ||
      payload.dailyStudyGoalMinutes < 15 ||
      payload.dailyStudyGoalMinutes > 960
    ) {
      throw new IpcValidationError('dailyStudyGoalMinutes must be between 15 and 960.');
    }
    out.dailyStudyGoalMinutes = payload.dailyStudyGoalMinutes;
  }

  if (payload.dailyDsaGoal !== undefined) {
    if (
      typeof payload.dailyDsaGoal !== 'number' ||
      !Number.isInteger(payload.dailyDsaGoal) ||
      payload.dailyDsaGoal < 1 ||
      payload.dailyDsaGoal > 50
    ) {
      throw new IpcValidationError('dailyDsaGoal must be between 1 and 50.');
    }
    out.dailyDsaGoal = payload.dailyDsaGoal;
  }

  if (payload.autoBackupEnabled !== undefined) {
    if (typeof payload.autoBackupEnabled !== 'boolean') {
      throw new IpcValidationError('autoBackupEnabled must be a boolean.');
    }
    out.autoBackupEnabled = payload.autoBackupEnabled;
  }

  if (payload.autoBackupRetention !== undefined) {
    if (
      typeof payload.autoBackupRetention !== 'number' ||
      !Number.isInteger(payload.autoBackupRetention) ||
      payload.autoBackupRetention < 1 ||
      payload.autoBackupRetention > 60
    ) {
      throw new IpcValidationError('autoBackupRetention must be an integer between 1 and 60.');
    }
    out.autoBackupRetention = payload.autoBackupRetention;
  }

  return out;
}

export function validateBackupLabel(payload: unknown): string | undefined {
  if (payload === undefined || payload === null) {
    return undefined;
  }
  if (typeof payload !== 'string' || payload.length > 64) {
    throw new IpcValidationError('Backup label must be a string up to 64 characters.');
  }
  return payload;
}

export function validateBackupFileName(payload: unknown): string {
  if (
    typeof payload !== 'string' ||
    payload.length === 0 ||
    payload.length > 200 ||
    payload.includes('/') ||
    payload.includes('\\') ||
    payload.includes('..') ||
    !payload.endsWith('.db')
  ) {
    throw new IpcValidationError('Backup filename must be a valid .db filename.');
  }
  return payload;
}

export function validateCreateSubjectInput(payload: unknown): CreateSubjectInput {
  if (!isPlainObject(payload)) {
    throw new IpcValidationError('Subject payload must be an object.');
  }

  const { name, category, description, confidenceLevel, isTestRecord } = payload;

  if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100) {
    throw new IpcValidationError('name must be a non-empty string (max 100 chars).');
  }
  if (
    typeof category !== 'string' ||
    category.trim().length === 0 ||
    category.trim().length > 60
  ) {
    throw new IpcValidationError('category must be a non-empty string (max 60 chars).');
  }
  if (description !== undefined && (typeof description !== 'string' || description.length > 1000)) {
    throw new IpcValidationError('description must be a string up to 1000 chars.');
  }
  if (
    confidenceLevel !== undefined &&
    (typeof confidenceLevel !== 'number' ||
      !Number.isInteger(confidenceLevel) ||
      confidenceLevel < 1 ||
      confidenceLevel > 5)
  ) {
    throw new IpcValidationError('confidenceLevel must be an integer between 1 and 5.');
  }
  if (isTestRecord !== undefined && typeof isTestRecord !== 'boolean') {
    throw new IpcValidationError('isTestRecord must be a boolean.');
  }

  return {
    name: name.trim(),
    category: category.trim(),
    description: description?.trim() ?? '',
    confidenceLevel: confidenceLevel ?? 3,
    isTestRecord: isTestRecord ?? false,
  };
}

export function validatePositiveIntId(payload: unknown): number {
  if (typeof payload !== 'number' || !Number.isInteger(payload) || payload <= 0) {
    throw new IpcValidationError('id must be a positive integer.');
  }
  return payload;
}

function optString(v: unknown, field: string, max: number, required = false): string | undefined {
  if (v === undefined) {
    if (required) throw new IpcValidationError(`${field} is required.`);
    return undefined;
  }
  if (typeof v !== 'string' || v.length > max || (required && v.trim().length === 0)) {
    throw new IpcValidationError(`${field} must be a string up to ${max} chars.`);
  }
  return v.trim();
}

function optEnum<T extends string>(v: unknown, field: string, allowed: readonly T[]): T | undefined {
  if (v === undefined) return undefined;
  if (typeof v !== 'string' || !allowed.includes(v as T)) {
    throw new IpcValidationError(`${field} must be one of: ${allowed.join(', ')}.`);
  }
  return v as T;
}

export function validateUpdateSubjectInput(payload: unknown): UpdateSubjectInput {
  if (!isPlainObject(payload)) throw new IpcValidationError('Subject payload must be an object.');
  const id = validatePositiveIntId(payload.id);
  const name = optString(payload.name, 'name', 100);
  const category = optString(payload.category, 'category', 60);
  if (name === '' || category === '') {
    throw new IpcValidationError('name and category cannot be empty.');
  }
  const description = optString(payload.description, 'description', 1000);
  const c = payload.confidenceLevel;
  if (c !== undefined && (typeof c !== 'number' || !Number.isInteger(c) || c < 1 || c > 5)) {
    throw new IpcValidationError('confidenceLevel must be an integer between 1 and 5.');
  }
  return { id, name, category, description, confidenceLevel: c as number | undefined };
}

export function validateCreateTopicInput(payload: unknown): CreateTopicInput {
  if (!isPlainObject(payload)) throw new IpcValidationError('Topic payload must be an object.');
  return {
    subjectId: validatePositiveIntId(payload.subjectId),
    title: optString(payload.title, 'title', 200, true) as string,
    priority: optEnum(payload.priority, 'priority', ['low', 'medium', 'high'] as const),
    notes: optString(payload.notes, 'notes', 2000),
  };
}

export function validateUpdateTopicInput(payload: unknown): UpdateTopicInput {
  if (!isPlainObject(payload)) throw new IpcValidationError('Topic payload must be an object.');
  const title = optString(payload.title, 'title', 200);
  if (title === '') throw new IpcValidationError('title cannot be empty.');
  return {
    id: validatePositiveIntId(payload.id),
    title,
    status: optEnum(payload.status, 'status', ['pending', 'in_progress', 'completed'] as const),
    priority: optEnum(payload.priority, 'priority', ['low', 'medium', 'high'] as const),
    notes: optString(payload.notes, 'notes', 2000),
  };
}
