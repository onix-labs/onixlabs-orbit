/**
 * The loopback host a sign-in's redirect address names (RFC 8252 section 7.3). Microsoft matches
 * a registered `http://localhost` on any port; Google's desktop clients accept `127.0.0.1` on any port.
 */
export enum LoopbackHost {
  Localhost = 'localhost',
  Ipv4 = '127.0.0.1',
}
