/**
 * The numbers of backups the user can choose to keep, and the default.
 */
export const backupLimits: { readonly keepChoices: ReadonlyArray<number>; readonly defaultKeep: number } = {
  keepChoices: [5, 10, 20, 50],
  defaultKeep: 10,
};
