import { BlockList, isIP } from 'node:net';

/** Names that only ever mean this computer or the local network. */
const localSuffixes: ReadonlyArray<string> = ['.localhost', '.local', '.internal', '.lan', '.home.arpa'];

function privateRanges(): BlockList {
  const ranges: BlockList = new BlockList();
  ranges.addSubnet('0.0.0.0', 8, 'ipv4');
  ranges.addSubnet('10.0.0.0', 8, 'ipv4');
  ranges.addSubnet('100.64.0.0', 10, 'ipv4');
  ranges.addSubnet('127.0.0.0', 8, 'ipv4');
  ranges.addSubnet('169.254.0.0', 16, 'ipv4');
  ranges.addSubnet('172.16.0.0', 12, 'ipv4');
  ranges.addSubnet('192.168.0.0', 16, 'ipv4');
  ranges.addSubnet('224.0.0.0', 3, 'ipv4');
  ranges.addAddress('::', 'ipv6');
  ranges.addAddress('::1', 'ipv6');
  ranges.addSubnet('fc00::', 7, 'ipv6');
  ranges.addSubnet('fe80::', 10, 'ipv6');
  ranges.addSubnet('ff00::', 8, 'ipv6');
  return ranges;
}

const ranges: BlockList = privateRanges();

/**
 * Whether a URL's host names this computer or the local network: `localhost`, a `.local` name, or
 * a private, loopback, link-local (cloud metadata) or multicast address, IPv4-mapped IPv6 included.
 * Hosts are read as `URL` writes them, so `0x7f.1` and `2130706433` are already `127.0.0.1`.
 * Names in public DNS that resolve to such an address are not caught here.
 * @param hostname The URL's `hostname`.
 * @returns Returns `true` for a private host.
 */
export function isPrivateHost(hostname: string): boolean {
  const host: string = hostname
    .toLowerCase()
    .replace(/^\[(.*)\]$/, '$1')
    .replace(/\.$/, '');
  if (host === 'localhost' || localSuffixes.some((suffix: string): boolean => host.endsWith(suffix))) {
    return true;
  }
  const family: number = isIP(host);
  if (family === 4) {
    return ranges.check(host, 'ipv4');
  }
  if (family === 6) {
    const mapped: RegExpExecArray | null = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(host);
    if (mapped?.[1] !== undefined) {
      return ranges.check(mapped[1], 'ipv4');
    }
    const hexMapped: RegExpExecArray | null = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(host);
    if (hexMapped?.[1] !== undefined && hexMapped[2] !== undefined) {
      const high: number = parseInt(hexMapped[1], 16);
      const low: number = parseInt(hexMapped[2], 16);
      return ranges.check(
        `${String(high >> 8)}.${String(high & 255)}.${String(low >> 8)}.${String(low & 255)}`,
        'ipv4',
      );
    }
    return ranges.check(host, 'ipv6');
  }
  return false;
}
