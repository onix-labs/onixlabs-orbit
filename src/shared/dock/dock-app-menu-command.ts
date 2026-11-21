/**
 * What a docked app's right-click menu in the side strip can do. The window carries out the choice:
 * it knows how to open a browser tab and to ask before removing.
 */
export enum DockAppMenuCommand {
  Reload = 'reload',
  Home = 'home',
  OpenInBrowser = 'open-in-browser',
  Remove = 'remove',
}
