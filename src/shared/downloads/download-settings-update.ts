/**
 * A change to some download settings. The folder is changed only through the system's folder
 * picker, so a window can never point downloads at a path the user didn't choose.
 */
export interface DownloadSettingsUpdate {
  readonly askWhereToSave?: boolean | undefined;
  readonly openSafeFilesWhenDone?: boolean | undefined;
}
