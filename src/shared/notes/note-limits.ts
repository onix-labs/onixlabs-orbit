import type { NoteLimitSet } from './note-limit-set';

/**
 * Upper bounds on what crosses into the main process, so a runaway window or agent cannot fill
 * the disk or stall the storage thread with one request.
 */
export const noteLimits: NoteLimitSet = {
  titleLength: 300,
  bodyLength: 5_000_000,
  tagLength: 64,
  tagCount: 50,
  notebookNameLength: 120,
  queryLength: 500,
  attachmentBytes: 26_214_400,
  revisionsKept: 50,
  trashDays: 30,
};
