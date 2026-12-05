import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../src/shared/ipc';
import { subjectService } from '../services/subjectService';
import {
  validateCreateSubjectInput,
  validateCreateTopicInput,
  validateUpdateSubjectInput,
  validateUpdateTopicInput,
  validatePositiveIntId,
  wrapIpcHandler,
} from './validators';

export function registerSubjectHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.SUBJECTS_LIST, () =>
    wrapIpcHandler(IPC_CHANNELS.SUBJECTS_LIST, () => {
      return subjectService.list();
    })
  );

  ipcMain.handle(IPC_CHANNELS.SUBJECTS_CREATE, (_event, payload: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.SUBJECTS_CREATE, () => {
      const validated = validateCreateSubjectInput(payload);
      return subjectService.create(validated);
    })
  );

  ipcMain.handle(IPC_CHANNELS.SUBJECTS_DELETE, (_event, id: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.SUBJECTS_DELETE, () => {
      const validId = validatePositiveIntId(id);
      return subjectService.delete(validId);
    })
  );

  ipcMain.handle(IPC_CHANNELS.SUBJECTS_CLEAR_TEST_RECORDS, () =>
    wrapIpcHandler(IPC_CHANNELS.SUBJECTS_CLEAR_TEST_RECORDS, () => {
      return subjectService.clearTestRecords();
    })
  );

  ipcMain.handle(IPC_CHANNELS.SUBJECTS_UPDATE, (_event, payload: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.SUBJECTS_UPDATE, () =>
      subjectService.update(validateUpdateSubjectInput(payload))
    )
  );

  ipcMain.handle(IPC_CHANNELS.TOPICS_LIST, (_event, subjectId: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.TOPICS_LIST, () =>
      subjectService.listTopics(validatePositiveIntId(subjectId))
    )
  );

  ipcMain.handle(IPC_CHANNELS.TOPICS_CREATE, (_event, payload: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.TOPICS_CREATE, () =>
      subjectService.createTopic(validateCreateTopicInput(payload))
    )
  );

  ipcMain.handle(IPC_CHANNELS.TOPICS_UPDATE, (_event, payload: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.TOPICS_UPDATE, () =>
      subjectService.updateTopic(validateUpdateTopicInput(payload))
    )
  );

  ipcMain.handle(IPC_CHANNELS.TOPICS_DELETE, (_event, id: unknown) =>
    wrapIpcHandler(IPC_CHANNELS.TOPICS_DELETE, () =>
      subjectService.deleteTopic(validatePositiveIntId(id))
    )
  );
}
