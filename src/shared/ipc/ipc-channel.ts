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
}
