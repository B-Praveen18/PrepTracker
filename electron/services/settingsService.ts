import type { AppSettings, UpdateSettingsInput } from '../../src/shared/ipc';
import { dbManager, type DatabaseManager } from '../database/connection';

export const DEFAULT_SETTINGS: AppSettings = {
  profileName: 'Candidate',
  targetRole: 'Software Engineer',
  targetDate: '',
  dailyStudyGoalMinutes: 180,
  dailyDsaGoal: 3,
  autoBackupEnabled: true,
  autoBackupRetention: 10,
  planStartDate: '',
  planDays: 0,
  interviewLanguage: 'java',
  contentVersion: 0,
};

function parseSettingValue<T extends string | number | boolean>(
  raw: string | undefined,
  fallback: T
): T {
  if (!raw) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === typeof fallback ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

export class SettingsService {
  constructor(private readonly manager: DatabaseManager = dbManager) {}

  getAll(): AppSettings {
    const db = this.manager.getDb();
    const rows = db.prepare(`SELECT key, value_json FROM AppSettings`).all() as Array<{
      key: string;
      value_json: string;
    }>;

    const map = new Map(rows.map((r) => [r.key, r.value_json]));

    return {
      profileName: parseSettingValue(map.get('profileName'), DEFAULT_SETTINGS.profileName),
      targetRole: parseSettingValue(map.get('targetRole'), DEFAULT_SETTINGS.targetRole),
      targetDate: parseSettingValue(map.get('targetDate'), DEFAULT_SETTINGS.targetDate),
      dailyStudyGoalMinutes: parseSettingValue(
        map.get('dailyStudyGoalMinutes'),
        DEFAULT_SETTINGS.dailyStudyGoalMinutes
      ),
      dailyDsaGoal: parseSettingValue(map.get('dailyDsaGoal'), DEFAULT_SETTINGS.dailyDsaGoal),
      autoBackupEnabled: parseSettingValue(
        map.get('autoBackupEnabled'),
        DEFAULT_SETTINGS.autoBackupEnabled
      ),
      autoBackupRetention: parseSettingValue(
        map.get('autoBackupRetention'),
        DEFAULT_SETTINGS.autoBackupRetention
      ),
      planStartDate: parseSettingValue(map.get('planStartDate'), DEFAULT_SETTINGS.planStartDate),
      planDays: parseSettingValue(map.get('planDays'), DEFAULT_SETTINGS.planDays),
      interviewLanguage: parseSettingValue<string>(map.get('interviewLanguage'), 'java') === 'cpp' ? 'cpp' : 'java',
      contentVersion: parseSettingValue(map.get('contentVersion'), DEFAULT_SETTINGS.contentVersion),
    };
  }

  update(input: UpdateSettingsInput): AppSettings {
    const db = this.manager.getDb();
    const now = new Date().toISOString();

    const upsert = db.prepare(`
      INSERT INTO AppSettings (key, value_json, created_at, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET
        value_json = excluded.value_json,
        updated_at = excluded.updated_at
    `);

    const applyUpdate = db.transaction(() => {
      for (const [key, value] of Object.entries(input)) {
        if (value !== undefined && key in DEFAULT_SETTINGS) {
          upsert.run(key, JSON.stringify(value), now, now);
        }
      }
    });

    applyUpdate();
    return this.getAll();
  }
}

export const settingsService = new SettingsService();
