import { extname, join, normalize, relative, sep } from 'node:path';

/**
 * Maps an `app://orbit/...` address to a file in the renderer's build folder. Addresses with no
 * file extension are app routes and get `index.html`. Anything that would escape the folder is
 * refused.
 * @param root The renderer's build folder.
 * @param url The requested address.
 * @returns Returns the file's path, or `undefined` when the address is refused.
 */
export function resolveAppAsset(root: string, url: string): string | undefined {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(url).pathname);
  } catch {
    return undefined;
  }
  if (pathname.includes('\0')) {
    return undefined;
  }
  const relativePath: string = extname(pathname) === '' ? 'index.html' : pathname;
  const candidate: string = normalize(join(root, relativePath));
  const fromRoot: string = relative(root, candidate);
  if (fromRoot === '' || fromRoot.startsWith('..') || fromRoot.startsWith(sep)) {
    return undefined;
  }
  return candidate;
}
