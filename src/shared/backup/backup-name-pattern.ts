/**
 * The only names Orbit gives its backups, and so the only files in the backup folder it will ever
 * list, restore from or delete: the time it was made (in UTC, with `-` for `:` and `.`) and why,
 * such as `orbit-backup-2026-11-22T09-30-00-000Z-scheduled.sqlite`.
 */
export const backupNamePattern: RegExp =
  /^orbit-backup-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z-(scheduled|manual|before-upgrade|before-restore)\.sqlite$/;
