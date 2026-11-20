// Files that run code, install software or mount as a disk. Kept deliberately broad: a false alarm
// costs one click, a missed one can cost the computer.
const dangerousExtensions: ReadonlySet<string> = new Set<string>([
  'app',
  'applescript',
  'apk',
  'appimage',
  'bat',
  'bin',
  'cmd',
  'com',
  'command',
  'cpl',
  'deb',
  'dll',
  'dmg',
  'dylib',
  'exe',
  'hta',
  'img',
  'iso',
  'jar',
  'js',
  'jse',
  'lnk',
  'mpkg',
  'msc',
  'msi',
  'msix',
  'pkg',
  'pl',
  'ps1',
  'py',
  'rb',
  'reg',
  'rpm',
  'run',
  'scpt',
  'scr',
  'sh',
  'so',
  'terminal',
  'tool',
  'vbe',
  'vbs',
  'workflow',
  'ws',
  'wsf',
]);

const dangerousMimeTypes: ReadonlySet<string> = new Set<string>([
  'application/java-archive',
  'application/vnd.android.package-archive',
  'application/vnd.apple.installer+xml',
  'application/vnd.microsoft.portable-executable',
  'application/x-apple-diskimage',
  'application/x-bat',
  'application/x-elf',
  'application/x-executable',
  'application/x-iso9660-image',
  'application/x-mach-binary',
  'application/x-ms-installer',
  'application/x-msdos-program',
  'application/x-msdownload',
  'application/x-msi',
  'application/x-newton-compatible-pkg',
  'application/x-sh',
  'application/x-shellscript',
  'text/x-shellscript',
]);

// Files the user already has on this computer were not "from the internet".
const localSchemes: ReadonlySet<string> = new Set<string>(['file:']);

/**
 * Whether a download is an executable, script or disk image from the internet, which Orbit warns
 * about before keeping. Judged by both the file name and the type the server sent, because either
 * can be missing or misleading.
 * @param fileName The file's name.
 * @param mimeType The type the server reported, possibly empty.
 * @param url Where the file came from.
 * @returns Returns `true` when the user should be warned.
 */
export function isDangerousDownload(fileName: string, mimeType: string, url: string): boolean {
  if (localSchemes.has(schemeOf(url))) {
    return false;
  }
  const dot: number = fileName.lastIndexOf('.');
  const extension: string = dot < 0 ? '' : fileName.slice(dot + 1).toLowerCase();
  const type: string = mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
  return dangerousExtensions.has(extension) || dangerousMimeTypes.has(type);
}

function schemeOf(url: string): string {
  try {
    return new URL(url).protocol;
  } catch {
    return '';
  }
}
