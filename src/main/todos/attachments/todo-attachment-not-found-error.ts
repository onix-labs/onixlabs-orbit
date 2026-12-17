/**
 * A file was asked for on a to-do it is not attached to.
 */
export class TodoAttachmentNotFoundError extends Error {
  public constructor(todoId: string, attachmentId: string) {
    super(`The file ${attachmentId} is not attached to the to-do ${todoId}.`);
    this.name = 'TodoAttachmentNotFoundError';
  }
}
