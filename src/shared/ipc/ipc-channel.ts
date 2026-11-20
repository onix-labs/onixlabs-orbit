/**
 * The name of every message that crosses between the main process and a window, namespaced by area.
 */
export enum IpcChannel {
  AppGetInfo = 'app:get-info',
  SettingsGet = 'settings:get',
  SettingsUpdate = 'settings:update',
  SettingsChanged = 'settings:changed',
  ShellOpenExternal = 'shell:open-external',
}
