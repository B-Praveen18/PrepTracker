import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseManager } from '../electron/database/connection';
import { MIGRATIONS, type Migration } from '../electron/database/migrations';
import { runMigrations } from '../electron/database/migrator';
import { BackupService } from '../electron/services/backupService';
import { DashboardService } from '../electron/services/dashboardService';
import { SettingsService } from '../electron/services/settingsService';
import { SubjectService } from '../electron/services/subjectService';

describe('SQLite foundation, migrations, persistence, and backups', () => {
  let tempRoot: string;
  let dbPath: string;
  let backupsDir: string;
  let manager: DatabaseManager;

  beforeEach(() => {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'preptrack-test-'));
    dbPath = path.join(tempRoot, 'data', 'preptrack.db');
    backupsDir = path.join(tempRoot, 'backups');
    manager = new DatabaseManager();
  });

  afterEach(() => {
    manager.close();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  it('initializes SQLite in WAL mode with foreign keys and runs initial migration idempotently', async () => {
    const db = manager.init(dbPath, backupsDir);
    const firstRun = await runMigrations(db, backupsDir);

    expect(firstRun.previousVersion).toBe(0);
    expect(firstRun.currentVersion).toBe(5);
    expect(firstRun.applied).toEqual(['001_initial_schema', '002_revision_schedule', '003_task_links', '004_college_items', '005_companies']);
    expect(db.pragma('journal_mode', { simple: true })).toBe('wal');
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1);

    const tables = db
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
      .all() as Array<{ name: string }>;
    const tableNames = new Set(tables.map((t) => t.name));

    for (const expected of [
      'schema_migrations',
      'AppSettings',
      'Subjects',
      'Topics',
      'DailyTasks',
      'StudySessions',
      'DSAProblems',
      'Revisions',
      'RevisionHistory',
      'daily_logs',
      'backup_history',
      'RevisionItems',
      'RevisionEvents',
      'CollegeItems',
      'Companies',
      'CompanyQuestions',
    ]) {
      expect(tableNames.has(expected)).toBe(true);
    }

    const secondRun = await runMigrations(db, backupsDir);
    expect(secondRun.applied).toEqual([]);
    expect(secondRun.currentVersion).toBe(5);
  });

  it('creates a pre-migration backup when upgrading an existing schema', async () => {
    const db = manager.init(dbPath, backupsDir);
    await runMigrations(db, backupsDir);

    const v4Migration: Migration = {
      version: 6,
      name: '006_test_column',
      up(database) {
        database.exec(`ALTER TABLE DSAProblems ADD COLUMN source_site TEXT DEFAULT ''`);
      },
    };

    const upgrade = await runMigrations(db, backupsDir, [...MIGRATIONS, v4Migration]);
    expect(upgrade.previousVersion).toBe(5);
    expect(upgrade.currentVersion).toBe(6);
    expect(upgrade.applied).toEqual(['006_test_column']);
    expect(upgrade.preMigrationBackupPath).toBeTruthy();
    expect(fs.existsSync(upgrade.preMigrationBackupPath!)).toBe(true);
  });

  it('persists settings and daily check-ins across database close and reopen', async () => {
    const db = manager.init(dbPath, backupsDir);
    await runMigrations(db, backupsDir);

    const settingsService = new SettingsService(manager);
    const dashboardService = new DashboardService(manager);

    settingsService.update({
      profileName: 'Aarav',
      targetRole: 'Backend Engineer',
      dailyStudyGoalMinutes: 240,
      dailyDsaGoal: 5,
    });

    dashboardService.saveDailyCheckIn({
      logDate: '2026-12-05',
      studyMinutes: 150,
      dsaSolvedCount: 4,
      focusScore: 5,
      mood: 'energized',
      notes: 'Solved graph shortest path problems offline.',
    });

    // Simulate closing and relaunching the desktop application
    manager.close();
    expect(manager.isConnected()).toBe(false);

    manager.reopen();
    const reopenedSettings = new SettingsService(manager).getAll();
    const reopenedSummary = new DashboardService(manager).getSummary();

    expect(reopenedSettings.profileName).toBe('Aarav');
    expect(reopenedSettings.targetRole).toBe('Backend Engineer');
    expect(reopenedSettings.dailyStudyGoalMinutes).toBe(240);
    expect(reopenedSummary.recentLogs).toHaveLength(1);
    expect(reopenedSummary.recentLogs[0].notes).toContain('graph shortest path');
    expect(reopenedSummary.counts.dailyLogs).toBe(1);
  });

  it('creates automatic daily backup once per day and restores previous state safely', async () => {
    const db = manager.init(dbPath, backupsDir);
    await runMigrations(db, backupsDir);

    const settingsService = new SettingsService(manager);
    const dashboardService = new DashboardService(manager);
    const backupService = new BackupService(manager);

    settingsService.update({ profileName: 'BeforeBackup' });
    dashboardService.saveDailyCheckIn({
      logDate: '2026-12-05',
      studyMinutes: 120,
      dsaSolvedCount: 3,
      focusScore: 4,
      mood: 'focused',
      notes: 'Snapshot state',
    });

    const auto1 = await backupService.ensureDailyAutoBackup();
    expect(auto1).not.toBeNull();
    expect(fs.existsSync(auto1!.backup.filePath)).toBe(true);

    // Second call on the same day should skip creating a duplicate auto-daily backup
    const auto2 = await backupService.ensureDailyAutoBackup();
    expect(auto2).toBeNull();

    // Mutate data after backup
    settingsService.update({ profileName: 'AfterMutation' });
    expect(settingsService.getAll().profileName).toBe('AfterMutation');

    // Restore from the earlier snapshot
    const restoreResult = await backupService.restoreFromBackupName(auto1!.backup.fileName);
    expect(restoreResult.schemaVersion).toBe(5);
    expect(fs.existsSync(restoreResult.safetyBackupPath)).toBe(true);
    expect(settingsService.getAll().profileName).toBe('BeforeBackup');
  });

  it('rejects invalid backup files and path traversal restore names', async () => {
    const db = manager.init(dbPath, backupsDir);
    await runMigrations(db, backupsDir);
    const backupService = new BackupService(manager);

    const bogusFile = path.join(tempRoot, 'not-a-db.db');
    fs.writeFileSync(bogusFile, 'corrupted-content', 'utf8');

    expect(() => backupService.validateBackupFile(bogusFile)).toThrow();
    await expect(
      backupService.restoreFromBackupName('../evil.db')
    ).rejects.toThrow(/Invalid backup filename/i);
  });

  it('inserts an identifiable sample subject, persists across close/reopen, and removes test data cleanly', async () => {
    const db = manager.init(dbPath, backupsDir);
    await runMigrations(db, backupsDir);

    const subjectService = new SubjectService(manager);
    const created = subjectService.create({
      name: '[TEST] Operating Systems',
      category: 'Core CS',
      description: 'Phase 1 persistence verification subject',
      confidenceLevel: 4,
      isTestRecord: true,
    });

    expect(created.id).toBeGreaterThan(0);
    expect(created.isTestRecord).toBe(true);

    manager.close();
    manager.reopen();

    const afterReopen = new SubjectService(manager).list();
    expect(afterReopen).toHaveLength(1);
    expect(afterReopen[0].name).toBe('[TEST] Operating Systems');
    expect(afterReopen[0].isTestRecord).toBe(true);

    const cleared = new SubjectService(manager).clearTestRecords();
    expect(cleared.deletedCount).toBe(1);
    expect(new SubjectService(manager).list()).toHaveLength(0);
  });

  it('manages topics, rolls up progress, and cascades on subject delete', async () => {
    const db = manager.init(dbPath, backupsDir);
    await runMigrations(db, backupsDir);
    const svc = new SubjectService(manager);

    const subject = svc.create({ name: 'DBMS', category: 'Core CS' });
    const t1 = svc.createTopic({ subjectId: subject.id, title: 'Normalization' });
    svc.createTopic({ subjectId: subject.id, title: 'Transactions', priority: 'high' });

    const done = svc.updateTopic({ id: t1.id, status: 'completed' });
    expect(done.completedAt).not.toBeNull();
    expect(svc.list()[0]).toMatchObject({ topicCount: 2, completedTopicCount: 1 });

    expect(svc.updateTopic({ id: t1.id, status: 'pending' }).completedAt).toBeNull();
    expect(svc.update({ id: subject.id, confidenceLevel: 5 }).confidenceLevel).toBe(5);

    svc.delete(subject.id);
    expect(svc.listTopics(subject.id)).toHaveLength(0);
  });
});
