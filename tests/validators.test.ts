import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  IpcValidationError,
  validateBackupFileName,
  validateCreateSubjectInput,
  validateDailyCheckInInput,
  validatePositiveIntId,
  validateUpdateSettingsInput,
  wrapIpcHandler,
} from '../electron/ipc/validators';
import { IPC_CHANNELS } from '../src/shared/ipc';

describe('IPC validators and preload contract', () => {
  it('validates daily check-in payloads strictly', () => {
    const valid = validateDailyCheckInInput({
      logDate: '2026-12-05',
      studyMinutes: 90,
      dsaSolvedCount: 3,
      focusScore: 5,
      mood: 'focused',
      notes: '  Finished DP problems  ',
    });

    expect(valid.notes).toBe('Finished DP problems');

    expect(() =>
      validateDailyCheckInInput({
        logDate: '12/05/2026',
        studyMinutes: 90,
        dsaSolvedCount: 3,
        focusScore: 5,
        mood: 'focused',
        notes: '',
      })
    ).toThrow(IpcValidationError);

    expect(() =>
      validateDailyCheckInInput({
        logDate: '2026-12-05',
        studyMinutes: -10,
        dsaSolvedCount: 3,
        focusScore: 5,
        mood: 'focused',
        notes: '',
      })
    ).toThrow(IpcValidationError);
  });

  it('validates settings updates and rejects out-of-range values', () => {
    const valid = validateUpdateSettingsInput({
      profileName: '  Priya  ',
      dailyStudyGoalMinutes: 180,
      autoBackupEnabled: false,
    });

    expect(valid.profileName).toBe('Priya');
    expect(valid.autoBackupEnabled).toBe(false);

    expect(() =>
      validateUpdateSettingsInput({
        dailyStudyGoalMinutes: 5,
      })
    ).toThrow(IpcValidationError);

    expect(() =>
      validateUpdateSettingsInput({
        autoBackupRetention: 999,
      })
    ).toThrow(IpcValidationError);
  });

  it('rejects path traversal in backup filenames', () => {
    expect(validateBackupFileName('preptrack-manual-2026.db')).toBe(
      'preptrack-manual-2026.db'
    );
    expect(() => validateBackupFileName('..\\..\\secrets.db')).toThrow(IpcValidationError);
    expect(() => validateBackupFileName('backup.txt')).toThrow(IpcValidationError);
  });

  it('wraps IPC errors uniformly without throwing', async () => {
    const okRes = await wrapIpcHandler('test:ok', () => ({ count: 42 }));
    expect(okRes).toEqual({ ok: true, data: { count: 42 } });

    const validationRes = await wrapIpcHandler('test:bad', () => {
      throw new IpcValidationError('Invalid field');
    });
    expect(validationRes).toEqual({
      ok: false,
      error: { code: 'VALIDATION_ERROR', message: 'Invalid field' },
    });
  });

  it('keeps preload sandbox-safe and wired to every IPC channel', () => {
    const preloadSource = fs.readFileSync(
      path.resolve(__dirname, '..', 'electron', 'preload.ts'),
      'utf8'
    );

    // Must not import runtime Node modules or relative JS files (sandbox: true requirement)
    expect(preloadSource).not.toMatch(/from\s+['"]node:/);
    expect(preloadSource).not.toMatch(/from\s+['"]better-sqlite3['"]/);

    for (const channel of Object.values(IPC_CHANNELS)) {
      expect(preloadSource).toContain(`'${channel}'`);
    }
  });

  it('validates subject payloads and positive integer IDs', () => {
    const valid = validateCreateSubjectInput({
      name: '  DBMS  ',
      category: 'Core CS',
      confidenceLevel: 4,
      isTestRecord: true,
    });
    expect(valid.name).toBe('DBMS');
    expect(valid.isTestRecord).toBe(true);

    expect(() =>
      validateCreateSubjectInput({ name: '   ', category: 'Core CS' })
    ).toThrow(IpcValidationError);

    expect(validatePositiveIntId(7)).toBe(7);
    expect(() => validatePositiveIntId(0)).toThrow(IpcValidationError);
    expect(() => validatePositiveIntId(-1)).toThrow(IpcValidationError);
  });
});
