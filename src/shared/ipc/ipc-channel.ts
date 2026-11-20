/**
 * The name of every message that crosses between the main process and a window, namespaced by area.
 */
export enum IpcChannel {
  AppGetInfo = 'app:get-info',
  SettingsGet = 'settings:get',
  SettingsUpdate = 'settings:update',
  SettingsChanged = 'settings:changed',
  ShellOpenExternal = 'shell:open-external',
  BrowserGetState = 'browser:get-state',
  BrowserNewTab = 'browser:new-tab',
  BrowserCloseTab = 'browser:close-tab',
  BrowserActivateTab = 'browser:activate-tab',
  BrowserNavigate = 'browser:navigate',
  BrowserRunCommand = 'browser:run-command',
  BrowserSetPageBounds = 'browser:set-page-bounds',
  BrowserStateChanged = 'browser:state-changed',
  DownloadsList = 'downloads:list',
  DownloadsRunCommand = 'downloads:run-command',
  DownloadsClearFinished = 'downloads:clear-finished',
  DownloadsTakeResumeOffer = 'downloads:take-resume-offer',
  DownloadsGetSettings = 'downloads:get-settings',
  DownloadsUpdateSettings = 'downloads:update-settings',
  DownloadsChooseFolder = 'downloads:choose-folder',
  DownloadsEntryChanged = 'downloads:entry-changed',
  DownloadsListChanged = 'downloads:list-changed',
  DownloadsDangerDetected = 'downloads:danger-detected',
  DownloadsSettingsChanged = 'downloads:settings-changed',
}
