/**
 * A section that does not exist, or is not in the to-do's list, was asked for.
 */
export class TodoSectionNotFoundError extends Error {
  public constructor(sectionId: string) {
    super(`There is no to-do section ${sectionId} here.`);
    this.name = 'TodoSectionNotFoundError';
  }
}
