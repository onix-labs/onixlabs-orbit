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
  DockGetState = 'dock:get-state',
  DockAddApp = 'dock:add-app',
  DockUpdateApp = 'dock:update-app',
  DockMoveApp = 'dock:move-app',
  DockSignOutApp = 'dock:sign-out-app',
  DockRemoveApp = 'dock:remove-app',
  DockRunCommand = 'dock:run-command',
  DockSetPageBounds = 'dock:set-page-bounds',
  DockStateChanged = 'dock:state-changed',
  DockAppRequested = 'dock:app-requested',
  // One-way messages between the main process and docked apps' pages (websites, never trusted).
  DockPageNotification = 'dock-page:notification',
  DockPageBadge = 'dock-page:badge',
  DockPageNotificationClicked = 'dock-page:notification-clicked',
}
