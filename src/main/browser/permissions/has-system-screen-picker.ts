// macOS 15 is Darwin 24.
const firstDarwinWithPicker: number = 24;

/**
 * Whether Electron shows the system's own screen picker (`useSystemPicker`), which it does on
 * macOS 15 and later only.
 * @param platform The platform, as `process.platform` names it.
 * @param release The kernel's release, as `os.release()` gives it (`24.1.0` on macOS 15.1).
 * @returns Returns `true` when the system picker asks which screen to share.
 */
export function hasSystemScreenPicker(platform: string, release: string): boolean {
  return platform === 'darwin' && Number.parseInt(release, 10) >= firstDarwinWithPicker;
}
